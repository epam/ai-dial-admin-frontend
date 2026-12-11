## REMOVED Requirements

### Requirement: Export every row when the service streams CSV
**Reason**: Replaced by "Export every row of a query when the service streams CSV", which offers "All matching rows" for a SQL run at once instead of after a service check.
**Migration**: Use "Export every row of a query when the service streams CSV".

## ADDED Requirements

### Requirement: Export every row of a query when the service streams CSV

The console SHALL read a server-side setting, `ANALYTICS_CSV_STREAMING_ENABLED` (default `false`), that states the Analytics service runs its CSV endpoints with no row limit (`QUERY_CSV_STREAMING=true`). The service does not report its mode, so the console SHALL take the setting as given and SHALL NOT probe the service for it.

While the setting is on, activating Export CSV SHALL open an export dialog instead of starting the export. The dialog SHALL be the same for a result produced from the Builder view and one produced by SQL, and SHALL offer two choices:

- **Limit to a number of rows**, selected when the dialog opens, with a number field. When the dialog opens the field SHALL hold the run's row bound: for a Builder run, the limit of the run's page (the Builder's default page size when the run had no page); for a SQL run, the statement's effective limit as the service's SQL validation (`POST /v1/queries/validate-sql`) reports it — the statement's own `LIMIT`, or the service default when it has none. When that validation cannot be read, the field SHALL hold the number of rows the shown result holds. A plain Export therefore downloads the rows the user's own limit bounds;
- **All matching rows**, with the caption "Exports all rows of the query, ignoring its limit." for both kinds of run;

The number field SHALL accept only a whole number of at least 1, with no upper bound. While **Limit to a number of rows** is selected and the field is empty or holds anything else, the dialog SHALL show a validation error under the field and its Export action SHALL be disabled. **All matching rows** SHALL ignore the field. Cancel SHALL close the dialog without exporting.

The export SHALL re-execute the request that produced the shown result, as the capped export does, and SHALL send:

- for **All matching rows**: a Builder query with its page removed and everything else unchanged, through `POST /v1/queries/execute-csv`; a SQL statement with its top-level `LIMIT` and `OFFSET` removed, through `POST /v1/queries/execute-sql-csv`; a SQL statement that has no top-level `LIMIT` or `OFFSET` unchanged. The console SHALL add no limit;
- for **Limit to a number of rows** with N: a Builder query with an offset page of offset 0 and limit N and everything else unchanged; a SQL statement wrapped so that the service returns only the first N rows of the statement's result, in the statement's own row order, with the statement text otherwise unchanged. A statement with its own smaller `LIMIT` SHALL still return no more rows than that `LIMIT`.

The text of a SQL statement SHALL NOT change in the editor or in the result: the statement the user runs, and the grid it fills, are as written. The export request alone may differ from that text, in the two ways listed above. Only the top-level `LIMIT` and `OFFSET` are removed: the trailing clauses of the statement, outside parentheses, string literals, quoted identifiers and comments, after any trailing semicolons. A statement whose top level contains `UNION` or `WITH`, or whose top-level `LIMIT` or `OFFSET` is not among the trailing clauses or takes more than a plain number, offers no **All matching rows** choice. A statement with no top-level `LIMIT` and no top-level `OFFSET` at all offers it and is sent unchanged. The console SHALL offer the choice as soon as the dialog opens, without asking the service first. When the service rejects the statement without its top-level `LIMIT` and `OFFSET` at export, the export fails as any export the service rejects before the file starts.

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

- **WHEN** the export dialog is open for a Builder run or for a SQL run
- **THEN** the All matching rows choice shows the caption "Exports all rows of the query, ignoring its limit."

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

- **WHEN** the shown result came from a SQL run whose statement has no top-level `LIMIT`, and the user exports all matching rows
- **THEN** the SQL CSV endpoint is called with the statement exactly as the run sent it

#### Scenario: All matching rows of a SQL run removes the statement's LIMIT

- **WHEN** the shown result came from the statement `SELECT trace_id FROM dial_usage_log LIMIT 500`, and the user exports all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log`
- **AND** the editor and the result still show the statement with `LIMIT 500`

#### Scenario: All matching rows of a SQL run removes the statement's OFFSET

- **WHEN** the statement `SELECT trace_id FROM dial_usage_log ORDER BY request_time LIMIT 500 OFFSET 100` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log ORDER BY request_time`

#### Scenario: All matching rows of a SQL run removes an OFFSET without a LIMIT

- **WHEN** the statement `SELECT trace_id FROM dial_usage_log ORDER BY request_time OFFSET 100` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log ORDER BY request_time`

#### Scenario: A LIMIT inside a subquery is not removed

- **WHEN** the statement `SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with the statement exactly as written, because it has no top-level `LIMIT`

#### Scenario: A statement with UNION offers no All matching rows choice

- **WHEN** the statement `SELECT trace_id FROM a UNION ALL SELECT trace_id FROM b LIMIT 5` is run and the user opens the export dialog
- **THEN** the dialog offers only **Limit to a number of rows**

#### Scenario: All matching rows of a SQL run is offered at once

- **WHEN** the shown result came from a statement whose top-level `LIMIT` the console can remove, and the user opens the export dialog
- **THEN** the dialog offers **All matching rows** as soon as it opens
- **AND** no request is sent to the service to check the statement

#### Scenario: A statement the service rejects without its LIMIT fails the export

- **WHEN** the user exports all matching rows of a statement and the service rejects the statement without its top-level `LIMIT` and `OFFSET` before the file starts
- **THEN** an error notification shows the service's message
- **AND** no file is downloaded and the page and the shown result are unchanged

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
