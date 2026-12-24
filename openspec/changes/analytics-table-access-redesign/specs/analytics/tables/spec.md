## RENAMED Requirements

- FROM: `### Requirement: Role catalog for the drawer`
- TO: `### Requirement: Role catalog for the role panel`

## ADDED Requirements

### Requirement: Roles grid is filtered from its header

The roles grid SHALL carry its filters in the column headers and SHALL offer no other search or filter control. They SHALL be applied on the client to the loaded rows, SHALL combine, and SHALL cause no request.

- **Role**: a text filter over the displayed role name.
- **Get**, **Modify**, **Read**, **Write**: a choice of **True** and **False** with **Select all**, over what the cell shows, so a role that holds Get through Modify is **True** under **Get**. With neither value or both values chosen the filter SHALL keep every row.
- **Columns access**: a text filter that keeps a role when the text is found in what the cell says or in the name of a column the role reads through this entry. For **All columns** these are all the columns the tab knows, and for **All non-sensitive columns** those not marked sensitive.
- **Rows access**: a text filter over the role's condition, or over **All rows** when it has none.

When no row matches, the grid SHALL say so.

#### Scenario: A permission filter narrows the rows

- **WHEN** the user chooses **True** in the filter of **Read**
- **THEN** only the roles that hold `read` remain listed, without a new request

#### Scenario: The Get filter follows the cell

- **GIVEN** a role that holds `modify` and not `get`
- **WHEN** the user chooses **True** in the filter of **Get**
- **THEN** the role stays listed

#### Scenario: A column is found through every kind of access

- **GIVEN** the table has the non-sensitive column `deployment`, one role reads all columns, one all non-sensitive columns, one a list with `deployment`, and one a list without it
- **WHEN** the user types `dep` in the filter of **Columns access**
- **THEN** the first three roles remain listed and the fourth does not

#### Scenario: A sensitive column is not found through non-sensitive access

- **GIVEN** the table has the sensitive column `user_hash` and a role reads all non-sensitive columns
- **WHEN** the user types `user_hash` in the filter of **Columns access**
- **THEN** that role is not listed

#### Scenario: No match is stated

- **WHEN** the filters match no role
- **THEN** the grid says that no roles match

### Requirement: Analytics table capabilities of the caller

The system SHALL expose, on `AppContext`, the capability inputs for Analytics tables: `isFullAdmin`
(true when the caller's access resolves to full: authentication is disabled, org units are off, or Core reports
`adminAccess` `FULL`), the existing `isReadOnlyAdmin`, and `isEnableAuth`. The `AnalyticsTable` model SHALL
carry an optional
`permissions` object supplied by the data-access service, with the boolean flags `get`, `read`,
`write`, `modify`, `grant`, `rows_restricted` and `columns_restricted`: the calling identity's
effective per-table privileges, whether it may manage the table's access, and whether a row policy or a column
policy confines it. A hook `useAnalyticsTablePermissions(table?)` (`src/hooks/`) SHALL
derive:

- `canCreate` SHALL equal `isFullAdmin`.
- `canDelete` SHALL equal `isFullAdmin && !table.system`.
- `canManageRoles` SHALL equal `table.permissions.grant` when present, otherwise `!isEnableAuth`. The service reports `grant` for a system table and for an enrichment as for any table, because both accept access entries.
- `canWrite` SHALL equal `table.permissions.write` when present, otherwise `!isEnableAuth`.
- `canModify` SHALL equal `table.permissions.modify` when present, otherwise `!isEnableAuth`.
- `isRowsRestricted` SHALL equal `table.permissions.rows_restricted` when present, otherwise `false`.
- `isColumnsRestricted` SHALL equal `table.permissions.columns_restricted` when present, otherwise `false`.

#### Scenario: Full admin can act on a non-system table

- **WHEN** authentication is enabled, Core reports `adminAccess` `FULL`, and a non-system table reports
  `permissions {write:true, modify:true, grant:true}`
- **THEN** `canCreate`, `canDelete`, `canManageRoles`, `canWrite`, and `canModify` are all `true`

#### Scenario: Per-table write without modify

- **WHEN** a table reports `permissions {write:true, modify:false, grant:false}` and the caller is not a full admin
- **THEN** `canWrite` is `true`, `canModify` is `false`, and `canCreate`/`canDelete`/`canManageRoles`
  are `false`

#### Scenario: Managing access follows the service, not the admin role

- **WHEN** the caller is a full admin and a table reports `permissions {grant:false}`
- **THEN** `canManageRoles` is `false`
- **AND WHEN** the caller is not a full admin and a table reports `permissions {grant:true}`
- **THEN** `canManageRoles` is `true`

#### Scenario: System table exposes no edits, even for a full admin

- **WHEN** a system table reports `permissions {write:false, modify:false, grant:true}` (as the backend does for
  a caller who may manage access) and the caller is a full admin
- **THEN** `canWrite`, `canModify`, and `canDelete` are `false`, and `canManageRoles` stays `true` so the read-side access remains manageable

#### Scenario: Missing permissions default safely

- **WHEN** a table omits `permissions` and authentication is enabled
- **THEN** `canWrite`, `canModify` and `canManageRoles` are `false` and `isRowsRestricted` and `isColumnsRestricted` are `false`; **AND WHEN** authentication is disabled the first three are `true` and the two restriction flags stay `false`

### Requirement: Role panel reports grants that change nothing

When the response to `PUT /access` carries `ineffective_grants`, the role panel SHALL stay open after the save, showing the saved role in its details form, and SHALL render one warning per reported item under the permissions, using the item's `message` verbatim. Its **Apply** action SHALL be disabled until something is changed again. Such a warning is for an entry that was stored: it is not an error and SHALL NOT be shown as a notification. The panel SHALL render an item whatever its `reason`, so a reason the service adds later needs no change here.

The row and column access of a role whose grant changed nothing are stored with the entry and SHALL be shown, because a limit applies to its role whatever path the role reads the table by.

An error response to `PUT /access` — a `403`, a `404`, a `409 table_is_system`, a `409 enrichment_follows_source` or a `422` — SHALL be an error notification carrying the service's message and request id, and SHALL NOT be shown as a warning in the panel. The two `409` answers of "A role changed by someone else is not overwritten" are handled as stated there.

#### Scenario: A grant the service reports as redundant shows a warning

- **GIVEN** the service answers with `ineffective_grants` of reason `already_global` for the `read` key
- **THEN** the panel stays open with a warning carrying the item's `message` under the permissions
- **AND** **Apply** is disabled and no error notification is shown

#### Scenario: A newly added role stays open as details

- **GIVEN** the save of a new role answers with an item in `ineffective_grants`
- **THEN** the panel shows **Role details** of that role with the warning, and the roles grid lists the role

#### Scenario: Several messages are shown together

- **GIVEN** the save of `*` answers with `ineffective_grants` of reasons `lifts_row_policies` and `everyone_reads_all_rows` for the `read` key
- **THEN** the panel shows a warning with each item's `message`

#### Scenario: A refusal is a notification

- **WHEN** `PUT /access` answers `422`
- **THEN** an error notification shows the service's message and request id
- **AND** the panel stays open, nothing is saved, and no warning is shown for it

### Requirement: A role is opened from the roles grid

Activating a row of the roles grid, by click or by Enter on a focused cell, SHALL open the role panel on that role, filled with its permissions, column access and row access, so changing a role never requires removing it and adding it again. The row whose panel is open SHALL be marked as selected, visibly and programmatically. Activating another row SHALL replace the panel's content and discard what was not applied, as **Cancel** does. Rows SHALL NOT open the panel, and their trash buttons SHALL be disabled, while the table's access has not finished loading.

#### Scenario: Activating a row opens the panel filled for the role

