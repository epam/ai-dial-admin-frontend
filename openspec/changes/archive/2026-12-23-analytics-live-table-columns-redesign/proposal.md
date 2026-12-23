## Why

A published table's Properties tab is the last Tables surface on the old design: columns are edited through a row
menu and two popups, each edit is sent the moment it is submitted, and the description sits apart from the
properties it belongs with. The listing and the draft editor already moved to the new design; the live surface is
the one that no longer matches them. It also gains a rule the draft surface has had since the last change: edits
are held until the author chooses to keep them.

## What Changes

- **Staged column edits** — adding, editing and deleting a column change a working copy shown in the grid. The
  header then offers **Discard** and **Save** in place of its usual actions, and **Save** sends everything as
  **one** schema patch, which the service applies in full or refuses in full. **Discard** returns to the stored
  columns.
- **Column details panel** — activating a row opens a **Column details** panel docked beside the grid, with
  **Delete**, **Cancel** and **Apply**. It replaces the Edit popup. Type, element type, enum values and Nullable
  are shown and cannot be changed; Name, Display name, Description, Tag and Sensitive can.
- **Add column panel** — a single **Add column** button above the grid opens the same panel empty. It adds one
  column at a time, with the enum value list (reorderable, at least one value) and the element-type select inline.
  It replaces the multi-row **Add columns** popup, which leaves the header.
- **Grid** — columns become Name, Display name, Description, Type, Tag, Nullable, Sensitive. Nullable and
  Sensitive read as a check mark and a shield, a trash button ends each row that may be dropped, and the row menu
  and inline rename go. The panel is the only place a column is renamed.
- **Description** — a published table's description moves from above the tab content to the Properties body,
  between the schema summary and the columns. It stays read-only.
- **Add rows removed** — the header **Add rows** button and its hand-check popup are retired. Rows reach a table
  through its row endpoint, which the Connect panel's **Write data** tab documents.
- **BREAKING (UI)** — a column edit is no longer sent when it is applied; it is sent on **Save**. The **Add
  columns** header button and popup, the row menu, the Edit popup, the inline rename and the **Add rows** button
  and popup are removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/tables`:
  - "Table detail column schema management" is removed and restated as separate requirements, because its
    scenarios for the row menu, the popups and the inline rename no longer hold and a modified requirement
    cannot drop a scenario: the live detail page and its columns grid; staged column edits; the column
    details panel; the add-column panel; and saving the staged changes as one patch. The rules that survive —
    the schema summary, the pinned grain-key row, what can never be dropped or renamed, the Nullable and
    Sensitive rules, the patch shape — are carried over unchanged.
  - "Table detail row writes" is removed outright: its popup, template and escalation to Connect go with the button.
  - Three requirements that name the Edit modal or the row menu are removed and restated: the enum domain
    ("An enum column's declared domain is immutable once the column exists"), the enrichment grain-key lock,
    and "Table detail gates its actions by per-table permissions" (it fixes the header order and the Add
    columns button).
  - Modified in place, for wording that cited the removed surfaces: "System-owned tables are read-only", "A
    column may be declared with a map type", "A draft's column rows carry one Value column", "A draft marks
    what cannot be edited after publishing", "Table detail view is organized into Properties, Access and Audit
    tabs", "An ACTIVE table's definition can be read as a JSON document", "A table draft's header offers Delete and
    Publish, and Save as draft and Discard once edited" (an `ACTIVE` table now has a changed header of its own) and
    "Table detail Connect panel" (one scenario named the removed buttons).

## Non-goals

- No change to the Tables API, the patch payload, or the permission model. The service has no operation that
  reorders columns of a published table, so published rows carry no drag handle; new columns land at the end.
- No change to the draft editor, the listing, Connect, the Access and Audit tabs, or the Publish confirmation.
- No change to the service's row endpoint, to the data API client's row-insert method, or to the Connect panel's
  **Write data** tab.
- No editing of a published table's description or tag order; the description requirement stays as it is.
- No per-row marker for pending edits, and no leave-the-page guard for them; Discard and Save are the only
  controls.

## Impact

- `apps/ai-dial-admin/src/components/Analytics/Tables/`: `TableProperties.tsx` (grid, description, panels),
  `TableDetailView.tsx` (header, Save and Discard, popups removed), `EnumValuesPanel.tsx` (its list extracted so
  the add panel reuses it), `utils.ts` (working-copy diff to a patch), a new working-copy hook and a new column
  panel. Deleted with their specs: `EditColumnPopup.tsx`, `ColumnRowsEditor.tsx`, `EnumValuesField.tsx`, which
  nothing else uses once the popups go.
- Removed with the Add rows popup: its `addRows` server action in `app/[lang]/tables/actions.ts`, the
  `buildRowsTemplate` and `parseRowsJson` helpers in `utils.ts`, and their i18n keys; the data API client's
  `addRows` method stays.
- Reused unchanged: `Common/SidePanel`, `ReorderableItem`, `ChangedEntityButtons`, `getColumnRowErrors`,
  `buildColumnEditPatch`, `isRenameRestricted`, `isDropRestrictedColumn`, the `updateTableSchema` server action.
- `constants/i18n.ts`, `locales/en.ts`: panel titles and fields, the add confirmation, the Nullable note.
- Specs and tests: `openspec/specs/analytics/tables/spec.md`; `TableDetailView`, `TableProperties`,
  `EnumValuesPanel`, `utils` specs; new specs for the working-copy hook and the panel.
