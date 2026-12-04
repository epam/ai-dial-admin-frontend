## Why

First two phases of the roadmap in `openspec/changes/adopt-analytics-sdk-finish-core-sdk`. Every call to the DIAL
Analytics service is hand-written, while `@epam/ai-dial-typescript-sdk` has shipped a generated client for that
service since `0.3.1`. The console is still on `^0.2.1`, which has no such client. This change moves to the latest
release and proves, on the smallest pair of classes, that the analytics client can sit behind the existing API
classes without a caller noticing — what `adopt-core-sdk-pilot` did for Core.

## What Changes

- Pin `@epam/ai-dial-typescript-sdk` at exactly `0.3.5` (was `^0.2.1`). Both typecheck gates pass with no source
  change: none of the Core types that changed upstream is read by the console in a way that breaks.
- Add one shared analytics SDK client per service host (`src/server/analytics/sdk-client.ts`). It reuses the fetch
  wrapper the Core client already uses, so a request is registered for logout cancellation, never cached, and asks
  for JSON by default.
- Add `AnalyticsServiceApi` (`src/server/analytics/analytics-service-api.ts`), a `BaseApi` subclass with the `sdk`
  accessor and one adapter, `sdkAction`, that returns the `ServerActionResponse` envelope the hand-written path
  returns.
- Move four calls onto the SDK: the read and the replace of the sessions-source setting (`SessionsSourceApi`) and of
  the app-routes allowlist (`EnrichmentRoutesApi`). Signatures and results are unchanged, including "no stored
  setting is a success with no value".
- Delete the two URL constants those classes exported; nothing else used them.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `analytics`: a new requirement for the SDK-backed transport — one client per host, per-call authorization, the
  envelope contract, and which calls are SDK-backed today.

## Non-goals

- Any other analytics call. `AnalyticsDataApi`, `DashboardsApi` and `AnalyticsAuditApi` stay hand-written until
  their own changes.
- Changing `src/server/core/core-api.ts` or `src/server/core/models.ts`. Phase 4 of the Core epic (#5634) is
  rewriting the adapter there in open pull requests; this change only imports from Core what Core already exports.
- A shared adapter for the two clients. It is the epic's follow-up #5641 and waits for Phase 4 to land.
- Replacing the analytics domain models with SDK types.

## Impact

- `package.json` / `package-lock.json`: the SDK version. The first Phase 4 pull request changes the same line to
  `^0.3.3`; whichever merges second resolves that one line and the lockfile.
- `apps/ai-dial-admin/src/server/analytics/`: `sdk-client.ts` and `analytics-service-api.ts` (new),
  `sessions-source-api.ts`, `enrichment-routes-api.ts`, and their specs.
- `apps/ai-dial-admin/src/utils/tests/mock/api.mock.ts`: an absolute analytics test host.
- No server action, UI, env variable or deployment change. The analytics client forwards the user's token the same
  way the Core client does.