- **WHEN** the user activates a role's row
- **THEN** the role panel opens beside the grid with that role's permissions, column access and row access
- **AND** the row is marked as selected

#### Scenario: The panel is reachable by keyboard

- **WHEN** the user focuses a row and presses Enter
- **THEN** the panel opens and focus moves into it
- **AND** closing it returns focus to that row

#### Scenario: Activating another row replaces the panel

- **GIVEN** the panel is open on `team-x` with unapplied changes
- **WHEN** the user activates the row of `ingest-bot`
- **THEN** the panel shows the stored entry of `ingest-bot` and no request is sent

### Requirement: Column access of a role

While **Read** is selected, the role panel SHALL show **Column access**, a single choice of **All columns**, **All non-sensitive columns** and **Specific columns**. It SHALL NOT be shown without **Read**, because it limits reading data and nothing else. A role that is given **Read** and has no stored column access SHALL start at **All non-sensitive columns**.

The choice is stored in the entry as `columns`: `{"selector":"all"}`, `{"selector":"non_sensitive"}`, or the non-empty list of chosen names. An entry that holds `read` SHALL always be sent with one of the three. Both selectors are judged by the service against the table's current columns, so **All columns** SHALL carry a notice that new columns, including sensitive ones, will be allowed automatically. An information tooltip on the heading SHALL state that column access applies on every query surface.

**Specific columns** SHALL reveal a multiple-choice field that opens a searchable list grouped by tag, where each group shows how many of its columns are chosen and can be chosen as a whole. The list SHALL offer the table's own stored columns with their types and, on a table that has enrichments, the columns of each enrichment named `<enrichment>.<column>` and grouped under the enrichment. A sensitive column SHALL be marked as such in the list; choosing it by name grants it. The chosen columns SHALL be shown in the field as removable chips.

**Specific columns** with no column chosen SHALL NOT be savable. A name the stored entry holds that the list does not know SHALL stay chosen and SHALL be sent back unless the user removes it. While **Read** is not selected, the stored `columns` SHALL be sent back unchanged, or `null` when the entry has none, because a stored column policy still applies to the role by whatever path it reads the table.

When the columns of an enrichment cannot be read, the panel SHALL say so beside the field, and the list SHALL still offer the table's own columns and the names the entry already holds. A refusal by the service — an unknown column name, `409 column_in_column_policy` — SHALL be an error notification carrying the service's message and request id, with the panel open and the input intact.

#### Scenario: Column access is shown only for Read

- **WHEN** only **Write**, **Get** or **Modify** is selected
- **THEN** **Column access** is not shown
- **AND WHEN** **Read** is selected for a role with no stored column access
- **THEN** **Column access** is shown with **All non-sensitive columns** chosen

#### Scenario: All columns is stored as a selector

- **WHEN** the user selects **Read**, chooses **All columns** and saves
- **THEN** a notice says new columns, including sensitive ones, will be allowed automatically
- **AND** the entry sent carries `columns` as `{"selector":"all"}`

#### Scenario: All non-sensitive columns is stored as a selector

- **WHEN** the user selects **Read**, keeps **All non-sensitive columns** and saves
- **THEN** the entry sent carries `columns` as `{"selector":"non_sensitive"}`, not a list of names

#### Scenario: Specific columns are stored as a list

- **WHEN** the user chooses **Specific columns**, picks `model` and `project_id`, and saves
- **THEN** the entry sent carries `columns` with those two names
- **AND** the roles grid shows the two names as chips

#### Scenario: A sensitive column can be chosen by name

- **GIVEN** the table has a sensitive column `user_hash`
- **WHEN** the user opens the list
- **THEN** `user_hash` is marked as sensitive and can be chosen, with no other permission asked for

#### Scenario: An empty choice cannot be saved

- **WHEN** **Specific columns** is chosen and no column is picked
- **THEN** the panel's **Add** or **Apply** action is disabled

#### Scenario: Enrichment columns are offered under their enrichment

- **GIVEN** a source table with an enrichment `payload` that stores the column `request_body`
- **WHEN** the user opens the list
- **THEN** `payload.request_body` is offered in the group of `payload`, beside the table's own columns

#### Scenario: A stored name the list does not know is kept

- **GIVEN** a role whose entry lists a column name the list does not offer
- **WHEN** the user changes only **Write** and saves
- **THEN** the entry sent still lists that name

#### Scenario: Column access is kept while it is hidden

- **GIVEN** a role whose entry lists columns and holds `read` only
- **WHEN** the user deselects **Read**, selects **Write**, and saves
- **THEN** the entry sent carries the same `columns`

#### Scenario: A refused column is reported with the service's message

- **WHEN** the request answers `422` naming a column
- **THEN** an error notification shows the service's message and request id, and the panel stays open with the choice intact

### Requirement: Role panel edits one role's entry

The Access tab SHALL add and edit a role in a **role panel** docked beside the roles grid, as its own card laid out like the column details panel. The grid SHALL stay visible, usable and narrow to make room. The panel SHALL be titled **Add role** for a new role and **Role details** for a role that has an entry, SHALL name the role it is open on, and SHALL close with its close control and with **Cancel**, discarding what was not applied. Opening it SHALL move focus into it. Leaving the Access tab or turning the JSON editor on SHALL close it.

The panel SHALL hold, in order:

1. **Role**, for a new role: a single-choice picker over the role catalog described in "Role catalog for the role panel", offering only roles that have no entry on the table, preceded by the **Everyone** grantee while it has no entry (see "Everyone grantee on the Access tab"). Nothing below it SHALL be shown until a role is chosen.
2. **Schema permissions**: a single choice of **None**, with the hint that the table schema is still available via the query builder; **Get**, retrieving the table's schema and metadata; and **Modify**, which includes Get, editing or deleting the table's schema. **None** SHALL be chosen for a new role.
3. **Data permissions**: the checkboxes **Read**, viewing existing data, and **Write**, adding new data.
4. **Column access**, while **Read** is selected (see "Column access of a role").
5. **Row access**, while **Read** is selected: **All rows** or **Specific rows** (see "Row access of a role").

The choice of Schema permissions SHALL be stored as `get` for **Get**, `modify` for **Modify**, and neither for **None**. Selecting **Read** SHALL NOT select or store **Get**. An entry that holds both `get` and `modify` SHALL be shown as **Modify**.

On a `system` table, **Modify** and **Write** SHALL be disabled and unselected, with the reason that the service feeds system tables so they cannot be written to or changed, and that read access and limits work as on any table. An enrichment table narrows the panel as "An enrichment table's read access is set on its source" states.

The footer SHALL offer **Cancel** and **Add** for a new role, and **Delete**, **Cancel** and **Apply** for a role that has an entry. **Add** and **Apply** SHALL be disabled until a role is chosen, at least one permission is selected, every shown choice is complete, and, for **Apply**, something differs from the stored entry; and while a request is in flight. A role with no permission therefore cannot be added or saved.

**Add** and **Apply** SHALL store the role at once, without the page's Save, by one request, `PUT /v1/tables/{name}/access` with the role as the URL-encoded `role` query value, whose body is the role's whole entry: the `generation` (see "A role changed by someone else is not overwritten"), the selected `privileges`, `rows` and `columns`. The permissions, the column access and the row access of a role are therefore stored together or not at all. No other role's entry SHALL be read for, or sent with, the save.

A successful save SHALL show a success notification, update the roles grid, and close the panel, unless the response reports grants that change nothing (see "Role panel reports grants that change nothing"). A save that fails SHALL show an error notification carrying the service's message and request id, SHALL leave the panel open with the user's input intact, and SHALL change nothing in the roles grid.

Turning **Read** off SHALL leave the role's stored `rows` and `columns` untouched — the entry is sent with the stored values — because those limits still narrow the role if it reads the table by another path, and removing them would widen the role's access.

