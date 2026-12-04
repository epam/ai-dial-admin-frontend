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
