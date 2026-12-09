## 1. Setting

- [x] 1.1 Add `analyticsCsvStreamingEnabled` to `FeatureFlags` and set it in `src/app/[lang]/layout.tsx` from `ANALYTICS_CSV_STREAMING_ENABLED`, gated by `getIsAnalyticsEnabled()` (design D7); add a server-side reader in `src/utils/env/` that the route also uses
- [x] 1.2 Add `ANALYTICS_CSV_STREAMING_ENABLED` to `.env.template` as a commented entry under Analytics, stating it must match the service's `QUERY_CSV_STREAMING`
- [x] 1.3 Add the infra changelog entry in `docs/INFRA-CHANGELOG.md` (Analytics, Added): the setting, the Analytics service version that includes epam/ai-dial-analytics#112, and the ingress requirement for a late-starting, long, unbuffered response

## 2. Server: pass-through route

- [x] 2.1 Add `sdkStream` to `src/server/analytics/analytics-service-api.ts`: an SDK call with `parseAs: 'stream'` returning the service's `Response` with its body unread, a failure resolving to the usual envelope (design D4)
- [x] 2.2 Add `executeCsvStreamAction` / `executeSqlCsvStreamAction` to `src/server/analytics/analytics-data-api.ts` on top of it
- [x] 2.3 Add the route handler `src/app/api/analytics/query/export-csv/stream/route.ts`: `404` with the setting off, origin check (`403`), form field `payload` parsed as `{ query } | { sql }`, token from cookies as in the existing route, `req.signal` passed on; on 200 a `Response` over `createReadableStream` with the service's `Content-Type`, attachment `Content-Disposition` and the one-shot started cookie (design D3, D4); register the path in `ApiRoute`
- [x] 2.4 Add the relay page builder (design D2): an HTML response with a per-response CSP nonce whose script posts the envelope, the service's machine error code and the export id to `window.parent` on the console's origin; the route answers every refusal and every pre-start service failure with it
- [x] 2.5 Add `validateSqlAction` to `AnalyticsDataApi` (`POST /v1/queries/validate-sql`) and a server action in `src/app/[lang]/queries/actions.ts` returning its `effective_limit` (design D6); add the response type to `src/models/analytics/`

## 3. Client: dialog and download

- [x] 3.1 Add the pure helpers in `src/components/Analytics/QueryBuilder/utils/csv-export.ts`: the streamed export request for All rows / First N for a Builder query and a SQL statement (design D5), and the row-count validation
- [x] 3.2 Add `use-streamed-csv-export.ts` in `components/Analytics/QueryBuilder/`: state for the hidden frame and form, the export id, the `message` listener with origin and id checks, the started-cookie poll with its ceiling, cleanup on unmount; maps the relay envelope to notifications (`csv_stream_limit_reached` gets its own text)
- [x] 3.3 Add `ExportCsvPopup.tsx` in `components/Analytics/QueryBuilder/Modals/` on the kit `Popup`, `RadioGroup` and `NumberInput`, with the prefill in `Modals/use-export-row-count.ts`: Limit to a number of rows selected by default and prefilled (Builder page limit or `DEFAULT_PAGE_LIMIT`; SQL from the validate action with the shown row count as placeholder and fallback), validation error and disabled Export for an invalid N; allow same-origin framing of the stream route in `next.config.js` (design D2)
- [x] 3.4 Wire it in `QueryBuilder.tsx` and `Result/ResultArea.tsx`: with the flag on, Export CSV opens the dialog, the action stays busy until the file starts or fails, and the ceiling tooltip and accessible description are not rendered; with the flag off nothing changes
- [x] 3.5 Add the i18n keys to `QueryBuilderI18nKey` in `src/constants/i18n.ts` and `src/locales/en.ts`: dialog title, the two choices, the field label, its validation message, the slot-limit message

## 4. Tests

- [x] 4.1 Unit tests for the `csv-export.ts` helpers: page removal, the first-N offset page, the SQL wrapper with trailing semicolons and whitespace, row-count validation
- [x] 4.2 Route tests for `export-csv/stream`: `404` with the setting off, `403` for a foreign origin, relay page for an unauthenticated request, for each pre-start service failure and for `429 csv_stream_limit_reached`; on 200 the body streams through with the headers and the started cookie and without `Content-Length`; when the upstream body errors partway, the route's stream errors rather than closing
- [x] 4.3 Tests for `sdkStream`, the streaming CSV calls and `validateSqlAction` (envelope on failure, `effective_limit` passed through)
- [x] 4.4 Hook and dialog tests: prefill per run kind and the fallback, validation, the submitted payload for each choice, notification on a relay message, busy state cleared by the cookie and by the relay, a message from another origin or export id ignored, cleanup on unmount
- [x] 4.5 `QueryBuilder` / `ResultArea` tests: flag off keeps the capped flow, tooltip and notices; flag on opens the dialog and hides the tooltip

## 5. Verification and quality

- [x] 5.1 Run the `spec-browser-verify` skill for this change against the local app booted with `ANALYTICS_CSV_STREAMING_ENABLED=true`, auth disabled, and a local Analytics service running with `QUERY_CSV_STREAMING=true`: it checks the browser-observable scenarios of "Export every row when the service streams CSV" (dialog, prefill for a Builder and a SQL run, validation, busy state, error notifications) through the `spec-verification-gate` sub-agent; resolve every `fail` verdict before the change is complete. The setting-off scenarios are covered by the unit tests in 4.5
- [x] 5.2 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`, and fix what they report