#### Scenario: Adding a role that reads does not grant Get

- **WHEN** the user chooses **Add role**, picks `team-z`, selects **Read**, and chooses **Add**
- **THEN** one `PUT /access?role=team-z` is sent whose `privileges` hold `read` and not `get`
- **AND** the roles grid shows `team-z` with a check mark under **Read** and a cross under **Get**

#### Scenario: Modify is stored without Get

- **WHEN** the user chooses **Modify** for a role and saves
- **THEN** the entry sent holds `modify`, and not `get`

#### Scenario: Only the edited role is sent

- **GIVEN** the table has entries for `team-x` and `pii-analysts`
- **WHEN** the user grants **Write** to `ingest-bot` and saves
- **THEN** the only request that changes access names `ingest-bot`, and the access is not read before it

#### Scenario: A role name is sent as an encoded query value

- **WHEN** the user saves the role `/analytics/viewers`
- **THEN** the request's `role` query value is `%2Fanalytics%2Fviewers`

#### Scenario: The whole entry is stored by one request

- **WHEN** the user selects **Read**, sets a row limit and a column choice, and saves
- **THEN** one request carries `privileges`, `rows` and `columns`
- **AND WHEN** it fails
- **THEN** the roles grid shows none of the three as changed

#### Scenario: Nothing below the role is shown until a role is chosen

- **WHEN** the panel opens on a new role and no role is chosen
- **THEN** only **Role** is shown and **Add** is disabled
- **AND WHEN** a role is chosen
- **THEN** Schema permissions with **None** chosen and Data permissions with nothing selected appear

#### Scenario: A role with no permission cannot be saved

- **GIVEN** the panel is open on a role that holds only **Read**
- **WHEN** the user deselects **Read** and keeps **None**
- **THEN** **Apply** is disabled

#### Scenario: Apply waits for a change

- **WHEN** the panel opens on a stored role and nothing was changed
- **THEN** **Apply** is disabled

#### Scenario: A system table locks Modify and Write

- **WHEN** the panel is opened on a `system` table
- **THEN** **Modify** and **Write** are disabled with the stated reason, and **Get**, **Read**, Column access and Row access behave as on any table

#### Scenario: Turning Read off keeps the limits

- **GIVEN** a role with a row limit and listed columns
- **WHEN** the user deselects **Read**, chooses **Modify**, and saves
- **THEN** the entry sent carries the stored `rows` and `columns` unchanged

#### Scenario: A failed save keeps the panel open

- **WHEN** `PUT /access` fails
- **THEN** an error notification shows the service's message and request id
- **AND** the panel stays open with the selections unchanged and the roles grid unchanged

#### Scenario: The page header is not affected

- **WHEN** the user changes a role in the panel, and when it is saved
- **THEN** the page header shows no **Discard** or **Save**

#### Scenario: Leaving the tab closes the panel

- **GIVEN** the panel is open
- **WHEN** the user switches to **Properties**
- **THEN** the panel is closed and no request is sent

### Requirement: Row access of a role

While **Read** is selected, the role panel SHALL show **Row access**, a choice of **All rows** and **Specific rows**, with an information tooltip saying that a row limit also applies to SQL, CSV export and Flight SQL. **Specific rows** SHALL reveal a row editor with the views **Builder** and **JSON**.

**Builder** SHALL show the conditions as chips, each reading as column, operator and value, and **Condition**, which adds one. Activating a chip, or adding a condition, SHALL open a popup with **Column**, **Operator**, **Type** where the condition allows a caller value (see "Caller value operand in the row-limit editor"), and **Value**, with **Cancel** and **Apply**, and **Remove** for an existing condition. The popup's **Apply** SHALL be disabled until the condition is complete: a column is chosen and, unless the operator is an is-empty check, a non-blank value or at least one list item is given. The operators and value inputs SHALL follow the column's type by the same rules as the filter chips of the Query Builder. With two or more conditions the editor SHALL offer how they are joined: **AND**, **OR** or **NOT**, where **NOT** excludes the rows that match all of the conditions, which the editor SHALL say.

The columns offered SHALL be the table's stored columns, sensitive columns included, whatever the viewer sees. A column the table does not store, including a dotted enrichment field, SHALL NOT be offered, and neither SHALL a function operand, because the service refuses a row limit that uses them.

**JSON** SHALL show the same predicate in the service's stable filter serialization. A stored predicate that the builder cannot show and save back unchanged — nested groups, for one — SHALL open in the JSON view with a note saying why, without being changed. Switching to **JSON** SHALL carry the builder's predicate over. Switching back SHALL carry it over when the builder can hold it; an empty document is an empty predicate. Otherwise the panel SHALL ask **Switch to the builder?**, saying that the condition cannot be shown there and will be replaced by a new one, and offer to stay in JSON, which changes nothing, or to switch, which starts with no conditions.

The row limit is stored in the role's entry as `rows`: `{"filter": …}` for **Specific rows**, and `null` for **All rows**. **Specific rows** with no condition, or with JSON text that is not a filter, SHALL NOT be savable, and invalid JSON SHALL be stated in the editor.

A predicate the service refuses SHALL store nothing of the entry: the panel SHALL stay open with the input intact and its action still offered, and an error notification SHALL carry the service's message. When the service names a field that the JSON view shows, that field SHALL be highlighted there.

#### Scenario: A row limit is saved with the permissions

- **WHEN** the user selects **Read**, chooses **Specific rows**, adds the condition `project_id` is one of `Z-PRJ-3`, `Z-PRJ-4`, and saves
- **THEN** one `PUT /access` is sent whose `rows` carries a `filter` for that predicate

#### Scenario: Conditions are edited as chips

- **GIVEN** the builder shows a chip for a condition
- **WHEN** the user activates it, changes the value and applies
- **THEN** the chip shows the new value and no request is sent
- **AND WHEN** the user opens it again and chooses **Remove**
- **THEN** the chip is gone

#### Scenario: An incomplete condition cannot be applied

- **WHEN** the condition popup has no column, or a column and a blank value
- **THEN** its **Apply** is disabled

#### Scenario: An is-empty condition needs no value

- **WHEN** the user chooses a column and the is-empty operator
- **THEN** no value is asked for and **Apply** is enabled

#### Scenario: Conditions are joined by the chosen operator

- **GIVEN** two conditions in the builder
- **WHEN** the user chooses **OR** and saves
- **THEN** the filter sent is an `or` of the two conditions
- **AND WHEN** the user chooses **NOT** and saves
- **THEN** the filter sent is a `not` of both conditions joined by `and`, and the editor says that rows matching all of them are excluded

#### Scenario: Switching to All rows removes the limit

- **GIVEN** a role with a row limit
- **WHEN** the user chooses **All rows** and saves
- **THEN** the entry sent carries `rows` as `null`

#### Scenario: A predicate the builder cannot hold opens as JSON

- **GIVEN** a role whose stored predicate nests a group in a group
- **WHEN** the panel opens on it
- **THEN** the row editor shows the JSON view with a note that the builder cannot show it, and the predicate is unchanged
- **AND WHEN** the user changes only **Write** and saves
- **THEN** the entry sent carries the same `rows`

#### Scenario: Leaving JSON the builder cannot hold asks first

- **GIVEN** the JSON view holds nested groups
- **WHEN** the user chooses **Builder**
- **THEN** a dialog asks **Switch to the builder?**
- **AND WHEN** the user stays
- **THEN** the JSON view is unchanged
- **AND WHEN** the user switches
- **THEN** the builder is shown with no conditions, and the role cannot be saved until one is added

#### Scenario: JSON the builder can hold converts without a question

