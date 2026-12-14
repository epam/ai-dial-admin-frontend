## 1. Drop the service check

- [x] 1.1 Delete the statement validation server action that only the availability check calls, with its tests
- [x] 1.2 Replace the availability hook with a pure helper next to the scanner that returns whether "All matching rows" is offered for a request: always for a Builder run and for a SQL run with nothing to remove, never when the scanner refuses the statement, and yes when it removes the trailing clauses; delete the hook; cover each case in the scanner's utility tests

## 2. Offer the choice at once

- [x] 2.1 Use the helper in the export dialog so the choice is decided in the dialog's first render, with no wait and no request
- [x] 2.2 Update the dialog's tests: the choice is present at once for a statement with a removable `LIMIT`, and the cases that waited for or failed a validation are removed; keep the cases for `UNION`, `WITH`, non-trailing clauses, a statement with no `LIMIT`, and a `LIMIT` inside a subquery
