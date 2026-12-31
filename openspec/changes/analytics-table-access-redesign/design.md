## Context

See proposal.md for the motivation. The Access tab is `components/Analytics/Tables/access/`: `AccessTab` (grid, search,
toggles), `RoleDrawer` (the modal drawer with its steps), `ColumnLimitStep`, `RowLimitEditor`, and `useTableAccess`, which
owns the loaded entries, the `generation` and the two mutations. `TableDetailView` renders the tab inside the page card and,
for the Properties tab only, a second card beside it (`TableColumnPanel` → `ColumnPanel`).

What shapes the approach:

- The service contract (epam/ai-dial-analytics#135). An entry's `columns` is `{"selector":"all"}`,
  `{"selector":"non_sensitive"}` or a non-empty list. It is mandatory with `read` (422 otherwise) and may be `null`
  without it. `sensitive` as a privilege is refused with 422. `read` no longer gives `get`; `modify` still does. An
  enrichment accepts neither `get`, `read`, `rows` nor `columns` (409).
- A row or column policy stays in force for a role that reaches the table by another path, whether or not this entry
  holds `read`.
- The Query Builder's chips hold a flat list of conditions joined by AND, with literal values only. `FilterPanel` is bound to
  the Query Builder's context; `ChipPopup`, `Chip`, `ChipPopupPanel` and the pure functions of `Chips/utils/filter.ts` are not.
- `Common/*` components, and shared Analytics components, are not extended for one caller.

## Goals / Non-Goals

**Goals:**

- One entry model for the grid, the panel and the request, matching the service's shape.
- No save drops or widens a stored policy the user did not touch or could not see.
- The panel looks and behaves as the published column's panel does.

**Non-Goals:**

- Generalizing the column panel and the role panel into one component.
- Teaching the Query Builder's chips about caller values, OR or NOT.

## Decisions

**The console supports the new contract only.** Types and requests describe one contract, and the release is ordered after
the service's. Alternative considered: detect the version and support both. Rejected: the two disagree on what `read`
means, so the panel would need two permission models, and the old one is removed by a stored-data migration.

**The entry's columns are a union, not a flag plus a list.** `TableColumnPolicy` is `ColumnSelectorPolicy | string[]`, with a
`ColumnSelector` enum for `all` and `non_sensitive`. `sensitive` leaves `TableGrantKey` and `TablePermissions`, and
`sensitive_without_verb` leaves the reasons. The panel's choice is an enum of three values derived from the policy.
`catalog-import.ts` follows through `TableAccessEntry`, and needs no change of its own. The response's
`sensitive_columns` is not modelled: every column definition the tab holds already says whether it is sensitive.

**Column access starts at "All non-sensitive columns".** The mockup shows **All columns** selected. The panel starts a role that is
given **Read** at the narrower choice, because the wider one exposes sensitive data, now and for columns added later, to a
user who only ticked **Read**. The wider choice is one click away and carries its notice.

**The panel's draft keeps schema access as one value.** Schema access is None, Get or Modify, so "Modify without Get" cannot
be expressed. It is stored as `[]`, `["get"]` or `["modify"]`; an entry stored with both reads as Modify and saves as
`modify`, which grants the same. The grid shows Get as granted for a Modify role, with the accessible name saying it is
included.

**Hidden policies are sent back as stored.** With **Read** off, `rows` and `columns` are the stored values, or `null` when there
are none. With **Read** on they are what the panel shows. This keeps today's rule for rows and applies it to columns. The
design's rule that a role needs a permission removes the way to save a policy without one; such an entry, stored earlier,
is still listed, and can be given a permission or removed.

**The grid states kept policies.** The mockup shows a dash for a role that does not read. An entry that still holds a policy
shows the dash with a "kept" note, because the policy still narrows the role elsewhere and a bare dash would hide it.

**The panel is its own component beside the page card.** `RolePanel` replaces `RoleDrawer` and uses the same `SidePanel` wrapping,
focus handling and footer pattern as `ColumnPanel`. The open role is state of a small hook, `useRolePanel`, called in
`TableDetailView`, because the panel is a sibling of the page card while the grid is inside it; this is how `live.panel`
works for columns. Row selection and focus return follow `TableProperties`. Alternative considered: rendering the panel
inside `AccessTab`. Rejected: it would be a box within the card, unlike the Properties tab.

**Saving is immediate, and the panel closes on success.** The header's Save belongs to column edits. When the response reports
grants that change nothing, the panel stays open on the saved role and shows the messages, with **Apply** disabled until
something changes. This replaces the **Done** button, which the design has no place for.

**Row access gets its own chip editor made of the shared parts.** `RowAccessEditor` holds the existing `FilterGroupNode` tree,
renders its direct predicates as `Chip` + `ChipPopup` + `ChipPopupPanel`, and offers AND, OR and NOT from
`LOGICAL_OPERATOR_OPTIONS`. Its form (`RowConditionForm`) reuses the operator and value rules of `Chips/utils/filter.ts` and
adds the **Type** choice between a value and a caller value. Alternative considered: adding the type and a tree source to
`FilterForm` and `FilterPanel`. Rejected: both would then carry options that only this caller uses. The popup's action is
labelled **Apply** for a new condition too, as in the Query Builder, although the mockup says **Add**.

**NOT negates the conditions taken together.** `serializeNode` writes a NOT group of several conditions as
`not (a and b)`. The editor says so beside the choice, because "not a and not b" is the other natural reading and it
grants different rows.

**A predicate is shown as chips only if the chips would save it back unchanged.** `isRowFilterChippable` parses the predicate,
serializes it, and compares the result with the original, after unwrapping a group of one and putting the column first
in an equality. Anything else opens as JSON: a nested group, a function, an operator the chip form has no name for, a
list item containing a comma. A list of rules was considered and rejected, because a case it misses would silently
change who reads what; a false negative here only shows JSON. The Query Builder keeps `isChipRepresentable`.

**The second view is called JSON.** The mockup's tab reads "SQL" while its content is JSON. The service also accepts SQL as
`rows.where`, but returns every policy as a filter tree, so a SQL view could not show what is stored. The grid's
"Custom SQL" becomes **Custom condition**.

**Leaving JSON for the builder asks only when something would be lost.** Convertible JSON converts silently. Otherwise a
confirmation offers to stay or to start an empty builder. `SwitchToBuilderPopup` names queries and SQL in its text, so
the panel uses the kit's `ConfirmationPopup` with its own strings.

**Header filters are client-side.** Role, Columns access and Rows access use the grid's text filter over a `valueGetter`. The one
for columns returns the names the role can read as well as the label, so a search for a column finds every role that
reads it. Permissions get a small True/False filter component in `access/`; `EnumValuesFilter` of the audit grid is not
reused, because it leaves the matching to the server.

The True/False filter is matched through AG Grid's filter handlers (`enableFilterHandlers` and `doesFilterPass` on the
column), on this grid only. `useGridFilter` cannot be used for client-side matching: the kit bundles its own copy of
`ag-grid-react`, so the hook of the application's copy never reaches the grid, and the first filtered row throws. In this
mode a floating filter has no parent filter instance, so `RoleTextFloatingFilter` adapts the shared `FloatingFilter`
instead of changing it.

