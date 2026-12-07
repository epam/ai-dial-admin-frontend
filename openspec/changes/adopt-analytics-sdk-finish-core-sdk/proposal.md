> **Status: in progress.** Scope agreed on 2026-12-04. This change is the roadmap: it holds no spec deltas and no
> tasks — each phase in `design.md` gets its own change, as the SDK epic (#5629) already requires. Phases 0 and A1–A3
> are the change `adopt-analytics-sdk-pilot`.

## Why

`@epam/ai-dial-typescript-sdk` is generated from the services' OpenAPI documents. The console uses it for DIAL Core
only, pinned at `^0.2.1`, in the calls the first three phases of the SDK epic (#5629) moved. Since `0.3.1` the package
ships a second client for the DIAL Analytics service, and the latest release (`0.3.5`) carries Core type changes the
console has not absorbed.

Three gaps follow from that:

- **Analytics is entirely hand-written.** About 50 calls in five classes under `src/server/analytics/` build their own
  URLs and parse their own responses, next to roughly 4,000 lines of hand-maintained models. Every one of those
  addresses has an SDK operation.
- **The SQL editor ignores two operations the service already offers.** It cannot check a statement without running
  it, so an error appears only after a run, as one line of text with no position. And its function hints come from the
  builder's function catalog, which is a different list on purpose: it offers arithmetic functions SQL refuses and
  lacks `CASE`, `COALESCE`, `NULLIF`, `CAST` and the operators.
- **About 40 Core calls are still hand-written.** The epic's open phases 4–7 name most of them, and Phase 4 is
  already in open pull requests; a few clients belong to no phase.

## What Changes

- **SDK version.** Move from `^0.2.1` to the latest release, pinned exactly (`0.3.5` at the time of writing, `0.3.6` when the pilot landed), and fix
  the Core type changes that came with it.
- **Analytics on the SDK.** Add a shared analytics client per host and the adapter that returns the existing
  `ServerActionResponse` envelope, following the Core pattern (`getCoreSdk`, `sdkAction`). Move every call to the
  analytics service onto it: queries, saved queries, tables, pipelines, catalog, data sync, dashboards, the
  sessions-source setting, enrichment routes, audit. Callers see no difference.
- **Analytics cleanup.** Delete what only restates the contract once the calls move: URL builders, request types and
  list-wrapper types. The domain models under `src/models/analytics/` stay and are checked against the SDK types at
  the API boundary.
- **SQL editor, new behaviour.** Validate a statement without running it and show the error at its line and column.
  Take function hints in the SQL view from the SQL function catalog instead of the builder's.
- **Core.** The epic's open phases 4–7 run as they are written, by whoever holds them — Phase 4 is in flight. This
  roadmap adds one more phase for the Core clients no phase names: org units, admin and external-service consents, catalog schemas, the config file, the app-runner
  schema, deployment configuration, and the remaining utility reads.

## Capabilities

Deltas are written per phase, not here.

### New Capabilities
None. The analytics transport contract belongs to the `analytics` root index, which already owns the API layer; a
top-level `analytics-*` capability is not created.

### Modified Capabilities
- `analytics`: the API-layer requirement names a hand-written `AnalyticsDataApi extends BaseApi`; it changes to the
  SDK-backed client and keeps the "every call returns an envelope" rule.
- `analytics/query-builder`: "Schema-aware SQL autocomplete" (source of function hints) and "SQL validation is
  backend-authoritative" (validation before a run, error position).
- `core-client`: the SDK-backed call list grows with each Core phase, and the list of calls that stay hand-written is
  re-checked against the new SDK version.

## Non-goals

- The enrichment runner (16 calls on its own host), the admin backend, the deployment manager and the evaluation
  service. The SDK has no client for any of them; they stay hand-written.
- Screens for SDK operations the console does not use today: OTel sinks, "refresh a pipeline now", and the status of
  a single backfill run.
- Replacing `src/models/analytics/` with SDK types.
- Any UI change outside the SQL editor.
- Runtime validation of responses, retries, or token refresh — the SDK offers none and this change adds none.

## Impact

- `package.json` / `package-lock.json`: SDK version, pinned exactly.
- `apps/ai-dial-admin/src/server/analytics/` (`analytics-data-api.ts`, `dashboards-api.ts`, `sessions-source-api.ts`,
  `enrichment-routes-api.ts`, `audit-api.ts`) and their specs; a new SDK client module beside them;
  `src/app/api/api.ts`.
- `apps/ai-dial-admin/src/models/analytics/` and the analytics URL-builder constants: trimmed, not replaced.
- `apps/ai-dial-admin/src/components/Analytics/QueryBuilder/` and `Analytics/Common/SqlCodeEditor.tsx`,
  `src/constants/analytics/sql.ts`: validation and function hints.
- `apps/ai-dial-admin/src/server/core/` and the Core clients under `src/server/`: per the epic's phases.
- Every Core type the version move touches, wherever it is read.
- Security: the analytics client forwards the user's token exactly as the Core client does; the review the epic asks
  for covers both.
- No env variable, no deployment step.
