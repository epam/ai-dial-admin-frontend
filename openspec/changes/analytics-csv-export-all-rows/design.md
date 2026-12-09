## Context

See proposal.md — Why. The current path, all through `fetch`:

```
QueryBuilder.onExportCsv ──fetch──▶ /api/analytics/query/export-csv ──▶ postDownloadAction ──▶ service
  res.blob() (whole file)            Buffer.from(await blob.arrayBuffer())   res.blob() (whole file)
  downloadFile(blob)
  blob.text() → countCsvRecords      (a third copy, only to count records)
```

The route handler exists so that leaving the page cancels the export in the service (a server action cannot carry
the client's signal). A transfer that breaks today makes `blob()` reject, which the route turns into a `500` envelope
— a correct outcome that holds only because the route buffers.

The service contract in streaming mode (epam/ai-dial-analytics `openspec/specs/query-csv-export/spec.md`,
`docs/kubernetes-exposure.md`): same endpoints and bodies; no page / no `LIMIT` returns every row and any stated
limit runs as written; no `Content-Length`, chunked; nothing is sent until the first group of rows is ready, so every
failure before that arrives as the usual `ErrorView` with its status, including the new
`429 csv_stream_limit_reached`; a failure after the first byte ends the connection without completing the response;
`X-Total-Count` is never sent; a client that stops reading for about 60 s loses the export.

Constraints from the exploration: any file size, every supported browser (Chrome, Edge, Firefox, Safari), no
service worker, and the number of admin server instances is unknown, so nothing may depend on two requests reaching
the same instance.

## Goals / Non-Goals

**Goals:**

- The file never sits whole in the admin server's or the browser's memory.
- A cut-off transfer is never presented as a complete file.
- A failure before the file starts reaches the app's error notification, and the page is never navigated away.

**Non-Goals:**

- Changing the capped path. With the setting off the existing `fetch` flow, its notices and its tests stay as they
  are.
- Telling the page about a break after the file has started (proposal Non-goals).

## Decisions

### D1. The browser's own download, through a form posted into a hidden frame

A form POST targeting a hidden `iframe` that the export component renders, aimed at a new route handler
`/api/analytics/query/export-csv/stream`. A successful response carries `Content-Disposition: attachment`, so the
browser hands it to its download manager, writes it to disk as it arrives, and marks a transfer that does not
complete as failed — in every browser, at any size, with no code of ours in the byte path on the client.

Because the frame belongs to the component, leaving the page before the response starts removes the frame and
cancels the request; once the download manager has the response, it carries on.

Alternatives rejected during exploration: reading the stream in the page into a Blob (memory-bound, rejected for
"any size"); writing to a file chosen through the save-file picker (Chromium only); writing to the origin-private
file system and saving from there (works everywhere, but more code and quota limits — not chosen for simplicity);
a service worker that presents the stream as a download (rejected: an installed, versioned piece of the app); the
admin server tracking each export so the page can poll its status (needs every request on one instance).

A plain link or a form posted into the page itself was rejected because a failure response would replace the page —
the service's JSON shown instead of the Query Builder.

### D2. Failure before the file starts: an HTML relay page and `postMessage`

When the service answers with an error before the first byte (or the route refuses the request itself), the route
answers `text/html`: a minimal page whose inline script posts the envelope (`status`, `errorHeader`, `errorMessage`,
`requestId`, plus the service's machine `error` code) to `window.parent` with the console's own origin as the target,
under a message type unique to this export and an export id the page generated. The page listens for that message,
checks `event.origin` and the export id, and shows the notification — the `429 csv_stream_limit_reached` case gets
its own text, everything else goes through `getErrorNotification` as the capped export does.

The relay needs an inline script; the route sends its own `Content-Security-Policy` (`default-src 'none'` plus a
per-response nonce for that script). The app's own policy does not reach it: `proxy.ts` skips every `/api` path.

The app's `next.config.js` sends `X-Frame-Options: DENY` on every `/api` route except two, which would stop the frame
from rendering the relay page. A later entry for this one route sends `SAMEORIGIN` instead, and Next.js lets the last
matching entry win for the same header.

### D3. "The file started": a one-shot cookie

A download response fires no event in the page. To end the busy state, the route adds
`Set-Cookie: <name>=<exportId>; Path=/; Max-Age=60; SameSite=Strict` (not `HttpOnly`) to the successful response's
headers, which the browser applies as soon as the headers arrive. The page polls `document.cookie` for its export id
at a short interval, clears the busy state and deletes the cookie when it appears. The busy state ends on whichever
comes first: the cookie, the relay message, or unmount.

Alternative rejected: a fixed timeout — the first byte can legitimately take minutes.

### D4. The route passes bytes through and propagates a break

The route reads the form field (`payload`, the JSON `{ query } | { sql }` the `fetch` route takes today), resolves the
token from cookies exactly as the existing route does, and calls the SDK's CSV operation through a new `sdkStream` on
`AnalyticsServiceApi`, which asks for `parseAs: 'stream'` (overriding the operation's own `text`) and returns the
service's `Response` with its body unread; `req.signal` is passed on, so a browser that goes away cancels the service
request. On a non-2xx answer it reads
the `ErrorView` and answers with the relay page (D2). On 200 it answers with `new Response(stream, headers)`, where the
stream is built with the existing `createReadableStream` from `utils/api/create-stream-request.ts`, whose reader error
calls `controller.error(err)` — erroring a response stream makes Node destroy the socket instead of writing the
terminating chunk. A unit test pins that the route's stream errors when the upstream body errors, and does not close.

No `Content-Length` and no `X-Total-Count` are forwarded; `Content-Type` and the attachment `Content-Disposition`
come from the service, with `DEFAULT_CSV_EXPORT_FILE_NAME` as the fallback name.

The route refuses (`403`, relay page) a request whose `Origin` header is not the console's own host. The session
cookie is `SameSite=Lax`, which already keeps a cross-site form POST unauthenticated; the origin check makes the
refusal explicit and independent of the cookie configuration.

### D5. What each choice sends

A pure helper beside `toExportQuery` in `utils/csv-export.ts`:

- Builder, All rows: the query with `page` removed. Builder, First N: `{ type: Offset, offset: 0, limit: N }` —
  offset rather than keeping a cursor page, since a fresh export has no cursor and an offset page states "the first N"
  without a further field. `include_total` is dropped: the service ignores it in this mode.
- SQL, All rows: the statement unchanged. SQL, First N:
  `SELECT * FROM (\n<statement>\n) AS export_rows LIMIT <N>`, the statement trimmed of trailing whitespace and
  semicolons; the line breaks keep a trailing `--` comment from swallowing the closing bracket. Checked on the dev
  service: the wrapper validates for a plain statement, a `WITH` statement and a
  `UNION ALL`, and an inner `ORDER BY` survived the outer `LIMIT` (checked through the JSON endpoint, capped mode).

### D6. Prefilling N

Builder: `page.limit` of the run's query, or `DEFAULT_PAGE_LIMIT` when it had no page. SQL: a new
`validateSqlAction` on `AnalyticsDataApi` calling `POST /v1/queries/validate-sql`, reached through a server action in
`app/[lang]/queries/actions.ts`; its `effective_limit` fills the field. It is called when the dialog opens; until it
answers, the field shows the shown result's row count, which is also the fallback when the call fails or returns no
`effective_limit` (an `INFORMATION_SCHEMA` statement).

### D7. Setting and placement

`ANALYTICS_CSV_STREAMING_ENABLED` is read in `[lang]/layout.tsx` into `FeatureFlags.analyticsCsvStreamingEnabled`
(gated by `getIsAnalyticsEnabled()`), as the other analytics flags are, and the new route reads the same env value
and answers `404` when it is off. The dialog is `components/Analytics/QueryBuilder/Modals/ExportCsvPopup.tsx`, beside
the Query Builder's other popups, on the ui-kit `Popup`, with the kit's 2.0 `RadioGroup` (the number field is the
First rows option's content) and `NumberInput` (its own error state carries the validation message), and validity
derived from the field's value rather than synced into state; the prefill lives in `Modals/use-export-row-count.ts`.
The frame, the message listener and the cookie poll live in `QueryBuilder/use-streamed-csv-export.ts`, beside
`use-saved-query-page.ts`, so `QueryBuilder.tsx` only chooses between the capped `onExportCsv` and opening the
dialog. A frame whose download has started is left in the page rather than removed, so no browser can read its
removal as a cancel.

## Risks / Trade-offs

- [The console says streaming, the service is capped] → All rows returns the service's default of 100 rows as if it
  were the whole result. Accepted in the proposal; the setting's description in `.env.template` and the infra
  changelog says it must match `QUERY_CSV_STREAMING`.
- [Firefox or Safari saves a cut-off chunked download as complete] → The console's part is to not complete the
  response; how a browser shows that is the browser's. Not confirmed for Firefox and Safari; a browser that saves it
  as complete would reopen D1.
- [The SQL wrapper is refused for some statement shapes, or the service's planner drops an inner `ORDER BY` under the
  wrapper in streaming mode] → The refusal reaches the user as a normal error notification and All rows still works.
  Order preservation is confirmed only through the JSON endpoint in capped mode.
- [The first byte is late] → Node's `fetch` gives up waiting for headers after 300 s by default, and an ingress in
  front of the admin panel (nginx defaults to 60 s) can cut the request sooner. The infra changelog states the
  ingress requirement. How the route's upstream call waits longer than Node's default is settled in implementation (see
Open Questions).
- [The relay page is blocked by CSP or by a browser extension] → The busy state would hang until the user leaves.
  The per-response nonce covers CSP; a cookie that never appears and a message that never arrives leave the action
  busy, so the poll stops after the service's stream ceiling and clears the busy state.
- [Two quick confirms start two exports] → The dialog's Export is disabled while busy, and the action stays busy until
  the file starts, so one user cannot take two slots from one page.
- [Logout does not cancel a running download] → Once the download manager has the response the console cannot stop
  it; the service ends it when its ceiling passes. Accepted.

## Migration Plan

Opt-in: the setting defaults to `false`, so a deployment without it is unchanged. Enabling needs an Analytics
service that includes epam/ai-dial-analytics#112 running with `QUERY_CSV_STREAMING=true`, and an ingress in front of
the admin panel that allows a long, late-starting, unbuffered response. Rollback is unsetting the variable.

## Open Questions

- How to lift Node's 300 s wait for response headers on the upstream call — a dispatcher option on that one request,
  or leaving it and documenting that a first group slower than five minutes fails. Neither changes the spec or the
  task list.
