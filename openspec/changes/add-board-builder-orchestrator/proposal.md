## Why

An operator who wants a custom dashboard today has to know which entity, fields and views answer their
question. The AI board builder turns a question into a board that answers it again on every visit. The two
model calls it needs (a builder and a critic) run as DIAL applications, but nothing in the admin yet calls
them, checks what they return, or runs the phases in order. The interface (`add-board-builder-ui`) needs a
server side with a fixed contract to render before it can be built.

## What Changes

- A typed, versioned response contract for the builder's two phases (Understand, Propose) and the critic, in
  `src/models/analytics/board-builder.ts`. Each planned widget already carries its SQL; Build assembles the
  confirmed plan into `DashboardWidget` values without a model, so a built board saves through the existing
  dashboards API with no backend change.
- A server-side orchestrator that runs one phase per request: calls the builder application through Core chat
  completions with the user's token, extracts and validates its JSON, runs deterministic plan checks in code,
  runs the critic, and sends a failed phase back with the reasons, up to three tries.
- Propose-phase data checks in the orchestrator itself, under the user's token: every widget's SQL translates
  to the structured-query DSL (so it follows the board's period and compare) and returns rows. A widget that
  still fails after the tries is dropped with a reason, never shown broken.
- A streaming route handler that runs a phase and emits progress events and the phase result, and stops the
  run when the client disconnects.
- Two environment variables naming the builder and critic deployments. Unset builder means the feature is
  not configured; unset critic skips the critic step.
- An eval set of typical questions with the boards considered right, and a script that runs it against the
  configured deployments and reports what passed.

## Capabilities

### New Capabilities

- `analytics/board-builder`: the AI board builder's server side — the phase contract, how a phase is run and
  checked, retries and dropped widgets, the streaming endpoint, configuration, and the eval set.

### Modified Capabilities

None. The `analytics` index gains an `analytics/board-builder` row in its routing table, which sits in the
index's Purpose text rather than in a requirement, so it is edited in place.

## Non-goals

- Any interface: the AI mode on the custom dashboards page belongs to `add-board-builder-ui`.
- Saving a board: Create in the interface sends a `DashboardRequest` through the existing dashboards API.
- Owning the builder and critic applications: they are DIAL applications configured by deployment name; their
  prompts are tuned against the eval set but are not code in this repository.
- Recovery and resume (checkpoints, continuing after a closed tab), suggestions, and a chat mode — out of v1
  per the concept.
- Server-side memory of a conversation: every request carries its own state, so the server stays stateless.

## Impact

- New: `src/models/analytics/board-builder.ts`, `src/server/board-builder/`, a route handler under
  `src/app/api/analytics/`, the eval set and its script.
- Reused, not changed: `CoreApi` chat completions (as `QueryAssistantApi` uses them), `AnalyticsDataApi` SQL
  translation and execution, the dashboard model.
- `.env.template` gains two commented entries; `docs/INFRA-CHANGELOG.md` records them.
- Cost and latency per board are driven by the builder and critic models; the eval runner reports time and tokens
  per case.