- **GIVEN** the JSON view holds two plain conditions joined by `or`
- **WHEN** the user chooses **Builder**
- **THEN** two chips and **OR** are shown, and no dialog opens

#### Scenario: Only the table's own columns are offered

- **WHEN** the user opens the column choice of a condition
- **THEN** it lists the table's stored columns, including a sensitive column, and no dotted enrichment field or function

#### Scenario: An empty limit cannot be saved

- **WHEN** **Specific rows** is chosen and there is no condition, or the JSON text is not a filter
- **THEN** the panel's **Add** or **Apply** action is disabled

#### Scenario: A rejected row limit stores nothing

- **GIVEN** the save answers `422` naming `region`, and the JSON view is shown
- **THEN** an error notification shows the service's message
- **AND** the panel stays open, the roles grid is unchanged, and `region` is highlighted in the JSON view

### Requirement: A published column is edited in its details panel

Activating a row of the columns grid — by pointer or by keyboard — SHALL open a **Column details** panel docked beside the grid, for a viewer who can modify the table. The panel SHALL be its own card, level with the top of the page card, flush to the right and bottom edges and separated from the page card by a gap, rather than a bordered box inside it. The grid SHALL stay visible and narrow to make room, and the row whose panel is open SHALL be marked as selected, visibly and programmatically. The panel SHALL NOT be offered for the pinned grain-key row, and SHALL NOT be offered on a system table or to a viewer who cannot modify. Opening it SHALL move focus into it, and closing it SHALL return focus to the row.

The panel SHALL show, in order: **Name** (required), **Display name**, **Description** (multi-line), **Type**, **Element type** when the column is an Array, **Values** when it is an Enum, **Tag**, **Nullable** and **Sensitive**. Type, Element type, Values and Nullable SHALL be shown and SHALL NOT be changeable, because the service refuses to change them once the column exists; Nullable SHALL be a switch that shows the column's value, and is disabled, with no explanatory note beside it. Name, Display name, Description, Tag and Sensitive SHALL be editable under the rules below.

**Name** SHALL be validated as an identifier and as unique among the working copy's other columns, only when it changed. It SHALL be disabled for a column the service does not allow to be renamed — a grain-key, ordering-key, partition or `_`-prefixed system column, and a column that keys an enrichment (see "A source column that keys an enrichment is locked against rename and drop"); a scan-metadata column SHALL NOT be added to that set, since renaming one is allowed and the service repoints the stored pair. **Display name**, **Tag** and **Description** SHALL carry the length limits the schema-definition surface applies, and a blank value SHALL be valid and mean "clear the value". **Sensitive** SHALL be disabled for a column the table's `identity_column` or `version_column` names, because the service rejects setting `sensitive: true` on one (422), with that stated beside the switch, and the column's other fields SHALL stay editable. The permission to modify the table SHALL be enough to change **Sensitive** in either direction.

The panel's footer SHALL offer **Delete**, **Cancel** and **Apply**. **Apply** SHALL be disabled while no field changed or any field is invalid; it SHALL write the edits to the working copy and close the panel. **Cancel** and the panel's close control SHALL close it and discard what was typed. **Delete** is specified in "A published column is deleted from the working copy". Activating another row while the open panel holds unapplied edits SHALL replace the panel's content and discard those edits, as Cancel does.

#### Scenario: Activating a row opens the panel beside the grid

- **WHEN** a viewer who can modify the table activates the `user_hash` row
- **THEN** a Column details panel opens beside the grid showing that column's values
- **AND** the grid stays visible and the row is marked as selected

#### Scenario: The panel is reachable by keyboard

- **WHEN** a viewer focuses a row and presses Enter
- **THEN** the panel opens and focus moves into it
- **AND** closing it returns focus to that row

#### Scenario: Type and Nullable are shown and cannot be changed

- **WHEN** the panel opens on a nullable String column
- **THEN** Type shows String and Nullable shows on, and neither can be changed
- **AND** the Nullable switch carries no explanatory note

#### Scenario: Applying sends nothing and closes the panel

- **WHEN** the user changes the tag and applies
- **THEN** the working copy carries the new tag, the panel closes, and no request is issued

#### Scenario: Apply is disabled until something changed

- **WHEN** the panel opens and no field has been touched
- **THEN** Apply is disabled
- **AND** it enables once a field holds a different valid value

#### Scenario: An invalid name blocks Apply

- **WHEN** the user types a name already used by another column, or one that is not a valid identifier
- **THEN** the field shows the validation message and Apply is disabled

#### Scenario: Over-cap metadata blocks Apply

- **WHEN** the Display name is over its length limit, or the Description or Tag is
- **THEN** that field shows a length message and Apply is disabled

#### Scenario: Blank metadata clears the value

- **WHEN** the user clears the display name and applies
- **THEN** the working copy holds no display name for the column

#### Scenario: A partition column cannot be renamed

- **WHEN** the panel opens for the table's partition column
- **THEN** the Name field is disabled
- **AND** the display name, tag, description and sensitive fields remain editable

#### Scenario: A scan-metadata column cannot be marked sensitive

- **WHEN** the panel opens for a column the table's `identity_column` or `version_column` names
- **THEN** the Sensitive switch is disabled and says why
- **AND** the name, tag, display name and description fields remain editable

#### Scenario: Renaming a scan-metadata column is allowed

- **WHEN** the user renames a column the table's `version_column` names and applies, then saves
- **THEN** the rename is submitted and, after the refresh, the summary shows the new name

#### Scenario: Modify is enough to change sensitivity

- **WHEN** a viewer with `permissions.modify = true` opens the panel on a column the service allows to be sensitive
- **THEN** the Sensitive switch can be turned on and off, and shows no lock

#### Scenario: Cancel discards what was typed

- **WHEN** the user edits a field and chooses Cancel
- **THEN** the panel closes and the working copy is unchanged

#### Scenario: Activating another row replaces the panel

- **WHEN** the panel holds unapplied edits and the user activates a different row
- **THEN** the panel shows the new column's values and the earlier edits are not applied

#### Scenario: The grain-key row and system tables open no panel

- **WHEN** the user activates the pinned grain-key row, or any row of a system table
- **THEN** no panel opens

## MODIFIED Requirements

### Requirement: System-owned tables are read-only

The catalog and detail views SHALL reflect the table's server-provided `system` flag. System-owned tables are seeded server-side and reject every modifying request (`409 table_is_system`), so the UI SHALL NOT offer modify actions for them: in the catalog the row's delete action SHALL be hidden and a System indicator SHALL be shown; in the detail view the delete-table / add-column actions and the column details panel and trash button SHALL be suppressed, replaced by a read-only indicator. System tables SHALL remain fully viewable and navigable, including their column display names and descriptions.

The **read-side** controls are the exception, because the service accepts read grants and row policies on a system table, which carries the shared data a policy most often narrows: a user who can manage access SHALL still be offered the Access tab on an `ACTIVE` system table, where **Get**, **Read**, column access and row access are editable and **Write** and **Modify** are locked with the reason (see "Role panel edits one role's entry").

#### Scenario: System table in the catalog

- **WHEN** the catalog lists a table whose `system` flag is true
- **THEN** the row shows a System indicator
- **AND** the row's delete action is not offered

#### Scenario: System table detail is read-only

- **WHEN** the user opens a system table's detail page
- **THEN** the delete-table and add-column actions are absent and a read-only indicator is shown
- **AND** the column grid opens no details panel, offers no trash button and no inline editing
- **AND** the table, its columns, and their display names and descriptions remain viewable

#### Scenario: A system table's access can still be managed

- **WHEN** a `FULL_ADMIN` opens an `ACTIVE` system table's detail page
- **THEN** the Access tab is offered
- **AND** its role panel allows **Read**, a column access and a row limit and locks **Write** and **Modify**

