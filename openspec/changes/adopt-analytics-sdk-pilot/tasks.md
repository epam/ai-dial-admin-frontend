## 1. SDK version

- [x] 1.1 Pin `@epam/ai-dial-typescript-sdk` at exactly `0.3.5` in `package.json` and refresh `package-lock.json`
- [x] 1.2 Run `tsc -p tsconfig.app.json` and `tsc -p tsconfig.spec.json` from `apps/ai-dial-admin/` and record the error counts in `design.md` D1 (zero and zero); fix any Core type the move breaks

## 2. Analytics client and adapter

- [x] 2.1 Add `src/server/analytics/sdk-client.ts`: `getAnalyticsSdk(host)` memoizes `createAnalyticsSDK({ baseUrl, fetch: coreFetch })` per host and refuses a host that is not an absolute http(s) URL with an error naming `DIAL_ANALYTICS_API_URL`
- [x] 2.2 Add `src/server/analytics/analytics-service-api.ts`: `AnalyticsServiceApi extends BaseApi` with `protected get sdk()` and `protected sdkAction(token, call)` returning the `BaseApi` envelope (`design.md` D2, D3); no edit to `src/server/core/core-api.ts` or `src/server/core/models.ts`

## 3. Calls on the SDK

- [x] 3.1 `SessionsSourceApi extends AnalyticsServiceApi`: `getSetting` calls `getSessionsSource`, `putSetting` calls `replaceSessionsSource` with `settingToDto(setting)`; the 404-is-success rule and `toSetting` stay; delete `SESSIONS_SOURCE_URL`
- [x] 3.2 `EnrichmentRoutesApi extends AnalyticsServiceApi`: `getRoutes` calls `getAppRoutes`, `putRoutes` calls `replaceAppRoutes` with `{ routes }`; the 404-is-success rule and `toRoutes` stay; delete `ENRICHMENT_ROUTES_URL`

## 4. Tests

- [x] 4.1 Add `ANALYTICS_TEST_URL` to `src/utils/tests/mock/api.mock.ts`
- [x] 4.2 `src/server/analytics/tests/sdk-client.spec.ts`: one instance per host, a separate one per different host, the four rejected hosts, a slash-terminated host, a host with a path prefix, `no-store`, abort through the request registry
- [x] 4.3 `src/server/analytics/tests/analytics-service-api.spec.ts` over a real SDK operation: parsed body and etag, bearer token, no header without a token, `text/plain`, non-JSON body, empty body, a 2xx `error` field, a failure with trace id and etag, an empty-body failure, abort, a non-abort error
- [x] 4.4 Rewrite `sessions-source-api.spec.ts` and `enrichment-routes-api.spec.ts` for the SDK `Request` and `ANALYTICS_TEST_URL`: full URL and method, bearer token, request body; the 404, 403, 409 and 422 cases stay as they are

## 5. OpenSpec bookkeeping

- [x] 5.1 No browser-verification task: every scenario's THEN is a request, a resolved envelope or a thrown error, not UI state
- [x] 5.2 Update the roadmap (`openspec/changes/adopt-analytics-sdk-finish-core-sdk`): status, the measured result of the version move, Phase 4 being in flight, the shared adapter deferred to #5641

## 6. Gates

- [x] 6.1 From `apps/ai-dial-admin/`: `npx vitest run src/server src/app`, both typechecks, `eslint` on the touched sources, `eslint -c eslint.specs.config.mjs` on the touched specs, `prettier --check`
- [x] 6.2 Run the full `npm run test` as the final gate, with `DIAL_ANALYTICS_API_URL` unset

## 7. Adapters for the remaining result shapes

- [x] 7.1 Add `src/server/analytics/models.ts`: the analytics call types (init with the response mode and the caller's signal, result, success) and `Wire<T>`; `analytics-service-api.ts` stops importing Core's call types (`design.md` D3)
- [x] 7.2 `AnalyticsServiceApi`: an optional signal on `sdkAction` (D4); `sdkDelete`, `sdkDownload` and `sdkGet` over one shared settle step (D7); export `toWire` and `toUncheckedBody` (D5)

## 8. The rest of the calls on the SDK

- [x] 8.1 `AnalyticsDataApi extends AnalyticsServiceApi`: queries, CSV exports, translate, saved queries, tables, schema, rows, access, pipelines, catalog export and import, data sync and backfill call their SDK operations; path parameters encoded by the method (D8); delete every `v1/...` URL constant and builder
- [x] 8.2 `DashboardsApi extends AnalyticsServiceApi`: list, read, create, replace and delete call their SDK operations; delete the two URL constants
- [x] 8.3 `AnalyticsAuditApi extends AnalyticsServiceApi`: the activity list (value and envelope forms) and the single activity call their SDK operations; `getRevisionDetails` stays hand-written (D10)
- [x] 8.4 Send through `toUncheckedBody` only the bodies listed in `design.md` D9; every other body is checked by the SDK type, with `toWire` where the only difference is a string enum

## 9. Tests for the moved calls

- [x] 9.1 `analytics-service-api.spec.ts`: the caller's signal; `sdkDelete` (text body, empty body, failure, abort); `sdkDownload` (blob with file name and total, neither header, failure, abort); `sdkGet` (parsed body, 403, other failure, abort, a non-abort error)
- [x] 9.2 Rewrite `analytics-data-api.spec.ts`, `dashboards-api.spec.ts` and `audit-api.spec.ts` for the SDK `Request` and `ANALYTICS_TEST_URL`: address and method on the request, the body read back from it; the `getRevisionDetails` cases keep the string-URL form

## 10. Bookkeeping and gates for the second part

- [x] 10.1 No browser-verification task: every added scenario's THEN is a request, a resolved value or an envelope, not UI state
- [x] 10.2 Update the roadmap's phase table: A2 and A3 done in this change
- [x] 10.3 From `apps/ai-dial-admin/`: both typechecks, `eslint` on the touched sources, `eslint -c eslint.specs.config.mjs` on the touched specs, `prettier --check`, `npx vitest run src/server/analytics`
- [x] 10.4 Run the full `npm run test` as the final gate

## 11. SDK 0.3.6

- [x] 11.1 Move the exact pin to `0.3.6` in `package.json` and refresh `package-lock.json`; both typechecks pass with no source change
- [x] 11.2 Drop `toUncheckedBody` where `0.3.6` made the SDK type agree: the pipeline create and patch bodies go through `toWire`, the catalog import and its preview pass the form as the body
- [x] 11.3 Re-check every remaining `toUncheckedBody` against `0.3.6` and rewrite `design.md` D9 to what is left
- [x] 11.4 Gates: both typechecks, `eslint` and `prettier --check` on the touched source, `npx vitest run src/server/analytics`, the full `npm run test`

## 12. SDK 0.3.7

- [x] 12.1 Move the exact pin to `0.3.7`, the version the base branch resolves to, in `package.json` and `package-lock.json`; both typechecks pass with no source change
- [x] 12.2 Fold the `analytics` delta into `openspec/specs/analytics/spec.md`
- [x] 12.3 Gates: both typechecks, `npx vitest run src/server`, the full `npm run test`
