## Why

Export CSV in the Query Builder stops at 1000 rows: the export asks for the first page of 1000, the Analytics
service's per-request maximum. The service can now run its CSV endpoints with no row limit (`QUERY_CSV_STREAMING=true`,
epam/ai-dial-analytics#112), streaming the file as rows are produced, but the console cannot use it: it asks for
1000 rows, and both the route handler and the browser hold the whole file in memory before saving it, which an
unbounded export turns into a memory risk for the shared admin server.

## What Changes

- New server-side setting `ANALYTICS_CSV_STREAMING_ENABLED` (default `false`). The service does not report which
  mode it runs in, so whoever deploys both sets this to match `QUERY_CSV_STREAMING`. With the setting off, Export CSV
  behaves exactly as today.
- With the setting on, Export CSV opens a dialog with two choices: **Limit to a number of rows**, selected by default
  with N filled in
  from the run — the page size of a Builder run, the effective `LIMIT` of a SQL run. The dialog is the same for
  Builder and SQL results.
- **All matching rows** adds no limit, and its caption says so: a Builder query is sent without a page, a SQL statement is sent unchanged (its own
  `LIMIT`, if any, still applies). **Limit to a number of rows** sends a Builder query with a first page of N rows, and wraps a
  SQL statement so that only its first N rows are returned, keeping the statement's row order.
- The file downloads through the browser's own download: it is written to disk as it arrives, at any size, and its
  progress and any interruption show in the browser's download list. The route handler passes the service's
  response through as it arrives instead of buffering it, and breaks the browser's connection when the service's
  transfer breaks, so a cut-off export is never saved as a complete file.
- A failure before the file starts (a rejected query, the service's `429 csv_stream_limit_reached` when every
  export slot is taken, an exceeded budget) is shown through the app's error notification, and the page stays as it
  was.
- The 1000-row tooltip and the possibly-partial notice apply only with the setting off.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `analytics/query-viewer`: "Export the shown result as CSV" gains the streaming mode — the row-count dialog,
  the request each choice sends, the browser download, the failure handling — and keeps the capped behaviour
  unchanged when the setting is off.

## Non-goals

- Detecting the service's mode automatically, or guarding against the setting and the service disagreeing. A
  console set to streaming against a capped service exports at most 100 rows for **All matching rows** — the service's
  default limit.
- Notifying the user when an export breaks after it has started; the browser's download list reports it.
- Progress inside the console, or an export that keeps running after the user leaves the page.
- Carrying a sort the user applied by clicking a result grid header into the file; the file follows the query's
  own order.

## Impact

- `src/app/api/analytics/query/export-csv/route.ts` and a new streaming route beside it;
  `src/server/analytics/analytics-data-api.ts` (a pass-through CSV call and the SQL validation call, on the SDK client)
  and `src/server/analytics/analytics-service-api.ts` (an SDK call that returns the response with its body unread).
- `src/components/Analytics/QueryBuilder/QueryBuilder.tsx`, `utils/csv-export.ts`, `Result/ResultArea.tsx`, and a
  new export dialog in the Query Builder feature folder.
- `FeatureFlags` and `src/app/[lang]/layout.tsx` (the new flag), `src/constants/i18n.ts`, `src/locales/en.ts`.
- `.env.template` and `docs/INFRA-CHANGELOG.md`: the new setting, the Analytics service version it needs, and that
  an ingress in front of the admin panel must allow a response that starts late, runs up to an hour and is not
  buffered whole.
