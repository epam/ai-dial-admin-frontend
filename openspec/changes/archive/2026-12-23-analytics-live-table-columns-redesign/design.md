## Context

The live surface is `TableProperties` (summary, columns grid) inside `TableDetailView`, which also owns the header,
the Add columns popup (`ColumnRowsEditor`), the Edit popup (`EditColumnPopup`), and `applyPatch`, which sends each
edit to `updateTableSchema` as soon as it is submitted. The grid is `GridView` with an `ACTION_COLUMN` row menu and an
inline-editable name. The draft surface next to it already holds edits in a form (`useDraftSchemaForm`), shows
`ChangedEntityButtons` once they differ, and has a reorderable enum value list (`EnumValuesPanel`, built on
`ReorderableItem`). `AccessTab` already opens a panel from a grid row with `onRowClicked` plus Enter on
`onCellKeyDown`. `Common/SidePanel` is an inline, non-modal panel block; `Common/Drawer` is the modal one.

The service applies one `PATCH /v1/tables/{name}/schema` as a single multi-command statement: in full or not at all,
with the catalog-only metadata updates alongside. It has no operation that reorders a published table's columns and
refuses a change to a stored column's type, element type, enum values or nullable flag.

## Goals / Non-Goals

**Goals:**

- The live column surface edits a working copy and saves it as one patch, through the same server action.
- One details panel and one add-column panel, sharing a form, docked beside the grid.
- Every rule the removed popups and row menu enforced still holds, from the same helpers.

**Non-Goals:**

- A new endpoint, a new patch operation, or a different payload.
- Extending a `Common/*` component. `SidePanel` is wrapped, not given props.
- Showing which rows carry pending edits, or guarding the page against being left with them.

## Decisions

**A working copy of the columns, diffed against the stored table.** A hook, `useLiveColumnsForm(table)`, holds the
working copy as a list of entries: each stored column keeps its stored `source_name` as the entry's identity and its
edited values beside it; an added column has a client id and no stored counterpart; a deleted stored column is
flagged rather than removed from the list, so the diff can name it and its name stays reserved. The patch is not
accumulated as edits are made; it is **derived** from the list on demand (`buildLivePatch`), so every combination —
add then edit, rename then delete, restore a value — resolves the same way and "changed" is simply "the patch is not
empty". Alternative considered: recording operations as they happen and replaying them on Save. Rejected: each new
interaction would need its own cancelling rules (an add followed by a delete, a rename followed by a rename), which a
diff gets for free. The diff reuses `buildColumnEditPatch` for the per-column `update` entry, so the
omitted-unchanged, blank-clears and post-rename-name rules stay written once.

**Names are checked against the working copy and the reserved names.** The unique-name rule uses the exposed and
physical names of every entry, deleted ones included, through `getColumnRowErrors`. A name freed by a delete in the
same patch would be an add and a drop of the same name in one ALTER, which the service's single-statement validation
may refuse; keeping the name reserved until Save or Discard removes the case rather than depending on the service's
ordering.

**One panel state, two modes.** `TableProperties` holds `panel: { mode: 'add' } | { mode: 'details'; id: string } | null`
and renders one `ColumnPanel` in a `SidePanel` beside the grid, so opening one closes the other and the grid is
never covered. The panel holds its own copy of the entry while open and writes it back only on Apply or Add, which
makes Cancel free and is why activating another row simply re-keys the panel. A single `ColumnPanelForm` serves both
modes: in add mode every field is editable and Add validates through `getColumnRowErrors`; in details mode Type,
Element type, Values and Nullable render disabled or read-only and Name carries the existing rename locks. The enum
value list is extracted from `EnumValuesPanel` into `EnumValuesList` and used by both that drawer and the add panel,
so the value rules, the keyboard reordering and the live-region announcement exist once. Alternative: a modal
`Drawer` like the draft's values panel. Rejected: the grid has to stay visible and selectable beside the panel, and a
modal would hide the row the panel describes.

