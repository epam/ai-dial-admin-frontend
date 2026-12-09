## MODIFIED Requirements

### Requirement: Export the shown result as CSV

When a result is shown, the results area SHALL offer an Export CSV action in its header row, in both the Table and the Chart view, including for a result with no rows (the file then holds only the header record). The action SHALL NOT be offered before the first successful run, and SHALL be disabled while a run or an export is in progress. While an export is in progress — from activation until the file starts downloading or the export fails — the action SHALL show a spinner in place of its icon and SHALL expose the busy state programmatically.

This requirement describes the export while the console's CSV streaming setting (`ANALYTICS_CSV_STREAMING_ENABLED`) is off, its default. While the setting is on, "Export every row when the service streams CSV" governs what the export asks for and how the file is delivered, and the ceiling tooltip and the possibly-partial notice below SHALL NOT be shown.

Before the user activates it, the action SHALL state the export's ceiling — that a file holds at most 1,000 rows — in a tooltip reachable by hover and by keyboard focus, and in the action's accessible description. For a result produced by SQL the tooltip SHALL add that a lower `LIMIT` in the statement exports fewer rows.

The export SHALL re-execute the request that produced the shown result — not the query as it currently stands in the editor or builder. A result produced from the Builder view SHALL be exported through the service's structured CSV endpoint (`POST /v1/queries/execute-csv`) with the run's query, its page replaced by the first page of 1000 rows — the service's per-request maximum — so the file starts at the first matching row whatever page the grid showed: an offset page keeps its type and `include_total` with offset 0 and limit 1000, a cursor page keeps its type with no cursor and limit 1000, and a query with no page gets an offset page of 1000 without a total. Everything else in the query (entity, mode, columns, filter, grouping, sort) SHALL be sent unchanged. A result produced by SQL — from the SQL view or from an AI-message run that ran SQL — SHALL be exported through the SQL CSV endpoint (`POST /v1/queries/execute-sql-csv`) with the statement unchanged, so its own limit (or the service default) applies; the statement text SHALL NOT be rewritten. A failed run, which leaves the previous result shown, SHALL leave the export bound to the request that produced that result. A relative time range is evaluated again when the export runs, so the file reflects the window at export time.

When the downloaded file may not hold every matching row, the export SHALL tell the user so through a notification shown with the download: when the service reported a total count larger than the number of records in the file, the notice SHALL name both numbers; otherwise, when the file holds 1000 records, the notice SHALL say the file reached the 1000-row maximum and more rows may match. A file under that maximum with no larger total SHALL download without a notice.

The export SHALL run with the signed-in user's own token, as Run does, and SHALL be cancelled when the user leaves the page. On success the browser SHALL download the file the service returned, under the file name the service sent, with its bytes unchanged. On failure the export SHALL surface the service's error message through the app's error notification, SHALL NOT download a file, and SHALL leave the shown result unchanged.

#### Scenario: Export is not offered before a run

- **WHEN** the query builder page is open and no query has been run yet
- **THEN** no Export CSV action is shown

#### Scenario: Export is offered for a shown result in both views

- **WHEN** a run has produced a result
- **THEN** an enabled Export CSV action is shown in the results header
- **AND** it is still shown after switching to the Chart view

#### Scenario: The 1000-row ceiling is stated before export

- **WHEN** the CSV streaming setting is off and the user hovers or focuses the Export CSV action
- **THEN** a tooltip says the file holds at most 1,000 rows

#### Scenario: Export is offered for an empty result

- **WHEN** a run returns no rows
- **THEN** the Export CSV action is shown and enabled

#### Scenario: Export sends the request that produced the result

- **WHEN** the user runs a query, then edits the query without running it again, and activates Export CSV
- **THEN** the export sends the request that produced the shown result, not the edited one

#### Scenario: A structured run exports through the structured CSV endpoint

- **WHEN** the CSV streaming setting is off, the shown result came from the Builder view and the user activates Export CSV
- **THEN** the service's structured CSV endpoint is called with the query the run sent, its page widened to the first 1000 rows

#### Scenario: A structured export asks for the first 1000 rows

- **WHEN** the CSV streaming setting is off, the shown result came from an offset-paged run with limit 25 and offset 50, and the user activates Export CSV
- **THEN** the structured CSV endpoint is called with offset 0 and limit 1000
- **AND** the rest of the query is the same as the run sent

#### Scenario: A cursor-paged export starts from the first page

