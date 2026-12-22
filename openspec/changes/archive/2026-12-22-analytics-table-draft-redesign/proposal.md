## Why

A table that is not yet published is authored on the detail page's schema-definition surface. It has a new
design: a single Value column on the column rows, enum values in a side panel, reorderable rows, key selects that
group their columns by tag, a note on every field that can no longer be changed once the table is live, and a
header whose action is named for what it does. Today the header's **Save** materializes the table, so the label
promises a draft the service never stores.

## What Changes

- **Header** — an untouched draft offers **Delete table**, **Publish** and the JSON-editor toggle. An edited
  draft offers **Discard** and **Save as draft**. The old **Save**, which made the table live, is gone.
- **Save as draft** — stores the draft on the service (`PUT /v1/tables/{name}/schema`) without publishing it. A draft
  may be incomplete but must be valid, so the button is disabled only while the draft declares something the service
  would refuse. A saved draft is there on the next visit.
- **Publish** — publishes the stored draft. It opens a confirmation that names the table, is disabled while the
  draft is incomplete, and an info banner above the columns says why.
- **BREAKING (UI)** — an untouched `FAILED` draft can be published again as it stands. The rule that it cannot be
  re-submitted until something is edited goes away, because Publish is offered whenever the draft is as stored.
- **Value column** — the element-type and enum-values columns become one always-present **Value** column. Its cell
  reads "Not applicable" for a type that takes none, is the element-type select for an Array, and for an enum is a
  button that opens the values panel and summarises the chosen values.
- **Enum values panel** — the shared list popup becomes a side drawer with Cancel and Apply, the same value rules,
  and the same declared-order note.
- **Reordering** — each column row has a drag handle; the order shown is the order submitted.
- **Last row** — the only remaining column row cannot be removed.
- **Read-only-after-publishing markers** — the Type, Value and Nullable headers carry a warning marker with a
  keyboard-reachable explanation, and the Keys note says the selected values cannot be edited after publishing.
- **Key pickers** — the Ordering key and Grain key open a panel of the eligible columns grouped under their tag,
  each column with its type and, when sensitive, its marker. The Ordering key has a checkbox per column; the
  Grain key chooses on activation and has a search field. The panel is one shared column picker, which the
  query builder's Show columns popup now uses too, so a field row there also shows its type.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/tables`:
  - Seven requirements are removed and restated under a new name, because a scenario in each (the Save gate, the
    old column layout, the untouched-`FAILED` rule, the Save header) no longer holds and a modified requirement
    cannot drop a scenario: "Define and materialize a table schema" becomes "Publish a table schema from the
    column-by-column surface"; the enum requirement becomes "An enum column declares a closed, ordered value
    list"; "Table detail gates edits by per-table permissions" becomes "…gates its actions…"; "JSON editor for a
    table draft" becomes "A table draft can be authored as a JSON document"; "Saving a table draft as metadata
    then schema" becomes "Publishing a table draft as metadata then schema"; the Discard-and-Save header
    requirement becomes "A table draft's header offers Delete, Publish and, once edited, Discard"; and
    "An ACTIVE table's definition is readable as JSON" becomes "…can be read as a JSON document".
  - Modified in place: the Keys note ("Table schema keys are explained where they are chosen and where they are
    read"), and the wording that names the draft's Save action in the tab-strip requirement. Three requirements
    that cite a restated one change only the quoted name.
  - Added: saving a draft without publishing it, the Publish confirmation, the incomplete-draft banner, the Value column, the values panel, row
    reordering with the last-row rule, the read-only-after-publishing markers, and the grouped key pickers.
- `analytics/query-builder`: "The Show columns chip picks the columns of a row query" now says each field row shows
  its type; nothing else about the popup changes.

## Non-goals

- No change to the "Add columns" popup of a live table. It keeps its current row layout and its value-list
  popup, since the read-only-after-publishing markers do not apply to a table that is already live.
- No change to the Tables API, the create or schema payloads, the permission model, the listing, or the Create popup.
- No change to the query builder beyond the type shown on a Show columns row: the group and All checkboxes, the
  counts, Apply and the serialized query are as they are.
- No change to the live table's column surface, its Access and Audit tabs, or the Connect panel.

## Impact

- `apps/ai-dial-admin/src/components/Analytics/Tables/`: `TableDetailView.tsx` (header, banner, confirmation),
  `DraftSchemaEditor.tsx`, `use-draft-schema-form.ts`, `utils.ts`, `EnumValuesField.tsx`; a draft-only column row
  editor and values panel are added next to `ColumnRowsEditor.tsx`, which the "Add columns" popup keeps using.
- `Analytics/Common/ColumnPicker/` is new: the tag-grouping helper moved out of `QueryBuilder/SourcePanel/`, a
  collapsible tag group, a field label (name, type, sensitive marker) and the picker itself. `ColumnsForm`
  (Show columns popup) is rebuilt on it, and the source panel's `TagGroup` and `ColumnRow` on its group and label.
- `ChangedEntityButtons` already takes a save label; the draft header passes "Save as draft". The new draft-save
  call is a server action and an `AnalyticsDataApi` method over `PUT /v1/tables/{name}/schema`, which the service
  shipped in ai-dial-analytics PR 146; the analytics SDK exposes it from 0.4.0-dev.23, so the pin is bumped to 0.4.0-dev.24. `Common/Drawer` hosts the
  values panel and `Common/DraggableItem` / `DraggableList` already carry the row drag.
- `constants/i18n.ts`, `locales/en.ts`: Publish, the confirmation, the banner, the markers, the Keys note, the
  Value column and its cell texts.
- The draft header's action set changes for every `PENDING` and `FAILED` table; Publish and Discard stay gated
  on the permission to modify, as Save and Discard are today.
- Specs and tests: `openspec/specs/analytics/tables/spec.md`; `TableDetailView`, `DraftSchemaEditor`,
  `ColumnRowsEditor`, `EnumValuesField` and `utils` specs.