### Requirement: Access tab lists a table's roles

The table detail view SHALL offer an **Access** tab to a user for whom `canManageRoles` is true, on a table that has an `ACTIVE` status (see "Table detail view is organized into Properties, Access and Audit tabs"). Its content SHALL be backed by one request, `GET /v1/tables/{name}/access` of the analytics-data-access-service, issued when the detail view of such a table loads. The request SHALL NOT be issued for a table that reports `permissions.grant` as false.

The tab SHALL NOT be offered when the access read nevertheless answers `403`, and that answer SHALL produce no notification, because a user who cannot manage access has nothing to be told. Any other failure of the request SHALL surface an error notification carrying the service's message and request id, SHALL leave the tab offered with an empty roles grid, and SHALL keep **Add role** and every row action disabled until a reload succeeds.

The tab SHALL be titled **Roles**, with **Add role** beside the title, and SHALL render a roles grid with one row per entry in the response's `roles`, sorted by role name, with these columns in this order:

- **Role**: an avatar with the role's initials and the role name, and a warning indicator when the service reports a warning for the role (see "Access warnings are shown whenever the tab is loaded").
- **Get**, **Modify**, **Read**, **Write**: a check mark when the role holds the permission through this entry, otherwise a cross. `get` SHALL be shown as held when the entry holds `get` or `modify`, because Modify includes Get. `read` SHALL NOT make **Get** shown as held.
- **Columns access**: the entry's `columns` when it holds `read` — **All columns**, **All non-sensitive columns**, or the listed names as chips, with a **+N** chip for those that do not fit.
- **Rows access**: the entry's `rows` when it holds `read` — **All rows** when there is none, the condition as a chip when the predicate is a single condition the row editor can show as a chip, the number of conditions when it is several such conditions, and **Custom condition** for any other predicate. The full condition SHALL be reachable from the cell.
- A trash button that removes the role (see "Remove a role from a table").

For an entry that does not hold `read`, the Columns access and Rows access cells SHALL show a dash. When such an entry still has `columns` or `rows`, the cell SHALL say beside the dash that the limit is kept, with the limit reachable from the cell, because it stays stored and applies to the role by whatever path it reads the table. An entry that holds no permission and a kept limit SHALL be listed.

Selecting a row SHALL open the role panel on that role (see "Role panel edits one role's entry"); **Add role** SHALL open it on a new role. Every row SHALL be operable by keyboard, and a permission cell SHALL carry an accessible name stating the permission and whether it is granted, included in Modify, or not granted.

A table with no entries SHALL show an empty state instead of the grid, with **Add role** still offered.

#### Scenario: A table's roles are listed with their grants

- **GIVEN** a table whose access holds an entry for `team-x` with `read` and an entry for `ingest-bot` with `write`
- **WHEN** a user who can manage access opens its Access tab
- **THEN** one row is shown for each role, sorted by name
- **AND** `team-x` shows a check mark under **Read** only, and `ingest-bot` under **Write** only

#### Scenario: The stored list is not shown as expanded

- **GIVEN** an entry whose `privileges` hold `modify` and not `get`
- **WHEN** the tab renders
- **THEN** **Get** and **Modify** both show a check mark
- **AND** the accessible name of the **Get** cell says it is included in Modify

#### Scenario: Read does not show Get as held

- **GIVEN** an entry whose `privileges` hold `read` only
- **WHEN** the tab renders
- **THEN** **Get** shows a cross

#### Scenario: The Columns access cell states each kind of access

- **GIVEN** three reading roles whose `columns` are `{"selector":"all"}`, `{"selector":"non_sensitive"}` and a list of six names
- **WHEN** the tab renders
- **THEN** the cells read **All columns**, **All non-sensitive columns**, and the first names as chips followed by a **+N** chip for the rest

#### Scenario: Rows column states what each role reads

- **GIVEN** three reading roles: one with no `rows`, one whose filter is `user_hash` equals `caller.user_hash`, and one whose filter nests a group in a group
- **WHEN** the tab renders
- **THEN** the cells read **All rows**, a chip with that condition, and **Custom condition**

#### Scenario: A row policy kept after Read is removed is marked as kept

- **GIVEN** the entry of `analysts` holds `modify` only and still has `rows`
- **WHEN** the tab renders
- **THEN** its Rows access cell shows a dash and says the limit is kept, and the limit can be read from the cell

#### Scenario: A role with only a row policy is listed

- **GIVEN** an entry that has `rows` and an empty `privileges`
- **WHEN** the tab renders
- **THEN** the role is listed with a cross under every permission, and its Rows access cell says the limit is kept

#### Scenario: One request loads the tab

- **WHEN** the detail view of an `ACTIVE` table loads for a user who can manage access
- **THEN** one `GET /v1/tables/{name}/access` is sent and no other access request

#### Scenario: Another failure is surfaced and keeps the tab

- **WHEN** the access read fails with a status other than `403`
- **THEN** an error notification is shown, the Access tab is offered with an empty roles grid, and **Add role** is disabled

#### Scenario: The tab is hidden when the access read is forbidden

- **GIVEN** a table that reports `permissions.grant = true` whose `GET /access` answers `403`
- **WHEN** the detail view of an `ACTIVE` table loads
- **THEN** no Access tab is offered and no notification is shown

#### Scenario: Filters narrow the loaded rows

- **WHEN** the user filters the grid from its header (see "Roles grid is filtered from its header")
- **THEN** only the matching roles remain listed, without a new request

### Requirement: Role catalog for the role panel

The role picker SHALL be fed from DIAL Core's own merged role population, and the option rules of the earlier per-table role panel SHALL be kept: the catalog is the union of the roles written through Core's API and the roles declared in Core's configuration file, merged by bare name with an API-written entry superseding a configuration-file entry of the same name, and degrading to whichever population could be read rather than to an empty catalog. The admin backend's roles list SHALL NOT be requested. Each option's value SHALL be the role's bare name, which is the raw provider-role string the service matches against; no resource reference is ever stored. Each option SHALL state the population its entry came from after the merge — **API** or **Configuration file** — with the same labels as the Source column of the entity pickers.

Options SHALL be presented in alphabetical order, independently of the order the two populations were read in. A role that already has an entry on the table SHALL always be offered when editing that role, even when the catalog does not contain it, so a grant to a role outside the catalog is never invisible and never silently revoked.

While the catalog is being fetched the picker SHALL show a loading state. A failed catalog fetch SHALL surface its own error notification, distinct from the access-load failure, and SHALL leave the roles already on the table listed and editable.

#### Scenario: Options are ordered alphabetically

- **WHEN** the catalog resolves in an order other than alphabetical
- **THEN** the picker presents its options sorted by name

#### Scenario: Each option states where the role came from

- **GIVEN** the catalog holds `team-x` written through Core's API and `analysts` declared only in Core's configuration file
- **WHEN** the user opens the picker
- **THEN** `team-x` is labelled **API** and `analysts` is labelled **Configuration file**

#### Scenario: The admin backend's roles list is not requested

- **WHEN** the panel opens
- **THEN** no request is made to the admin backend's roles endpoint

#### Scenario: A granted role outside the catalog stays editable

- **GIVEN** the table has an entry with `write` for a role the catalog does not offer
- **WHEN** the user opens that role's row
- **THEN** the panel shows that role and a save made after changing only another choice still sends `write` for the role

#### Scenario: A catalog failure is surfaced independently

- **WHEN** the role catalog fails to load while the table's access loads
- **THEN** an error notification distinct from the access-load failure is shown
- **AND** the roles on the table remain listed

#### Scenario: Roles that already have an entry are not offered for a new role

- **GIVEN** `team-x` already has an entry on the table
- **WHEN** the user opens **Add role**
- **THEN** `team-x` is not offered in the picker

