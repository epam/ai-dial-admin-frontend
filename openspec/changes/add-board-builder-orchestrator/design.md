## Context

See proposal.md for why. The builder and the critic are DIAL quick apps (quickapps 2.0) deployed outside
this repository. The builder reads analytics data through the `adas-mcp` toolset, which forwards the
caller's per-request key, so it sees only what the requesting user may see; its `allowed_tools` are pinned
to read-only tools. The stand's toolset has no `adas_execute_sql`, so the builder can validate SQL but not
look at rows.

Facts measured on the stand that shape the design:

- An answer can carry text before the JSON block: a stray sentence, or several `\n\r` pairs the runner emits
  around tool calls.
- Each request is a new conversation for the app; it remembers nothing between phases.
- A builder call starts from a large system context the runner adds, so most of its input is served from the
  prompt cache; the critic's cost is dominated by its reasoning tokens.
- A critic on a small model reports a column as an internal id from its name alone (it sees no data), so
  rules that need data or a fixed list are better checked in code.

The admin already calls Core chat completions with the user's token (`QueryAssistantApi` over `CoreApi`) and
streams Core answers through route handlers (`api/deployments/try-out`). `AnalyticsDataApi` translates SQL to
the structured DSL and runs SQL and DSL queries. Custom dashboards render an inline SQL widget as a
structured query when it translates (then it follows the board's period and compare) and as composite SQL
when it does not.

## Goals / Non-Goals

**Goals:**

- One phase per HTTP request, stateless on the server, cancellable by the client.
- Every rule that can be checked without a model is checked in code, so the critic answers only what needs
  judgement.
- Build widgets are checked on real data by the admin itself, independent of which MCP tools a stand offers.

**Non-Goals:**

- Running the phases back to back without the user's review: the interface sends Next.
- Persisting anything: drafts, runs and attempts live only in the request.

## Decisions

### D1. The admin orchestrates; the apps only answer

The orchestrator lives in `src/server/board-builder/` and runs Understand, Propose or Build as one bounded
loop: call the builder → parse → plan checks → critic → data checks (Build) → retry or return. Alternatives:
quick-app hooks (cannot block a reply or send it back for rework) and a separate orchestration service (a
new deployable with no gain over Next.js server code that already holds the user's token).

### D2. Transport: Core chat completions, not streamed

The builder and critic are called through a `BoardBuilderApi` on `CoreApi`, as `QueryAssistantApi` does,
non-streamed (`stream: false`), with the request's abort signal. The builder's own stages are not forwarded:
progress the user sees comes from the orchestrator's steps, which are stable across prompt changes.
Streaming the app's tokens was rejected: the contract block is useful only whole, and partial JSON would
force the client to parse half answers.

### D3. The request carries an envelope

The user message sent to the builder is the JSON envelope `{"phase","message","state"}` the builder's prompt
reads. A retry appends one more user message: the previous answer as the assistant turn and the reasons
as the user turn, so the builder corrects instead of starting over. The critic gets one user message with the
question, the sub-questions and the result.

### D4. Parsing: the last fenced `json` block

`extractContractBlock` takes the last ```` ```json ```` fence (falling back to the last bare fence), strips
`\r`, and parses it. Validation is a hand-written guard per phase in the same module as the model types —
no schema library is added for one contract. `contract_version` must equal `BOARD_BUILDER_CONTRACT_VERSION`.

### D5. Plan checks are pure functions

`checkPlan(phase, result)` returns a list of failures `{target, rule, detail}` — the critic's shape, so both
feed the retry the same way. Fixed lists (conclusion and direction words, month names) live in
`constants/analytics/board-builder.ts`. Column checks parse only the SELECT list with a small tokenizer:
every projected expression must carry `AS <alias>`, and the split column must not be a known hash column
(`user_hash` and any column the schema tags as a hash). A full SQL parser is not added; the translate call in
D6 is the authoritative SQL check.

### D6. Data checks reuse the dashboard's own path

For each planned widget with SQL: `translateSqlAction`, then run the translated structured query with the
board's period and the widget's `row_limit`, through the same helper the custom dashboard uses to apply a
range to a widget query. Running translatable SQL raw, without a range, was rejected: it would scan all
history and would not prove the widget works the way the board will run it. Widgets are checked in parallel;
one widget's failure does not block the others.

SQL that does not translate runs as written (`executeSqlAction`), which is what the custom dashboard does
with such a widget. The first version failed it with "cannot follow the board's period". That turned every
request that needs history into a refusal: who came back, what is no longer called, last month's people
still active are all answerable from the usage log, but only with a derived table that sets its own time
window. The cost is accepted: such a widget ignores the period picker and has no compare, the dashboard
marks it with a hint, and the builder states the window in the widget's wording. Invalid SQL still fails
here, now with the service's own error instead of a generic reason, which gives the retry something to fix.

### D7. Retries and drops

Up to three attempts per phase (`BOARD_BUILDER_MAX_ATTEMPTS`). In Propose, a retry carries only the failing
widgets' reasons, and the passing widgets from the best attempt are kept; after the last attempt failing
widgets move to `dropped`. A critic error is not a failure (spec: the critic reviews what checks cannot see),
so a down critic never blocks a board.

### D7b. The critic advises, it does not gate

The critic may send a plan back once per phase. After that, or on the last attempt, its issues travel with
the plan as `review_notes` and the user decides in the Propose review. Only plan checks and data checks can
drop a widget or fail the phase: they are deterministic, the critic is a model's opinion. Trial runs showed
why: of the plans the critic sent back, few held a real mismatch between a query and its wording, most were
disputes about a view or a stand-in, and a critic that kept disagreeing removed the widget that answered the
question while the overview cards stayed. The one thing only the critic sees, a query that does not compute
what the description says, still reaches the builder once and the user after that.

Alternatives: remove the critic (the user confirms wording, never SQL, so that mismatch would go unseen);
notes with no retry (the cheapest, but a real mismatch would then need a user comment to fix).

### D7a. SQL is written and checked in Propose; Build has no model

Contract `"2"` moves the query into each planned widget, so the plan checks, the critic and the data checks
all run on Propose, and Build only assembles the confirmed plan (layout, stored shape, period and compare
from the state). What the user confirms is exactly what gets saved, and Build takes seconds.
*Alternative:* plan in words on Propose and write SQL on Build (contract `"1"`). Rejected after use: the
user approved a plan and then watched Build rework and drop widgets they had already confirmed.

### D8. Stream: server-sent events from a route handler

`POST /api/analytics/board-builder` returns `text/event-stream` with three event types: `progress`
(`{step, attempt}`), `result` (the phase result plus `reviewed: boolean`), `error` (`{code, reasons}`). POST,
because the state can be large. The handler follows `api/deployments/try-out`: its own auth check, a
`requestRegistry` entry so logout cancels it, and an `AbortSignal` combined from the client's signal and a
timeout that aborts every in-flight call.

### D9. Configuration

`DIAL_BOARD_BUILDER_DEPLOYMENT` and `DIAL_BOARD_CRITIC_DEPLOYMENT`, read at request time like
`DIAL_QUERY_ASSISTANT_DEPLOYMENT`. Whether the interface shows the AI mode at all is decided in
`add-board-builder-ui` from the builder variable.

### D10. Eval set in the Evaluation module

The eval set is a test suite in the admin's own Evaluation module, aimed at the builder deployment, not a script
in the repo. Each case holds a question, the expected form, views and key facts. The suite chains two requests,
`understand` and then `propose` with the first answer as state, and scores the form, the views, the key facts,
the absence of judgement words and dates, and the critic's two rules through an LLM judge. Runs, costs and
per-case results stay in the module, so a prompt or model change is compared run against run. It calls the
builder directly, so the orchestrator's retries and data checks are not part of the score.

## Risks / Trade-offs

- [The builder's prompt drifts from the contract] → the contract version is checked on every answer, and the
  eval set runs after every prompt or model change.
- [A board run takes minutes] → progress events after every step; the client can stop at any time.
- [Running every widget query costs analytics load] → the board's period and the widget's row limit bound
  each run, exactly as viewing the board would.
- [The SELECT-list tokenizer misses an exotic expression] → a miss only lets the critic or the user catch an
  unaliased column; it never breaks a valid widget, because the translate call decides validity.
- [Different stands expose different MCP tools] → the admin does the data checks itself, so the builder needs
  only read and validate tools.

## Migration Plan

New code and two optional variables; nothing changes until `DIAL_BOARD_BUILDER_DEPLOYMENT` is set. Rollback is
unsetting it.

## Open Questions

- The eval set's pass bar for Stage 1 and who signs off on the expected boards.