**The column field composes `ColumnPicker`.** `ColumnPickerSelect` gives neither removable tags nor group checkboxes with
counts. `RoleColumnsField` in `access/` builds the field from the kit's `Dropdown`, `Input` and `MultiSelectTags`, with
`ColumnPicker` as the overlay. Enrichment columns are passed as `<enrichment>.<column>`, with the enrichment as their group.

**The Sensitive switch follows Modify.** `canChangeSensitive` leaves the permissions hook, and `isSensitiveLocked` leaves the
column panel. If the service ends up demanding more for clearing the flag, its refusal is reported as any failed save is.

## Risks / Trade-offs

- [The service PR is not merged and has open review points] → Merge this change after it. Two points could reach the
  console: who may clear the sensitive flag, which would surface as a refusal, and whether flagging a column removes it from
  explicit lists, which changes stored data and not the shape. Task 1.1 re-checks the contract before anything else.
- [The console is released before the service] → Every save of a reading role fails with the service's message, and
  nothing is stored. The order is stated in the release notes.
- [Existing predicates that the visual editor showed as nested groups now open as JSON] → Nothing is lost, the predicate stays
  editable, and the note says why.
- [A user with Read and without Get cannot open the table's page] → This is the service's new rule. The hint under
  **None** says the schema is still available in the query builder.
- [`RoleColumnsField` repeats part of `ColumnPickerSelect`] → Accepted, to leave the shared component alone. If a second caller
  needs removable tags, they move into the shared one.

## Migration Plan

1. The service version with the new contract is deployed; its migration converts the stored entries.
2. This console version is deployed. It stores nothing of its own, so there is nothing to migrate.
3. Rollback: the console is rolled back together with the service. A console on the old contract cannot save access
   against the new service.