### Requirement: Remove a role from a table

The roles grid SHALL offer a trash button on each row, and the role panel SHALL offer **Delete** for a role that has an entry. Both SHALL open the same confirmation dialog, titled with the role name. The dialog SHALL list what will be removed: the table, the role's permissions, its row limit when it has one, and its column access when it is narrower than all columns, and SHALL state that the access and the limits are removed together and that, if the role also reads every table through its privilege mapping, its users will then read this table by that mapping alone.

Confirming SHALL send one request, `DELETE /v1/tables/{name}/access` with the role as the `role` query value and the `generation` the tab last received. A `404` answer SHALL be treated as success, because it means the entry is already gone. A confirmed removal SHALL show a success notification, drop the role from the roles grid, and close the role panel when it is open on that role. A failure SHALL show an error notification carrying the service's message and request id and SHALL leave the roles grid unchanged.

#### Scenario: The dialog names what is removed

- **GIVEN** `team-x` holds `read`, has a row limit and reads two listed columns
- **WHEN** the user selects the trash button on its row
- **THEN** the dialog names `team-x`, the table, **Read**, the row limit and the two columns
- **AND** it warns that the users of the role may still read the table by the role's privilege mapping, without these limits

#### Scenario: The panel offers the same removal

- **GIVEN** the role panel is open on `team-x`
- **WHEN** the user chooses **Delete** and confirms
- **THEN** one `DELETE /access?role=team-x` is sent, the panel closes, and the role disappears from the roles grid

#### Scenario: Confirming removes grants and policy

- **WHEN** the user confirms
- **THEN** one `DELETE /access?role=` request is sent, carrying the generation, and no other request that changes access

#### Scenario: A role without a row limit sends no policy delete

- **GIVEN** a role that has no row limit
- **WHEN** the user confirms its removal
- **THEN** the one `DELETE /access?role=` request is the only request that changes access

#### Scenario: An entry that is already gone counts as removed

- **WHEN** the delete answers `404`
- **THEN** no error notification is shown and the role disappears from the roles grid

#### Scenario: The trash button does not open the panel

- **WHEN** the user activates the trash button of a row
- **THEN** the confirmation dialog opens and the role panel does not

#### Scenario: Cancelling changes nothing

- **WHEN** the user cancels the dialog
- **THEN** no request is sent

### Requirement: Everyone grantee on the Access tab

The Access tab SHALL treat the role `*` of the analytics-data-access-service as the **Everyone** grantee, which stands for every authenticated caller. Wherever a role name is displayed — the roles grid, the role panel, the remove dialog, the warnings and the notifications — `*` SHALL be shown as **Everyone (all authenticated users)** and never as a role name, and SHALL be distinguishable from a provider role by more than its text. In every request and in every comparison with the service's responses (the `roles` of `GET /v1/tables/{name}/access`, the `role` query value, `ineffective_grants`) it SHALL remain the literal string `*`.

For a new role, the role picker SHALL offer **Everyone** as its first option, ahead of the catalog roles, with a description saying that it covers every authenticated caller, whenever the table has no entry for `*`. The option SHALL NOT depend on the role catalog: it SHALL be offered while the catalog is loading and when the catalog failed to load. The filter of the Role column SHALL find the Everyone row by its displayed label.

For the Everyone grantee **Write** and **Modify** SHALL be disabled and unselected, with the reason that everyone can be given read-side access only. **Get**, **Read**, Column access and Row access SHALL behave as for any role. A refusal the service still returns for an entry of `*` SHALL be an error notification carrying the service's message and request id.

#### Scenario: Everyone is offered ahead of the catalog roles

- **GIVEN** a table that has no entry for `*`
- **WHEN** the user opens **Add role** and opens the role picker
- **THEN** the first option reads **Everyone (all authenticated users)** with its description, followed by the catalog roles

#### Scenario: Everyone is offered when the catalog failed

- **GIVEN** the role catalog failed to load
- **WHEN** the user opens the role picker for a new role
- **THEN** **Everyone (all authenticated users)** is offered

#### Scenario: Everyone is not offered twice

- **GIVEN** the table has an entry for `*`
- **WHEN** the user opens **Add role**
- **THEN** the picker does not offer **Everyone**

#### Scenario: The roles table labels the grantee

- **GIVEN** the table has an entry for `*` that holds `read`
- **WHEN** the Access tab renders
- **THEN** that row's role reads **Everyone (all authenticated users)**, not `*`
- **AND** filtering the Role column by `everyone` keeps the row listed

#### Scenario: Write and Modify are locked for Everyone

- **WHEN** the role panel is open on the Everyone grantee
- **THEN** **Write** and **Modify** are locked and unselected with the stated reason
- **AND** **Get** and **Read** are selectable

#### Scenario: The entry is sent for the literal grantee

- **WHEN** the user picks **Everyone**, selects **Read**, sets a row limit and saves
- **THEN** one `PUT /v1/tables/{name}/access` is sent whose `role` query value decodes to `*` and whose body holds `read` and the row limit

### Requirement: Everyone reading every row is warned about and confirmed

While the panel is open on the Everyone grantee with **Read** selected and **All rows** chosen, Row access SHALL show a warning, before anything is saved, stating that every authenticated caller will read every row of the table and that the row limits of every other role on the table will stop applying. The warning SHALL disappear once **Specific rows** is chosen or **Read** is deselected.

Choosing **Add** or **Apply** in that state SHALL send nothing and SHALL first open a confirmation dialog that repeats the consequence and offers three ways on: **Set a row limit**, which closes the dialog, chooses **Specific rows** in the panel and sends nothing; **Grant to everyone**, which sends the entry; and cancelling, which closes the dialog with the panel unchanged and sends nothing. The save SHALL NOT be forbidden: the service accepts the entry, and a table read in full by everyone is a legitimate configuration. The confirmation SHALL NOT be asked when the stored entry of `*` already holds `read` with no row limit, because that save does not create the state.

The row limit and the grant of Everyone are stored by the one request that stores the entry, so no moment exists in which a row limit chosen for Everyone is not yet in force.

#### Scenario: The warning appears before saving

- **GIVEN** the panel is open on **Everyone**
- **WHEN** the user selects **Read** and keeps **All rows**
- **THEN** Row access warns that every authenticated caller will read every row and that other roles' row limits will stop applying

#### Scenario: A row limit removes the warning

- **GIVEN** the warning is shown
- **WHEN** the user chooses **Specific rows**
- **THEN** the warning is no longer shown

#### Scenario: The warning is not shown for a provider role

- **WHEN** the panel is open on a role other than **Everyone** with **Read** and **All rows**
- **THEN** no such warning is shown and saving asks for no confirmation

#### Scenario: Saving asks before opening the table to everyone

- **GIVEN** the panel is open on **Everyone** with **Read** and **All rows**, and the table has no entry for `*`
- **WHEN** the user chooses **Add**
- **THEN** a confirmation dialog opens and no request is sent
- **AND WHEN** the user chooses **Grant to everyone**
- **THEN** the entry is sent

#### Scenario: The dialog leads to a row limit instead

- **GIVEN** the confirmation dialog is open
- **WHEN** the user chooses **Set a row limit**
- **THEN** the dialog closes, the panel shows **Specific rows** with the row editor, and no request was sent

#### Scenario: Cancelling the confirmation sends nothing

- **GIVEN** the confirmation dialog is open
- **WHEN** the user cancels it
- **THEN** the panel is as it was and no request was sent

#### Scenario: An entry already open to everyone is saved without the question

- **GIVEN** the stored entry of `*` holds `read` with no row limit
- **WHEN** the user chooses **All columns** and then **Apply**
- **THEN** the entry is sent without a confirmation dialog

