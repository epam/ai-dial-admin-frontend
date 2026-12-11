## Context

See proposal.md — Why. Today the export dialog (`Modals/ExportCsvPopup.tsx`) asks `useAllRowsAvailability` whether to
offer "All matching rows". For a SQL run whose top-level `LIMIT` or `OFFSET` the console removes, the hook sends the
rewritten statement to the service through the `isSqlStatementValid` server action and offers the choice only after a
positive answer. The rewrite itself (`removeTrailingLimitOffset`) and the refusals it decides alone (`UNION`/`WITH`,
non-trailing or non-plain clauses, unreadable text) are synchronous and need no service.

A rejected export already has a path: a failure before the file starts reaches the app's error notification with the
service's message, with no file and the page and result unchanged.

## Goals / Non-Goals

**Goals:**

- The dialog decides at once, in the same render, whether to offer "All matching rows".
- A statement the service rejects without its `LIMIT` ends in the existing export error path, not in a silent
  absence of the choice.

**Non-Goals:**

- Any change to the scanner, to what it removes, or to what it refuses.
- A new message or a new error path for the rejection.

## Decisions

### D1. Availability is a pure function of the scan

"All matching rows" is offered for a Builder run, for a SQL run with nothing to remove, and for a SQL run whose
trailing `LIMIT` and `OFFSET` the scanner removes. It is not offered when the scanner refuses the statement. The
decision reads the removal result and nothing else, so it needs no state, no effect and no wait. It moves out of the
hook into a plain helper next to the scanner, because a utility that maps input to output is where the repository keeps
such logic.

Rejected: keeping the hook and returning "offered" while the check runs (the choice would flip back to hidden when the
check fails, which is the same flicker in the other direction); validating only when the user presses Export (the
service already validates the statement when it runs the export, so the extra call repeats work and adds a wait before
every download of a SQL statement).

### D2. The service's rejection is the check

When the user exports, the console sends the rewritten statement. If the service rejects it, the failure arrives before
the file starts and surfaces as the export's error notification with the service's message. The user may pick the
choice, press Export and see an error instead of a file; the statement was already accepted by the service when it ran
with its `LIMIT`, so the case is a mis-scan or an unusual layout and is rare.

### D3. The validation action leaves the server actions

`isSqlStatementValid` exists only for this check. With no caller it is deleted with its tests, rather than left as
unused code. The service's validation stays in use for the row-count prefill, which this change does not touch.

## Risks / Trade-offs

- [A scanner mistake now shows as an error at export, not as a missing choice] → the scanner refuses unusual layouts
  before this point, its tests cover the quote and comment forms, and the error carries the service's own message.
- [The file is built from a statement the console never validated] → the service validates every export itself and
  refuses before the first byte, so no partial file is produced.

## Migration Plan

No setting and no service change. Rollback is a revert of this change: the availability check and the validation
action return, and the requirement text returns to its previous form.