- **WHEN** the CSV streaming setting is off and the shown result came from a cursor-paged run that had moved past its first page
- **THEN** the structured CSV endpoint is called with no cursor and limit 1000

#### Scenario: A file at the maximum is reported as possibly partial

- **WHEN** an export returns 1000 records and the service reported no total
- **THEN** the file is downloaded
- **AND** a notification says the file reached the 1000-row maximum and more rows may match

#### Scenario: A reported total larger than the file is named

- **WHEN** an export returns 1000 records and the service reported a total of 4200
- **THEN** a notification names 1000 of 4200 rows

#### Scenario: A complete file downloads without a notice

- **WHEN** an export returns fewer than 1000 records and no larger total
- **THEN** the file is downloaded and no notification is shown

#### Scenario: A SQL run exports through the SQL CSV endpoint

- **WHEN** the CSV streaming setting is off, the shown result came from the SQL view and the user activates Export CSV
- **THEN** the service's SQL CSV endpoint is called with the same statement the run sent

#### Scenario: Successful export downloads the service's file

- **WHEN** the export succeeds
- **THEN** the browser downloads the returned CSV under the file name the service sent

#### Scenario: Export shows progress while it runs

- **WHEN** an export is in progress
- **THEN** the Export CSV action shows a spinner instead of its icon, is marked busy, and is disabled until it settles

#### Scenario: Failed export surfaces the service error

- **WHEN** the service rejects the export (for example a limit above its maximum, or an exceeded query budget)
- **THEN** an error notification shows the service's message
- **AND** no file is downloaded
- **AND** the shown result is unchanged

#### Scenario: A failed run keeps the export bound to the shown result

- **WHEN** a run succeeds, a later run fails, and the user activates Export CSV
- **THEN** the export sends the request of the successful run whose result is still shown

## ADDED Requirements

### Requirement: Export every row when the service streams CSV

The console SHALL read a server-side setting, `ANALYTICS_CSV_STREAMING_ENABLED` (default `false`), that states the Analytics service runs its CSV endpoints with no row limit (`QUERY_CSV_STREAMING=true`). The service does not report its mode, so the console SHALL take the setting as given and SHALL NOT probe the service for it.

While the setting is on, activating Export CSV SHALL open an export dialog instead of starting the export. The dialog SHALL be the same for a result produced from the Builder view and one produced by SQL, and SHALL offer two choices:

