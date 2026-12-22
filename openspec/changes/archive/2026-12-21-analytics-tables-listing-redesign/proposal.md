## Why

The Tables listing and its Create flow have a new design: a filterable grid in a new column order, colored
type tags, a leaner row menu, one Create button, and a Create popup that picks the table type itself. The
page still has the earlier layout, so it no longer matches the design the rest of the Analytics pages are
being moved to.

## What Changes

- **Grid columns** — the order becomes Name, Description, Type, Source, Columns, Status, System, actions.
  The Source column header reads "Source" (it names the table an enrichment enriches; blank for a source
  table). The Columns count is right-aligned.
- **Column filters** — every data column gets a floating filter: a search input for Name, Description, Type
  and Source, and a filter control for Columns, Status and System.
- **Type tags** — the Type tag is colored by table type (Source and Enrichment each get their own tone)
  instead of one neutral tag.
- **Status label** — the lifecycle badge shows an `ACTIVE` table as "Published" instead of "Active".
  `PENDING` stays "Draft" and `FAILED` stays "Failed". Only the label changes; the stored status value, the
  badge colors and the API contract do not. The badge is one component, so the detail header shows the same
  label.
- **Row menu** — "Open in new tab" and "Delete" replace "Edit" and "Delete". A system-owned table keeps only
  "Open in new tab", since Delete is already hidden for it.
- **BREAKING (UI)** — the row **Edit** action and its metadata popup are removed. Nothing else in the UI
  edits an `ACTIVE` table's description or tag order, so those two fields can no longer be changed from the
  console once a table is materialized. A draft's description and tag order stay editable through the detail
  view's draft JSON document.
- **Create button** — the type dropdown is replaced by one **Create** button.
- **Create popup** — one popup titled "Create table": name, a multi-line description, a Source / Enrichment
  type choice, then the fields for that type. An enrichment shows a required source-table select with no
  table preselected; a source shows the write-mode choice, whose "fixed after creation" explanation moves
  into an info tooltip beside the label. The submit button reads "Create" for both types.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/tables`:
  - "Tables catalog page" is restated as "Tables catalog grid, filters and row actions" (columns, filters,
    row menu, one Create action), "Table lifecycle status badge" as "Table status badge" (Published label)
    and "Table metadata editing" as a requirement that an active table's metadata has no editing surface.
    Each old one is removed and its replacement added, because a scenario in each (the edit-and-delete
    menu, the "Active" label, editing from the catalog) no longer holds and a modified requirement cannot
    drop a scenario.
  - "Create table (source or enrichment)" (one popup, type chosen inside it, no preselected source table),
    "Tables catalog gates catalog-level actions to full admins" (one Create button) and "Table detail column
    schema management" (one sentence about where metadata editing lives) are modified.

## Non-goals

- No new place to edit an `ACTIVE` table's description or tag order. Removing Edit follows the design; a
  replacement surface, if wanted, is a separate change.
- No change to the table detail page, the Access and Audit tabs, the Backfill and Ingest failures drawers,
  or the permission model behind the Create and Delete gates.
- No change to the Tables API, the create payload, or the status values sent and received.
- No change to the shared grid, floating-filter or badge components; the page adopts what they already
  offer.
- No change to the other Analytics listings.

## Impact

- `apps/ai-dial-admin/src/components/Analytics/Tables/`: `TablesView.tsx`, `CreateTablePopup.tsx`,
  `TableStatusBadge.tsx`, `utils.ts`; `EditTableMetadataPopup.tsx` and its spec are deleted, along with
  whatever only it used (tag-order helpers, i18n keys).
- `apps/ai-dial-admin/src/constants/analytics/tables.ts`, `models/analytics/tables-ui.ts`,
  `constants/i18n.ts`, `locales/en.ts`: the form model, the title and button keys, the Published label.
- `Common/ActionsDropdown` and `models/action-menu-operations.ts` gain an optional `isDanger` that only the Tables
  Delete entry sets; every other row menu is unchanged.
- `IdentityTag` (`Analytics/Common`) is shared with other Analytics screens; type-colored tags are added
  at the Tables call site without changing the neutral default the other screens use.
- The "Published" label also appears wherever `TableStatusBadge` is used (the table detail header).
- Specs and tests: `openspec/specs/analytics/tables/spec.md`; `TablesView`, `CreateTablePopup`,
  `TableStatusBadge` and `utils` specs.