### Requirement: Caller value operand in the row-limit editor

The row-limit editor SHALL let a condition compare a column with a **caller value** instead of a literal: the reading caller's user hash (`caller.user_hash`) or the reading caller's project (`caller.project`). In the condition popup of the builder, **Type** SHALL offer a choice between **Value** and **Caller value**, and **Caller value** SHALL turn **Value** into a picker of the two values, each with a description saying which callers have it and that a caller without it reads no rows.

**Caller value** SHALL be offered only while the condition's operator is **Equals** or **Not equals** and its column is of the `string` type. Changing the operator or the column to one outside that rule SHALL return the compared value to an empty literal. A condition set to **Caller value** with no value picked SHALL count as incomplete and SHALL NOT be applicable.

A caller-value condition SHALL be serialized as a predicate whose arguments are the column and `{"type":"param","name":"<caller value>"}`. A stored predicate holding a caller value SHALL open in the builder when the builder can hold the rest of it, with the column shown first whichever side the service stored the caller value on, and SHALL be editable in the JSON view like any other.

The condition's chip, in the builder and in the roles grid, SHALL name the caller value, for example `project_id equals caller.project`.

The editor SHALL NOT judge parameter names typed in the JSON view: a predicate the service refuses — another parameter name, or a caller value outside an equality on a string column — SHALL be reported with the service's message as described in "Row access of a role".

The Query Builder's filters SHALL NOT offer **Caller value**.

#### Scenario: A caller value is offered for an equality on a string column

- **GIVEN** a condition on a `string` column with the operator **Equals**
- **WHEN** the user opens **Type**
- **THEN** **Value** and **Caller value** are offered
- **AND WHEN** the user chooses **Caller value**
- **THEN** a picker offers the caller's user hash and the caller's project

#### Scenario: A caller value is not offered for another operator or type

- **WHEN** the condition's operator is **Contains**, or its column is not of the `string` type
- **THEN** **Caller value** is not offered

#### Scenario: Leaving the rule returns the condition to a literal

- **GIVEN** a condition compared with the caller's project
- **WHEN** the user changes the operator to **is one of**
- **THEN** the compared value is an empty literal and the popup's **Apply** is disabled

#### Scenario: A caller-value limit is saved as a parameter

- **WHEN** the user builds `project_id` **Equals** the caller's project and saves
- **THEN** the entry sent carries `rows` with a `filter` whose `eq` arguments are the field `project_id` and `{"type":"param","name":"caller.project"}`

#### Scenario: A caller value with nothing picked cannot be saved

- **GIVEN** a condition set to **Caller value** with no value picked
- **THEN** the popup's **Apply** is disabled

#### Scenario: A stored caller-value policy is listed and opens visually

- **GIVEN** a role whose stored row limit compares `user_hash` with `caller.user_hash`
- **WHEN** the Access tab renders
- **THEN** the role's Rows access cell shows the chip `user_hash equals caller.user_hash`
- **AND WHEN** the user opens the role
- **THEN** the builder shows the condition as a chip, and its popup has **Caller value** chosen

#### Scenario: A refused parameter is reported with the service's message

- **GIVEN** the JSON view holds a predicate with a parameter the service does not accept
- **WHEN** the user saves and the request answers `422`
- **THEN** an error notification shows the service's message

#### Scenario: The Query Builder does not offer a caller value

- **WHEN** the user edits a filter condition in the Query Builder
- **THEN** no **Caller value** choice is offered

### Requirement: A role changed by someone else is not overwritten

Every request that changes an entry SHALL carry the access `generation` the tab last received — from `GET /v1/tables/{name}/access` or from the response to its own last save — as `generation` in the body of a `PUT` and as the `generation` query value of a `DELETE`.

When a save answers `409 access_conflict`, nothing was stored and the role was changed since the tab read it. The role panel SHALL stay open, SHALL state in an error banner that the role was changed by someone else since it was opened, SHALL disable **Add** or **Apply**, and SHALL offer **Reload role**. **Reload role** SHALL read the table's access again and reset the panel to the role's stored entry, or to an entry with nothing granted when the role no longer has one, after which **Add** or **Apply** works again. The user's unsaved input is discarded by the reload and not before it. A removal that answers `409 access_conflict` SHALL show an error notification carrying the service's message, close the dialog, read the access again, and leave the role listed as it is now stored.

When a save or a removal answers `409 table_busy`, an error notification SHALL carry the service's message, the panel or dialog SHALL stay as it was with its action still offered, and repeating the action SHALL send the same request again.

A change made by someone else to another role SHALL NOT keep this role from being saved.

#### Scenario: A save carries the generation that was read

- **GIVEN** the access read answered `generation` 7
- **WHEN** the user saves a role
- **THEN** the request body carries `generation` 7
- **AND WHEN** the response carries `generation` 8 and the user saves another role without reloading
- **THEN** that request does not answer a conflict because of the first save

#### Scenario: A conflicting save is not repeated blindly

- **WHEN** a save answers `409 access_conflict`
- **THEN** the panel stays open with an error banner saying the role was changed by someone else, **Apply** is disabled, and **Reload role** is offered
- **AND** the roles grid is unchanged

#### Scenario: Reload role shows what is stored

- **GIVEN** the conflict banner is shown
- **WHEN** the user chooses **Reload role**
- **THEN** the access is read again, the panel shows the role's stored entry, the banner is gone, and **Apply** is enabled once something is changed

#### Scenario: A busy table can be retried

- **WHEN** a save answers `409 table_busy`
- **THEN** an error notification shows the service's message, the panel stays open with the input intact, and **Add** or **Apply** is still offered

#### Scenario: A conflicting removal keeps the role

- **WHEN** a removal answers `409 access_conflict`
- **THEN** an error notification shows the service's message, the dialog closes, and the roles grid shows the role as it is now stored

### Requirement: Access warnings are shown whenever the tab is loaded

The Access tab SHALL show the warnings the service reports in `ineffective_grants` of `GET /v1/tables/{name}/access` on every load, and not only after a save. It SHALL show each item's `message` verbatim and SHALL NOT decide by itself whether a configuration deserves a warning.

Items whose `role` is `*` SHALL be shown as a warning banner above the roles grid, one entry per item in the order the service returned them, because they concern every caller of the table. Items of any other role SHALL be shown on that role's row: a warning indicator in the Role cell whose accessible name carries the messages, which are also shown on hover. A table whose read reports no item SHALL show neither.

After a successful save or removal the tab SHALL read the access again, so that a warning which depends on another role's entry appears or disappears without a page reload.

#### Scenario: A table open to everyone carries a standing warning

- **GIVEN** the access read reports an item for `*` with the reason `everyone_reads_all_rows`
- **WHEN** the Access tab is opened, and again after the page is reloaded
- **THEN** a warning banner above the roles grid shows that item's `message`

#### Scenario: Several warnings of Everyone are listed together

- **GIVEN** the read reports `lifts_row_policies` and `everyone_reads_all_rows` for `*`
- **THEN** the banner shows both messages, in the order returned

#### Scenario: A provider role's warning is shown on its row

- **GIVEN** the read reports an item for `team-x` with the reason `already_global`
- **THEN** the row of `team-x` shows a warning indicator whose message is that item's `message`
- **AND** no banner is shown above the roles grid for it

#### Scenario: A warning caused by another role appears after a save

- **GIVEN** `*` holds `read` with no row limit and no other role has a row limit
- **WHEN** the user saves a row limit for `team-x`
- **THEN** the access is read again and the banner shows the `lifts_row_policies` message the read now reports

#### Scenario: No warning, no banner

- **WHEN** the read reports an empty `ineffective_grants`
- **THEN** no banner and no row indicator is shown

### Requirement: An enrichment table's read access is set on its source

