No browser verification task: every scenario in this change describes a server response, a stream event or a
script's output, never UI state. The interface and its verification belong to `add-board-builder-ui`.

## 1. Contract and configuration

- [x] 1.1 Add `src/models/analytics/board-builder.ts`: `BoardBuilderPhase` and `BoardForm` enums, the phase
      request (phase, message, state), the Understand, Propose and Build results, the critic verdict and issue,
      the check failure `{target, rule, detail}`, and the stream event types (`progress`, `result`, `error`);
      Build widgets typed as `DashboardWidget`.
- [x] 1.2 Add `src/constants/analytics/board-builder.ts`: `BOARD_BUILDER_CONTRACT_VERSION`,
      `BOARD_BUILDER_MAX_ATTEMPTS`, the allowed views and view-to-chart-type map, the banned conclusion and
      direction words, month names, and the known hash columns.
- [x] 1.3 Add `DIAL_BOARD_BUILDER_DEPLOYMENT` and `DIAL_BOARD_CRITIC_DEPLOYMENT` to `.env.template` as commented
      entries and record them in `docs/INFRA-CHANGELOG.md`.

## 2. Parsing and plan checks

- [x] 2.1 Add `src/server/board-builder/parse-contract.ts`: `extractContractBlock` (last ```` ```json ````
      fence, else last bare fence, `\r` stripped) and one guard per phase that validates required fields,
      allowed period and compare, and `contract_version`, returning the result or the failure reasons.
- [x] 2.2 Add `src/server/board-builder/check-plan.ts`: pure `checkPlan(result)` covering views and chart
      types, banned words, dates and month names in user-facing text, the SELECT-list alias check, hash split
      columns and unique ids (no limit on the number of widgets).

## 3. Model and data calls

- [x] 3.1 Add `src/server/core/board-builder-api.ts` (`BoardBuilderApi` on `CoreApi`, non-streamed chat
      completions with an abort signal) and export an instance from `src/app/api/api.ts` beside
      `queryAssistantApi`.
- [x] 3.2 Add `src/server/board-builder/review.ts`: the critic call and verdict parsing; an errored or unreadable
      answer yields "not reviewed", never a failure.
- [x] 3.3 Add `src/server/board-builder/check-data.ts`: per widget, `translateSqlAction`, then run the translated
      query with the board's period and the widget's `row_limit` through the custom dashboard's range helper;
      widgets checked in parallel, each returning pass or its reason.

## 4. Orchestrator and route

- [x] 4.1 Add `src/server/board-builder/run-phase.ts`: validate the request's prerequisite state, build the
      envelope message, loop up to `BOARD_BUILDER_MAX_ATTEMPTS` (call → parse → checks → critic → data checks),
      feed reasons into the retry, keep passing Build widgets and move the rest to `dropped`, emit progress
      through a callback, and stop on abort.
- [x] 4.2 Add `src/app/api/analytics/board-builder/route.ts`: `POST`, own auth check, not-configured and
      invalid-request errors as single `error` events, `text/event-stream` of `progress` / `result` / `error`,
      `requestRegistry` registration, abort on client disconnect and timeout, following
      `api/deployments/try-out/route.ts`.

## 5. Spec index

- [x] 5.1 Add the `analytics/board-builder` row to the routing table in `openspec/specs/analytics/spec.md`.

## 6. Tests

- [x] 6.1 Unit tests for `parse-contract` (prose and `\n\r` before the block, no block, invalid JSON, missing field,
      other contract version) and `check-plan` (each rule failing and a clean plan passing).
- [x] 6.2 Unit tests for `review`, `check-data` and `run-phase` with `BoardBuilderApi` and `AnalyticsDataApi`
      mocked: critic fail retries, critic error returns not reviewed, untranslatable SQL and empty rows fail,
      a widget failing three times is dropped, Understand failing three times ends in an error, abort stops
      further calls.
- [x] 6.3 Route tests for `api/analytics/board-builder`: unauthenticated, not configured, missing prerequisite
      state, progress then result, and client abort.

## 7. Quality checks

- [x] 6.4 Contract `"2"`: planned widgets carry their SQL (or a saved query), Propose runs the plan checks,
  the critic and the data checks and drops widgets that keep failing, Build assembles the confirmed plan
  without a model call; builder prompt updated; unit tests for the new parse, check and phase paths

- [x] 7.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`,
      and fix what they report.