**Row activation is a click plus Enter on the focused row.** The kit grid focuses whole rows, not cells, so AG Grid's
cell key events never fire. `onCellClicked` opens the panel (skipping the delete column), and a keydown listener on the
grid container opens it when Enter lands on a `row` element itself, reading the row's data through the grid API. The
open row is selected through the grid's own single-row selection, which gives it the selected style and `aria-selected`;
closing the panel clears it and puts focus back on that row. Rows are found by scanning for the column's physical name,
because the kit grid ignores `getRowId` outside live-data mode.

**Cell renderers, not new components.** Nullable and Sensitive are one small local mark cell in `Analytics/Tables` (a check and a shield, `role="img"`
with an accessible name, as `PrivilegeMarkCell` does in the Access tab); the shared `SensitiveIndicator` dot is left to
its other users. Type keeps `TypeCellRenderer`; the trailing cell is the grid's single-action column
(`ONE_ACTION_COLUMN`) carrying the standard delete operation, hidden through `isDropRestrictedColumn` and the pinned-row
check. It replaces the `ACTION_COLUMN` menu: there is no menu left to host. Cell activation goes through
`onCellClicked`, which skips that column, so the trash button never also opens the panel.

**The changed header reuses `ChangedEntityButtons`.** `TableDetailView` shows it when the live working copy is changed
and the viewer can modify, with the same discard confirmation the draft uses, and hides Delete table, Add rows,
Connect and the JSON toggle meanwhile. `Save` calls `applyPatch(buildLivePatch(...))`, which already notifies, reloads
and reports failure; on success the hook resets to the reloaded table, on failure it keeps the list and the panel.
Because the header controls are mutually exclusive with the changed state, `isJsonViewOnly` and `isChangeBarShown`
generalise to one `isChangeBarShown` for both surfaces.

**The description moves into `TableProperties` for a live table.** `ClampedDescription` is rendered by
`TableDetailView` above every tab today; it is rendered inside `TableProperties` for an `ACTIVE` table (between the
summary and the Columns heading) and stays in the view for a draft. Nothing else about it changes.

**Dead code goes with the surfaces.** `EditColumnPopup`, `ColumnRowsEditor`, `EnumValuesField`, the add-columns popup
state in `TableDetailView` and the inline `onRenameCell` have no other user once the panels land, so they and their
specs are deleted rather than left as an unreferenced second implementation. `getEditOperation` and
`getDeleteOperation` stay: other grids use them.

**Add rows is removed with the popup behind it.** The header button, the JSON-template popup and its state, the
`buildRowsTemplate` and `parseRowsJson` helpers, the `addRows` server action and their i18n keys and specs go; with
the button gone, the `write` permission no longer gates anything in the header. The Connect panel's **Write data** tab
is unchanged and is where row insertion is explained. The data API client keeps `addRows` as part of its mirror of the
service: it is a client method, not a console surface, and removing it would collide with the parked analytics-SDK
migration that rewrites that file.

## Risks / Trade-offs

- [A reader can lose typed panel text by activating another row] → The panel only ever holds one column's pending
  fields, Apply is one click, and an unapplied edit is not a change to the table; the alternative, blocking row
  activation behind a prompt, would be heavier than the loss.
- [Pending edits are invisible in the grid apart from the changed header] → The header's Discard and Save are the
  signal, and the grid shows the working copy exactly. A per-row marker is a non-goal; it can follow if reviews ask.
- [Leaving the page drops the working copy with no prompt] → The same holds for the draft surface today. A leave
  guard would be a cross-surface change and is out of scope.
- [Reserving a deleted column's name blocks a legitimate "recreate with another type" in one go] → The author saves
  the drop first, then adds the column; the service would otherwise have to accept a drop and an add of one name in a
  single statement, which the console should not rely on.
- [The change removes the batch add of several columns in one popup] → Several adds now accumulate in the working
  copy and are still saved as one patch, so the request is the same; only the entry flow is one column at a time.
- [A large rewrite of one requirement in the spec] → The removed requirement's surviving rules (summary, pinned
  row, drop and rename locks, patch semantics) are restated verbatim where they still hold, so the archive diff shows
  the surfaces that changed rather than the rules.
