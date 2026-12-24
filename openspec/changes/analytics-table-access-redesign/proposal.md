## Why

The Properties tab of a table has been redesigned; the Access tab still uses the earlier layout: a modal drawer with
numbered steps, an outer search with two filter toggles, and a row menu. At the same time the analytics service is
changing its access contract (epam/ai-dial-analytics#135): reading data no longer shows a table's definition, the
separate sensitive clearance is gone, and every reading role states which columns it reads. The new design is drawn for
that contract, and the console's current save of a reading role is refused by it, so both have to land together.

## What Changes

- **BREAKING** The console speaks only the new access contract. It is released with, or after, the service version that
  carries it; against an older service a role that reads cannot be saved.
- The Access tab shows a **Roles** section: a grid with header filters, the columns Role, Get, Modify, Read, Write,
  Columns access and Rows access, and a trash button on each row. The outer search, the **Can read** and **Rows
  limited** toggles and the row's action menu are removed.
- A role is added and edited in a panel docked beside the grid, as a published column is. It replaces the modal drawer.
- Permissions are split into **Schema permissions** (None, Get, or Modify, which includes Get) and **Data permissions**
  (Read, Write). **Read** no longer implies **Get**.
- **Column access** has three choices: all columns, all non-sensitive columns, or specific columns. It is shown only for a
  role that reads. The sensitive clearance step is removed.
- **Row access** is authored as condition chips joined by AND, OR or NOT, or as JSON. A stored predicate the chips cannot
  hold opens as JSON, and leaving it for the chips asks first.
- A role with no permission cannot be added or saved.
- Changing a column's **Sensitive** flag needs only the permission to modify the table; the clearance lock is removed.
- The console recognizes the service's renamed refusal for a column the caller may not read.

Kept from today: Everyone as a grantee with its warning and confirmation, the conflict handling, the service's warnings,
the locks on system and enrichment tables, the removal confirmation, and immediate saving of a role.

## Non-goals

- Supporting the old and the new access contract side by side, or detecting the service version.
- Anything about the Properties and Audit tabs, the page header, or the tables listing.
- Changing how Export Config and Import Config move access. Their requests do not depend on the entry's shape.
- The Connect panel's statement that read access is not scoped per table. It is out of date already and is a separate fix.
- Condition chips for nested groups in the Query Builder.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/tables`: the Access tab's grid and role panel, the column and row access of a role, the permission model
  without the clearance, and the column editor's Sensitive switch.
- `analytics/pipelines`: the code of the refusal for a column the caller may not read.
- `analytics/config-transfer`: the same code, in the export preview's failures.

## Impact

- **Service**: requires the contract of epam/ai-dial-analytics#135. `GET /v1/tables/{name}/access`,
  `PUT /v1/tables/{name}/access?role=`, `DELETE /v1/tables/{name}/access?role=`, and `permissions` of `GET /v1/tables`.
- **Code**: `components/Analytics/Tables/access/`, `TableDetailView.tsx`, `TableColumnPanel.tsx`, `ColumnPanel.tsx`,
  `models/analytics/table.ts`, `hooks/use-analytics-table-permissions.ts`, `Pipelines/Preview/constants.ts`, locale keys.
- **Shared code**: the chip popup, its form rules and the column picker of the Query Builder are reused unchanged.
- **Other pages**: a user who may read a table but not see its definition gets no metadata from `GET /v1/tables`. The
  Source panel already lists such a table without its description and tag order, and the empty result of a query on it no
  longer mentions a row limit.
- **Dependencies**: none added.