On a table of the enrichment type the Access tab SHALL state, above the roles grid, that who can read the enrichment, which rows and which columns is decided by its source table's access, naming the source and linking to its detail page.

The role panel on an enrichment SHALL offer **Modify** and **Write** only: **Get** and **Read** SHALL be disabled and unselected with the reason that read access comes from the source table, and Column access and Row access SHALL NOT be shown. An entry saved for an enrichment SHALL carry no privilege other than `write` and `modify`, and `rows` and `columns` as `null`. The system-table lock of **Modify** and **Write** SHALL apply to a system enrichment as to any system table.

In the roles grid of an enrichment the Columns access and Rows access cells SHALL read **Set on source** for every role.

A `409 enrichment_follows_source` the service still returns SHALL be an error notification carrying the service's message and request id.

#### Scenario: The tab points at the source

- **WHEN** the Access tab of an enrichment whose source is `usage` is opened
- **THEN** a note says that read access, rows and columns are set on `usage`, with a link to that table

#### Scenario: Only Write and Modify can be granted

- **WHEN** the role panel is opened on an enrichment
- **THEN** **Get** and **Read** are disabled with the stated reason, **Modify** and **Write** are selectable, and neither Column access nor Row access is shown

#### Scenario: The entry sent holds nothing the source decides

- **WHEN** the user grants **Modify** to a role on an enrichment and saves
- **THEN** the entry sent holds `modify` only, with `rows` and `columns` `null`

#### Scenario: The roles table does not state rows or columns

- **WHEN** the roles grid of an enrichment renders
- **THEN** every row's Columns access and Rows access cells read **Set on source**

### Requirement: Limits are stated not to carry over to derived tables

While the role panel has **Specific rows** chosen, or a column access other than **All columns**, it SHALL state, once, that tables which pipelines build from this table do not inherit the limit and need access entries of their own: under Column access when the columns are limited, otherwise under Row access. The note SHALL be general: it SHALL NOT list those tables and SHALL cause no request.

#### Scenario: The note accompanies a row limit

- **WHEN** the user chooses **All columns** and **Specific rows**
- **THEN** Row access says that tables built from this one by pipelines need their own access entries

#### Scenario: The note accompanies a column limit

- **WHEN** the user chooses **Specific columns** or **All non-sensitive columns**
- **THEN** Column access says the same

#### Scenario: Both limits carry one note

- **WHEN** the user chooses **Specific rows** and **Specific columns**
- **THEN** the note is shown once, under Column access

#### Scenario: No limit, no note

- **WHEN** **All rows** and **All columns** are chosen
- **THEN** the note is not shown

### Requirement: A published table's columns are added in a side panel

Above the columns grid, at the trailing edge of the **Columns** heading, an **Add column** button SHALL open the same docked panel empty, titled **Add column**, for a viewer who can modify the table; it SHALL NOT be offered on a system table or to a viewer who cannot. It adds **one** column per opening. The panel SHALL show **Name** (required), **Display name**, **Description**, **Type**, **Element type** when the type is Array (required), **Values** when it is Enum (required), **Tag**, **Nullable** and **Sensitive**, in that order. Type SHALL default to String and SHALL offer every column type the schema-definition surface offers, Map last. Choosing a type SHALL reset an element type or values the previous type used.

An **Enum** column's **Values** SHALL be a list in the panel, one entry per value, which can be reordered by dragging and by keyboard, with an **Add value** action and the note that the column sorts in the declared order, not alphabetically. The list SHALL start with one empty entry and SHALL always keep at least one. Each value SHALL satisfy the rules the schema-definition surface applies to an enum value: not blank, and within the length and character limits. **Nullable** SHALL be forced off and disabled for a type that cannot be nullable, and SHALL state "Cannot be changed later". The field rules for Name, Display name, Description and Tag are those of the details panel, with Name additionally unique against the working copy's physical and exposed names.

The footer SHALL offer **Cancel** and **Add**. **Add** SHALL be disabled until the Name is valid and the type's required members are set and valid. It SHALL append the column to the working copy, close the panel, and show a notification that a column was added and appears at the end of the table. **Cancel** and the close control SHALL close the panel without adding. A published column added here is later subject to "A published column is edited in its details panel".

#### Scenario: Add column opens an empty panel

- **WHEN** a viewer who can modify the table activates Add column
- **THEN** a panel titled Add column opens beside the grid with Type set to String and every other field empty
- **AND** Add is disabled

#### Scenario: Adding appends to the working copy

- **WHEN** the user enters a valid name and activates Add
- **THEN** the column appears after the last column in the grid, the panel closes, and a notification says it appears at the end of the table
- **AND** no request is issued and the header shows Discard and Save

#### Scenario: An enum column asks for its values

- **WHEN** the user chooses the Enum type
- **THEN** a Values list opens with one empty entry, the declared-order note and an Add value action
- **AND** Add stays disabled until every entry is a valid value
- **AND** the only entry has no usable remove control

#### Scenario: Enum values are reordered

- **WHEN** the user drags a value above another, or moves it with the keyboard
- **THEN** the list shows the new order and the added column carries the values in that order

#### Scenario: An array column asks for its element type

- **WHEN** the user chooses Array
- **THEN** an Element type select appears and Add is disabled until one is chosen

#### Scenario: Retyping resets what the old type used

- **WHEN** the user fills enum values, then chooses String
- **THEN** the Values list is gone, and choosing Enum again shows one empty entry

#### Scenario: A type that cannot be nullable forces Nullable off

- **WHEN** the user chooses Array
- **THEN** the Nullable switch is off and disabled

#### Scenario: A duplicate name blocks Add

- **WHEN** the entered name equals an existing column's name or physical name
- **THEN** the field reports it and Add is disabled

#### Scenario: Cancel adds nothing

- **WHEN** the user fills the panel and chooses Cancel
- **THEN** the panel closes, the grid is unchanged and the header shows its usual actions

#### Scenario: No Add column without the permission

- **WHEN** a table reports `permissions.modify = false`, or is a system table
- **THEN** no Add column button is rendered

## REMOVED Requirements

### Requirement: Changing a column's sensitivity is locked without the clearance

**Reason**: The analytics service has retired the sensitive clearance. Changing a column's `sensitive` flag needs the permission to modify the table and nothing more, and `permissions` no longer reports `sensitive`, so the lock would never open.
**Migration**: None. The Sensitive switch follows the rules of "A published column is edited in its details panel".

### Requirement: Analytics table role capability model

**Reason**: The caller no longer has a sensitive clearance, so the capability derived from it is gone.
**Migration**: Replaced by "Analytics table capabilities of the caller".

### Requirement: An assigned role is edited from the roles grid

**Reason**: The row menu with Edit and Remove is gone: a row opens the role panel, and its trash button removes the role.
**Migration**: Replaced by "A role is opened from the roles grid".

### Requirement: A published column is edited in a details panel

**Reason**: The Sensitive switch no longer depends on a clearance.
**Migration**: Replaced by "A published column is edited in its details panel".

### Requirement: Drawer reports grants that change nothing

**Reason**: The drawer and its Done action are gone: the role panel shows the messages on the saved role.
**Migration**: Replaced by "Role panel reports grants that change nothing".

### Requirement: Role drawer edits one role's entry

**Reason**: The modal drawer with numbered steps, the sensitive clearance and the implied Get are gone.
**Migration**: Replaced by "Role panel edits one role's entry".

### Requirement: Column limit of a role

**Reason**: The service replaced the optional list with a mandatory choice of all, non-sensitive or listed columns for a role that reads.
**Migration**: Replaced by "Column access of a role".

### Requirement: Row limit of a role

**Reason**: The visual editor with nested groups is replaced by condition chips joined by one operator.
**Migration**: Replaced by "Row access of a role".
