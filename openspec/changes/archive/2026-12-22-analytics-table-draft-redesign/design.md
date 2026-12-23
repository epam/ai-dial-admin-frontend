## Context

The draft surface is `DraftSchemaEditor` inside `TableProperties`, driven by `useDraftSchemaForm` and framed by the
header in `TableDetailView`. Its column rows come from `ColumnRowsEditor`, which the "Add columns" popup of a live
table uses too. The header's changed-entity buttons (`ChangedEntityButtons`) already take a save label, Discard
already goes through the shared discard confirmation, and Delete already uses `ConfirmationPopup`. The service now
stores a draft schema (`PUT /v1/tables/{name}/schema`, a body like the publish call's that may be incomplete but not
invalid) and publishes it with `POST` on the same path; a `GET` returns the saved draft, so the form seeds from it as
it already does for a `FAILED` table.

Constraints that shape the approach:

- `ColumnRowsEditor` renders the element-type and enum-values columns only when some row needs them, and its enum
  control is `Multiselect`'s popup list. The popup must keep both.
- `Common/DraggableItem` carries a pointer-only drag handle, and `Common/Drawer` (the kit `SideDrawer`) already hosts
  the Backfill and Ingest failures drawers.
- The kit `Select` draws option `children` as hover flyouts and has no grouped-list mode; the kit `Dropdown` takes a
  custom overlay (`renderOverlay`) for a panel of free-form content.

## Goals / Non-Goals

**Goals:**

- The draft surface, its header and the Publish step match the specs in this change with kit components and theme
  tokens only.
- Nothing the "Add columns" popup, the live column surface or the payloads do changes.

**Non-Goals:**

- Storing a draft; a new route, endpoint or server action.
- Extending a `Common/*` component to fit this page.

## Decisions

**A draft-only row editor next to the shared one.** `ColumnRowsEditor` stays as it is for the popup. The draft
surface gets its own row editor (`DraftColumnRowsEditor`), because the two layouts now differ in every column after
Type, the handle, the markers and the last-row rule, and a mode prop would put both in one component with the
draft's extras dead in the popup. Both call the same validation (`getColumnRowErrors`), `createColumnRow` and
`toTableColumns`, so a rule is still written once. Alternative considered: a `variant` prop on `ColumnRowsEditor`.
Rejected for the reason above.

**The Value cell is a small component, and the type decides its body.** One `ColumnValueCell` takes the row and
returns the element-type `Select`, the enum button, or the disabled "Not applicable" field. The enum button shows the
first value and a "+N" count and carries the count in its accessible name. Retyping reuses the reset the row editor
already performs (`element_type` and `enum_values` cleared when the type leaves them). A row's cell error is the
existing `element_type` / `enum_values` message, shown with the cell, and the row keeps the top alignment it already
takes when any field has an error.

The enum button is the kit `InputPopup` used only for its field look: it is never open and has no children, and its
open handler starts the values panel. It is not a dormant popup to be wired up.

**One values panel per editor, holding a copy of the list.** The draft row editor keeps the id of the row whose panel
is open and renders a single `Common/Drawer`. The panel copies the row's values on open and writes them back only on
Apply, so Cancel needs no undo. The drawer is not mounted while closed (`Common/Drawer` already works that way), so
each opening starts from the row's current values, and the kit's focus return puts focus back on the cell. Per-value
messages reuse `getAnalyticsEnumValueError`; the list-wide rules stay where they are, on the row. The panel does not
reuse `Multiselect`: its popup list is the very control being replaced. `EnumValuesField` is left for the popup.

**Reordering is local, and carries its own keyboard path.** `DraggableItem` offers no keyboard use, and the
repository's rule is to ask before adding a prop to a cross-entity component, so the draft rows and the panel's
entries use a small `ReorderHandle` in `Analytics/Tables` built on the same `react-dnd` hooks. The handle is a
focusable button; Alt with the up or down arrow moves the row one place, and the move is announced through the page's
status region. Dragging and the keys call the same move function, so the submitted order is the displayed order with no
second source of truth. If the maintainers would rather have this on `DraggableItem` for every consumer, lifting it
later is a mechanical change.

The handle's focus-return effect deliberately has no dependency array. A move re-renders the list and the row can
remount in its new place, so the effect has to look at a pending-focus flag on every render; listing dependencies would
skip the render that follows the move and the keyboard user would lose their place.

**Two header arrangements, two actions.** While the draft is unchanged the header renders Delete table, a primary
Publish button and the toggle. Once it is edited the header renders `ChangedEntityButtons` with its save label set to
"Save as draft"; Publish is not offered over unsaved edits, so what is published is what is stored. Publish opens a
`ConfirmationPopup`, held as one open flag in `TableDetailView`; its confirm handler sends the requests the surface
already sends, and the parse-marker gate on the JSON editor still runs first. Save as draft has no confirmation. In the
editor both stay enabled. `canMaterialize` is renamed `canPublish`, and a second flag, `canSaveDraft`, says whether
the form declares anything the service would refuse (a named row with an error, an Array row with no element type, an
Enum row with an invalid list, a partition with no granularity, a half scan pair) — the rules `getColumnRowErrors` and
the existing pair and granularity checks already compute, minus the completeness rules.

