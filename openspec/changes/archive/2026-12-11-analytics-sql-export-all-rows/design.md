## Context

See proposal.md — Why. The SQL "All matching rows" request is built in the CSV helper `toStreamedExportRequest`
(`utils/csv-export.ts`): for SQL it sends the statement unchanged. The export dialog (`Modals/ExportCsvPopup.tsx`) takes
the choice and the statement's effective limit from `getSqlEffectiveLimit` (`POST /v1/queries/validate-sql`). The
service has no flag for ignoring a statement's `LIMIT`, so the console does it on the export request only.

The statement the user runs, and the grid it fills, are never edited. Only the request for the download differs.

## Goals / Non-Goals

**Goals:**

- "All matching rows" on a SQL run returns every row the statement matches: its top-level `LIMIT` and `OFFSET` are
  removed, the same as a Builder run's "All matching rows" removes its page.
- The rewrite is small enough to read in one sitting, with no SQL parser.
- A statement the rewrite cannot handle safely offers no "All" choice rather than a wrong file.

**Non-Goals:**

- Full SQL parsing or formatting of the statement.
- Changes to the service or to capped mode.

## Decisions

### D1. A tokenizer that finds the trailing top-level clauses, not a parser

A small scanner walks the statement once. It skips single-quoted strings, double-quoted and backtick-quoted
identifiers, `--` line comments and `/* */` block comments, and tracks parenthesis depth. It records the top-level
`LIMIT` and `OFFSET` keywords with their positions, and whether `UNION` or `WITH` occurs at depth zero.

Rejected: a SQL parser (a new dependency and a grammar that must match the service's SQL subset, which is not
standard SQL); a regular expression over the whole text (matches `LIMIT` and `OFFSET` inside subqueries and strings).

### D2. Remove the trailing `LIMIT n` and `OFFSET m`, nothing else

The rewrite is accepted only when the statement ends, after trailing semicolons, with a top-level `LIMIT n`, an
`OFFSET m`, or both, each taking a plain integer. Those clauses are cut out, and the statement keeps everything before
them: `LIMIT 500 OFFSET 100` and `OFFSET 100` both become the statement without them.

Removing `OFFSET` as well follows from what "All" means: the user asks for every matching row, and an offset would
still hide the first rows. The Builder already behaves this way, since its "All matching rows" drops the whole page,
offset included. A statement that ends in anything else (`FETCH`, `FOR UPDATE`, a second clause, an expression) is
refused, not rewritten.

### D3. Check the result with the service before offering it

When the dialog opens, the console sends the rewritten statement to `POST /v1/queries/validate-sql`, the same call
that already prefills the row count. If it does not validate, "All matching rows" is not offered. This catches
mistakes in the scanner (for example a `LIMIT` that is part of an expression) without the console having to know the
service's grammar.

Cost: one more validation call per SQL run when the dialog opens. It reuses the call that already exists.

### D4. Availability rules, in order

1. No top-level `LIMIT` and no top-level `OFFSET`: offer "All", send the statement unchanged.
2. Top-level `UNION` or `WITH`: do not offer "All".
3. A top-level `LIMIT` or `OFFSET` that is not part of the trailing clauses, or takes more than a plain integer: do
   not offer "All".
4. Otherwise remove the trailing `LIMIT` and `OFFSET`, validate through the service, and offer "All" only if it
   validates.

### D5. One caption for both run kinds

The caption under "All matching rows" is the same for a Builder run and a SQL run: "Exports all rows of the query,
ignoring its limit." It holds for both: a Builder run drops its page, a SQL run drops its `LIMIT` and `OFFSET`. The
caption stays, because it is the only place the user learns what the choice does to the run's limit.

## Risks / Trade-offs

- [The scanner misreads a statement, for example a comment syntax the service accepts and the scanner does not] →
  the validation in D3 refuses the rewritten statement; the file is never built from a bad rewrite. The tests cover
  the comment and quote forms the service's subset uses.
- [The clause removed is one the user meant to keep, because of an unusual layout] → the scanner refuses unusual
  layouts (D2, D4 rule 3) instead of guessing.
- [Dropping the limit on a large statement] → this is the requested behaviour. The streaming mode's time and slot
  ceilings already apply, unchanged by this change.
- [The file no longer matches the grid row for row] → the grid is the statement with its `LIMIT` and `OFFSET`; the file
  is the statement without them. This is the product intent of "All matching rows", and the caption (D5) names it.
  Ordering without `ORDER BY` is still not defined, as before.

## Migration Plan

Ships with the streaming export that is already on `development`. No setting, no service change. Rollback is a
revert of the helper and the availability rule; the requirement text returns to its previous form.

## Open Questions

_None._
