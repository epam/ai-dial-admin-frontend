## Why

In the streamed CSV export dialog, "All matching rows" for a SQL run appears late. The console first asks the service
whether the statement still validates without its top-level `LIMIT` and `OFFSET`, and offers the choice only after the
answer comes back. The user opens the dialog and sees the second choice show up a moment later, and many users open it
only to look and never download. The check also repeats an error path that already exists: a statement the service
rejects before the file starts surfaces through the app's error notification with the service's message.

## What Changes

- "All matching rows" is offered at once for every SQL run the console can rewrite without the service: a statement
  with no top-level `LIMIT` and `OFFSET`, or one that ends in plain trailing `LIMIT` and `OFFSET` clauses.
- The dialog no longer sends the statement without its `LIMIT` and `OFFSET` to `POST /v1/queries/validate-sql`.
- If the service rejects the rewritten statement when the user exports, the export fails the way any rejected export
  does: an error notification with the service's message, no file, the page and the shown result unchanged.
- The refusals the console decides by itself stay: a top-level `UNION` or `WITH` together with a `LIMIT` or `OFFSET`, a
  `LIMIT` or `OFFSET` that is not among the trailing clauses or takes more than a plain number, and unreadable text
  still offer only "Limit to a number of rows", at once.
- **BREAKING for the stated rule only:** the scenario "A statement that does not validate without its LIMIT offers no
  All matching rows choice" is replaced by one for the rejection at export time. OpenSpec does not let a modified
  requirement drop a scenario, so the requirement is removed and added again as "Export every row of a query when the
  service streams CSV", with every other scenario unchanged.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `analytics/query-viewer`: the requirement "Export every row when the service streams CSV" is replaced by "Export every
  row of a query when the service streams CSV". It no longer checks the statement without its `LIMIT` when the dialog
  opens, and a rejection of that statement surfaces as the export's error notification.

## Non-goals

- Any change to the rewrite itself, to the refusals the console decides by itself, or to the Builder export.
- A new error message: the rejection reuses the existing export error notification.
- Capped (non-streaming) mode: "All matching rows" stays hidden there, as now.

## Impact

- `src/app/[lang]/queries/actions.ts` loses the statement validation action added for the pre-check, with its tests.
- `Modals/use-all-rows-availability.ts` and its use in `Modals/ExportCsvPopup.tsx`: availability of "All" for SQL
  becomes a synchronous decision from the scan.
- Tests of the popup change to match: no wait, no validation call.
- `openspec/specs/analytics/query-viewer/spec.md`, through the delta of this change.