- **Limit to a number of rows**, selected when the dialog opens, with a number field. When the dialog opens the field SHALL hold the run's row bound: for a Builder run, the limit of the run's page (the Builder's default page size when the run had no page); for a SQL run, the statement's effective limit as the service's SQL validation (`POST /v1/queries/validate-sql`) reports it — the statement's own `LIMIT`, or the service default when it has none. When that validation cannot be read, the field SHALL hold the number of rows the shown result holds. A plain Export therefore downloads the rows the user's own limit bounds;
- **All matching rows**, with a caption stating what it does to the run's limit: for a Builder run, that it ignores the limit set in the query; for a SQL run, that the statement's `LIMIT` still applies.

The number field SHALL accept only a whole number of at least 1, with no upper bound. While **Limit to a number of rows** is selected and the field is empty or holds anything else, the dialog SHALL show a validation error under the field and its Export action SHALL be disabled. **All matching rows** SHALL ignore the field. Cancel SHALL close the dialog without exporting.

The export SHALL re-execute the request that produced the shown result, as the capped export does, and SHALL send:

- for **All matching rows**: a Builder query with its page removed and everything else unchanged, through `POST /v1/queries/execute-csv`; a SQL statement unchanged, through `POST /v1/queries/execute-sql-csv`. The console SHALL add no limit, so a SQL statement's own `LIMIT` still bounds the file;
- for **Limit to a number of rows** with N: a Builder query with an offset page of offset 0 and limit N and everything else unchanged; a SQL statement wrapped so that the service returns only the first N rows of the statement's result, in the statement's own row order, with the statement text otherwise unchanged. A statement with its own smaller `LIMIT` SHALL still return no more rows than that `LIMIT`.

The file SHALL be delivered through the browser's own download, written as it arrives, so that its size is not bounded by the console's or the browser's memory; its progress and any interruption after it starts SHALL show in the browser's download list. The console SHALL pass the service's response on to the browser as it arrives, without holding the whole file, under the file name the service sent and with its bytes unchanged. When the service's transfer ends without completing, the console SHALL end its own response to the browser without completing it as well, so that the browser never takes a cut-off export for a complete file.

A failure before the file starts SHALL be surfaced through the app's error notification with the service's message, SHALL NOT download a file, and SHALL leave the page and the shown result unchanged. When the service answers `429` with `csv_stream_limit_reached`, the notification SHALL say that every export slot is in use and to try again shortly. The Export CSV action SHALL be busy, as in the capped export, from the dialog's Export until the file starts downloading or the export fails. Leaving the page before the file starts SHALL cancel the export.

The export SHALL run with the signed-in user's own token, as Run does. The console's download route SHALL refuse a request that does not come from the console's own origin.

#### Scenario: Setting off keeps the capped export

- **WHEN** the CSV streaming setting is off and the user activates Export CSV
- **THEN** no export dialog opens
- **AND** the export asks for the first 1000 rows, as before

#### Scenario: Setting on opens the export dialog

- **WHEN** the CSV streaming setting is on and the user activates Export CSV
- **THEN** an export dialog opens with Limit to a number of rows selected and an All matching rows choice
- **AND** no ceiling tooltip is shown on the Export CSV action

#### Scenario: A Builder run fills in its page size

- **WHEN** the shown result came from a Builder run whose page limit was 25, and the user opens the export dialog
- **THEN** the row-count field holds 25

#### Scenario: A SQL run fills in its LIMIT

- **WHEN** the shown result came from the statement `SELECT trace_id FROM dial_usage_log LIMIT 500`, and the user opens the export dialog
- **THEN** the row-count field holds 500

#### Scenario: A SQL run without a LIMIT fills in the service default

- **WHEN** the shown result came from a statement with no `LIMIT`, and the user opens the export dialog
- **THEN** the row-count field holds the service's default limit

#### Scenario: All matching rows says what happens to the run's limit

- **WHEN** the export dialog is open for a Builder run
- **THEN** the All matching rows choice says it ignores the limit set in the query
- **AND** for a SQL run it says the statement's `LIMIT` still applies

#### Scenario: An invalid row count blocks the export

- **WHEN** Limit to a number of rows is selected and the field is empty, zero, negative or not a whole number
- **THEN** a validation error is shown under the field
- **AND** the dialog's Export action is disabled

#### Scenario: All matching rows of a Builder run sends no page

- **WHEN** the shown result came from an offset-paged Builder run with limit 25 and offset 50, and the user exports all matching rows
- **THEN** the structured CSV endpoint is called with the run's query and no page

#### Scenario: A row limit on a Builder run sends a first page of N

- **WHEN** the shown result came from a cursor-paged Builder run, and the user exports the first 20000 rows
- **THEN** the structured CSV endpoint is called with an offset page of offset 0 and limit 20000, and the rest of the query unchanged

#### Scenario: All matching rows of a SQL run sends the statement unchanged

- **WHEN** the shown result came from a SQL run, and the user exports all matching rows
- **THEN** the SQL CSV endpoint is called with the statement exactly as the run sent it

#### Scenario: A row limit on a SQL run keeps its order

- **WHEN** the shown result came from a statement ordered by a column, and the user exports the first 10000 rows
- **THEN** the SQL CSV endpoint is called with the statement wrapped to return its first 10000 rows
- **AND** the file's rows follow the statement's order

#### Scenario: The file downloads through the browser

- **WHEN** the user exports and the service starts sending the file
- **THEN** the browser downloads it under the file name the service sent, shown in the browser's download list

#### Scenario: A transfer cut off by the service is not completed

- **WHEN** the service's transfer ends without completing after the file has started
- **THEN** the console's response to the browser ends without completing as well

#### Scenario: Every export slot taken

- **WHEN** the user exports and the service answers `429` with `csv_stream_limit_reached`
- **THEN** an error notification says every export slot is in use and to try again shortly
- **AND** no file is downloaded and the page is unchanged

#### Scenario: A rejected export surfaces the service's message

- **WHEN** the user exports and the service rejects the request before the file starts (for example an exceeded query budget)
- **THEN** an error notification shows the service's message
- **AND** no file is downloaded and the shown result is unchanged

#### Scenario: The action is busy until the file starts

- **WHEN** the user confirms the export dialog and the service has not yet started sending the file
- **THEN** the Export CSV action shows a spinner, is marked busy, and is disabled

#### Scenario: A request from another origin is refused

- **WHEN** the download route receives a request whose origin is not the console's own
- **THEN** it answers `403` and does not call the service
