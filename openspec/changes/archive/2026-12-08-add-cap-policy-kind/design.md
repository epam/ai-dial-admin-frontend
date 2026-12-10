# Design

## Context

Policy Assignments is one UI entity over two same-named Core records, written by `server/policies/assignment-pair.ts`
and shaped by `utils/policies/pair.ts` (see `platform-policy-assignments`). Today it is budget-only: `KIND_OPTIONS` has
one value, `toPolicyPayload` always writes a `priority`, `DialPolicyAssignment` has no `attachedTo`, and the Kind label
is the single string `KindBudget`. Core now has the `cap` kind (epam/ai-dial-core#2423): no `priority`, `kind`
immutable once stored, `attachedTo: "<costObject>/<id>"` on the assignment (refused on a budget's assignment and on a
policy), a host that cannot be deleted while a cap hangs on it (409), and a cap policy that pins its subject is
self-applying and takes no assignment. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**
- A cap is created, shown, edited, moved, duplicated and deleted through the same pair code path as a budget.
- No behaviour change for budgets and for the key-owned budget policy that shares `PolicyDraft`, `PolicyFields`,
  `toPolicyPayload` and `fromPair`.

**Non-Goals:**
- A second entity, list or route for caps; self-applying caps (see proposal.md).

## Decisions

### D1. A cap is the same pair, differing in three fields
The policy gets `kind: cap` and no `priority`; the assignment gets an optional `attachedTo`. Nothing else differs, so
`createAssignmentPair`, `movePair`, `removeAssignmentPair`, the compensation on a failed assignment write and the
duplicate flow are reused as they are. The policy still pins neither subject nor cost object: a cap pinning its subject
would be self-applying and Core would answer 422 for the assignment.
**Rejected: a separate Cap entity/list** — it would copy the pair code, the modal and the detail view for a delta of
one field, and split one concept ("a limit on spend") across two menu entries.

### D2. `kind` drives the shape; `priority` becomes optional in the payload
`toPolicyPayload(entity, priority?)` omits `priority` when `entity.kind` is `cap`. `writePolicy` skips the cost-object
priority read and the 409 retry for a cap, and the update path writes a stored cap without falling back to
`DEFAULT_PRIORITY`. The key-owned budget policy passes `kind` undefined, so it still gets a priority.
`toAssignmentPayload` writes `attachedTo` only when the kind is `cap`: Core refuses it on a budget's assignment.
**Rejected: always write `attachedTo` when set** — a stray value on a budget would turn a save into a 422.

### D3. The entity keeps the host's name; the id is derived
`PolicyAssignmentEntity.attachedTo?` holds the host's name, and the stored id is `${costObject}/${attachedTo}`
(`getPairPath`). `fromPair` strips the cost-object prefix and keeps the raw value when a record written through the API
does not start with it. This matches how `name` and the cost object already relate to the path, and the select works
in names, like the list does.

### D4. Hosts come from the assignments of the cost object, not from its policies
A server action returns the names of the budget pairs of a cost object: list its assignments, read each assignment's
`policy`, read each distinct policy once, keep those whose kind is `budget` (a missing kind counts as budget, as
`fromPair` does). The modal calls it when Kind is Cap and the cost object is valid, and again when the cost object
changes.
**Rejected: list the policies of the folder only** (the one-call shape of `getCostObjectPriorities`) — the folder also
holds key-owned `<name>-key` policies and policies with no assignment, which Core refuses as hosts.
**Rejected: a free-text `<costObject>/<id>` field** — Core would validate it, but a typo then costs a failed create
and the user has to know the id format.
The read waits one second after the last keystroke (`useDebouncedValue`), so typing a name issues one read rather than
one per prefix. Because the options stay empty during that wait, loading is derived rather than stored: it holds while
the budgets on hand are not those of the typed cost object, which covers the wait and the read, and the select shows
the kit's `caption` with the shared Loading text.
The cost is two reads per budget of one cost object, only while a cap is being created.

### D5. Kind, attachment and the attached cap's cost object are read-only; the stored `attachedTo` is round-tripped
Kind is already disabled in the detail view; its single option becomes the entity's own kind label. Attached to is
read-only text, and `CostObjectField` is disabled for an attached cap, because `attachedTo` must stay in the cap's own
cost object and a move would break it. Because an update writes the whole assignment, `attachedTo` is part of
`toAssignmentPayload` and `hasAssignmentChanged` for a cap: dropping it on an unrelated save would turn an attached cap
into a standalone ceiling over the whole cost object, with no error from Core. A spec scenario and a test pin that.
**Rejected: editable Attached to** — re-attaching changes the counter-row path (rows live under the host), so spend
restarts at zero; it would need the "counting restarts" notice and a re-validation of the host on every edit for a
case equal to delete-and-create.

### D6. Bulk delete orders caps before budgets in the server module
`removeAssignmentPairs` reads the stored assignments of the selection, deletes those with `attachedTo` first, keeping
the selection order inside each group, and stays fail-fast. Core's 409 for a host that still has caps outside the
selection is shown unchanged.
**Rejected: rely on Core's 409** — a selection that lists the budget first would fail on a request the user can
reasonably expect to succeed.
Moving or deleting a host that still has caps hits the same 409 and is reported as is; the move creates the new pair
first, so a refused delete leaves a duplicate budget under the new cost object, as any failed delete after a move does
today.

### D7. Kind labels and the cap hint are data, not a branch in each component
Kind labels come from a lookup keyed by `PolicyKind` (`Budget`, `Cap`) used by the create modal and the detail view;
the single `KindBudget` string is replaced. The hint is one component rendered by both when the kind is `cap`
(components.md: shared pieces live next to the pair controls, not duplicated).

## Risks / Trade-offs

- **Older Core cannot read `kind: "cap"`** → the console does not gate the option by Core version; Core's error is shown
  unchanged. Revisit if Core exposes a capability flag.
- **A cap has no Kind column in the list** → intentional (metadata-only list); the kind is visible on open.
- **Host list can be stale** (a budget deleted between modal open and Create) → Core answers 422 for the unknown host,
  shown unchanged, and the modal stays open with the values.
- **Shared-policy assignments** (`isPolicyShared`) stay read-only for policy fields; a shared cap policy is shown with
  its fields disabled like a shared budget.
- **Shared code touches keys** → covered by keeping `kind` optional in `PolicyDraft` and by running the existing key
  specs unchanged.