**A draft save is one more `AnalyticsDataApi` method and server action.** `saveTableSchemaDraft` calls
`PUT /v1/tables/{name}/schema` with the same wire body as `defineTableSchema` (`toWire(dto)`); the form's DTO builder
already omits unset members, which matters because the service clears what a save omits. Rows with no name are left out
of the body rather than reported, as `toTableColumns` already does. After a successful save the view reloads the table
and the form is not re-seeded, so the author's rows keep their ids and order; `baselineDto` moves to the saved state, so
the draft reads as unchanged. The JSON editor's save reuses `splitDraftDocument`: `updateTable` first, then the draft
save, the second only if the first succeeded. The method calls the SDK's `replaceTableSchemaDraft`, which the pinned SDK
gains in 0.4.0-dev.23+ (the stable 0.3.x line does not have it yet), so this change bumps the pin to 0.4.0-dev.24.

**The banner is the kit `Notification`.** It renders above the Columns section while the column surface is shown and
`canPublish` is false. The kit already makes a notification a live region whose politeness follows its variant, so an
info variant announces politely and needs no extra region. It is shown on an untouched draft too: a disabled Publish
that appears with no stated cause is the gap the old header avoided by not offering Save at all.

**Markers are a focusable control with the explanation as its name.** A small `ReadOnlyAfterPublishMarker` renders the
warning icon (hidden from assistive technology) inside a button named by the tooltip text, wrapped in the kit
`Tooltip`. It goes into the label of the Type, Value and Nullable headers through `labelProps`, so the first-row label
rule is unchanged. The Keys note's own warning icon is decorative.

**One shared column picker for Tables and the query builder.** The kit `Select` draws option `children` as hover
flyouts and cannot host a tag-grouped list, so the key pickers are a field that opens a panel through the kit
`Dropdown` (`renderOverlay`, dialog role) — the shape of a popover of free-form content the kit documents. The panel
is `ColumnPicker` in `Analytics/Common/ColumnPicker/`, built from what `ColumnsForm` already does: the tag grouping
helper moves there from the source panel, a `ColumnTagGroup` draws the caret, badge and a trailing slot, and a
`ColumnFieldLabel` draws the name, type and sensitive marker. `ColumnPicker` takes the fields, the chosen names and
`onChange`, plus `isMultiple` (a checkbox per row, the chosen names kept in the order they were chosen), `hasBulkSelect`
(the All entry and the group checkboxes with their counts) and `isSearchable`. `ColumnsForm` becomes `isMultiple` with
`hasBulkSelect`, the Ordering key `isMultiple` alone, the Grain key single and `isSearchable`; a single pick uses the
kit `MenuItem` row with a trailing check. The source panel keeps its context-owned collapsed state and its non-selectable
rows, and takes only the shared group header and field label. The query builder changes in one visible way: its field
rows show the column type. Alternative considered: grouping through `SelectOption.children`. Rejected, since it cannot
draw a group heading and opens each tag as a hover flyout. A second alternative, a third copy of the grouping markup
for Tables alone, was rejected because the query builder already carries two. The Ordering key's order is the order of
choosing, so a multi pick appends and a clear removes, as `toggledColumns` already does; the picker does not re-sort
by schema order, which `ColumnsPanel` still does itself when it applies.

**The last row's remove control is disabled through the shared `RemoveButton`'s existing props.** If it has no way to
disable, that is a question for the maintainers before it gets a prop (`use-dont-edit-shared-components`).

## Risks / Trade-offs

- [A draft saved against a source that is later changed can go stale] → The service judges a draft against its source
  as it is now, on every save and publish, and answers 422 naming the column; the surface shows that message as-is.
- [The banner says fields are "empty" while Publish can also be disabled by an invalid value] → The fields that are
  invalid carry their own messages; the banner only has to explain why the button is disabled, and one sentence that
  is true in the common case beats a banner whose text changes with each rule.
- [The key selects show the column's name, while a display name is available for the same column] → The key is stored
  by name and named by name everywhere else on the page, including the other three key selects, so one label avoids
  a column appearing under two names. Revisit if a design review wants display names in the grouped lists.
- [The query builder's Show columns popup and source panel are rebuilt on shared pieces] → Their specs
  (`ColumnsPanel`, `SourcePanel`, the grouping helper) are the safety net and change only where a row now shows its type.
- [Keyboard reordering goes beyond the pointer-only handle used elsewhere in the app] → Accepted: a drag-only control
  fails keyboard operation, and the handle stays local to this feature until a second consumer wants it.
- [`react-dnd` needs its provider above the rows] → Confirm where the provider is mounted for the detail page; the
  Multiselect popup's dragging works today, so it exists somewhere, but not necessarily above this page.
- [The "Add columns" popup now looks different from the draft surface] → Accepted and stated as a non-goal: the
  popup acts on a live table, where the read-only-after-publishing markers would be wrong.

## Open Questions

- The pin moves to a development prerelease because the stable SDK line has no draft-save method. Once a stable release
  carries it, move the pin there.
