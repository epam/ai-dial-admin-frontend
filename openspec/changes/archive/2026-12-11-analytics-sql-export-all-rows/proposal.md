## Why

In the streamed CSV export, the "All matching rows" choice sends a SQL statement exactly as the user ran it. A `LIMIT` the user wrote stays in the statement, so the file holds only that many rows. The user reads "All matching rows" as every row, and the file disagrees. The Analytics service will not add a flag for this, so the console has to handle it.

## What Changes

- For a SQL run, "All matching rows" removes the statement's top-level `LIMIT` and `OFFSET` from the request sent for the download, the same way a Builder run's "All matching rows" drops its page. Clauses inside subqueries, CTEs and `UNION` branches are not touched.
- The caption under "All matching rows" is the same for a Builder run and a SQL run: "Exports all rows of the query, ignoring its limit." The caption stays.
- The text in the editor and in the result never changes. Only the request for the download differs.
- If the top-level `LIMIT` cannot be removed safely, "All matching rows" is not offered for that run, and "Limit to a number of rows" keeps working as now. The check is that the edited statement still validates through `POST /v1/queries/validate-sql`.
- **BREAKING for the stated rule only:** the requirement "the statement text SHALL NOT be rewritten" is narrowed to the editor and the result. Export requests may change the statement in the two defined ways (wrapping for "Limit to N", removing the top-level `LIMIT` for "All").

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `analytics/query-viewer`: "Export every row when the service streams CSV" changes what "All matching rows" sends for a SQL run, and when that choice is unavailable.

## Non-goals

- A SQL parser in the console. The removal works on the trailing top-level `LIMIT` and `OFFSET` clauses and is checked by the service's validation.
- Any change to the service. The flag was considered and dropped by the service team.
- Removing the caption under "All matching rows". It stays.
- Capped (non-streaming) mode: "All matching rows" stays hidden there, as now.

## Impact

- `src/components/Analytics/QueryBuilder/utils/csv-export.ts` (the SQL request for "All"), a new helper for the top-level clause scan, `validate-sql` call from the export path.
- `Modals/ExportCsvPopup.tsx` and `Modals/use-export-row-count.ts` (availability of "All" for SQL).
- Tests for the scan: strings, quoted identifiers, comments, subqueries, `UNION`, `WITH`, `OFFSET`, trailing semicolons.
- `openspec/specs/analytics/query-viewer/spec.md`, through the delta of this change.
