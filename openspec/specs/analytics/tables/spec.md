# Analytics Tables

## Purpose

The tables catalog and a table's detail page: column schema definition and materialization, enum-typed columns, row writes, per-table roles, lifecycle status, and the Connect panel that surfaces the public endpoints.
## Requirements
### Requirement: Create table (source or enrichment)

Creating a table SHALL open one form popup titled "Create table" that is mounted only while open, so closing discards its state without a manual reset; the form SHALL be held as a single object seeded when the popup opens. The popup SHALL collect a name, an optional multi-line description, and a **table type** chosen between **Source** and **Enrichment**, seeded to Source; the fields below the type depend on it. Create SHALL be **identity-only**: a **source** table SHALL additionally collect a **write discipline**; an **enrichment** table SHALL additionally collect a source table. The popup SHALL NOT collect columns, ordering key, partition, or grain key — the physical schema is defined afterwards on the table detail view. The submit control SHALL read "Create" for both types. Submit SHALL build the type-discriminated identity-only create payload for the chosen type, and on success SHALL show a success notification and route to the created table's detail view; the created table is in `PENDING` (not yet materialized) status.

The enrichment's **source table** SHALL be required, SHALL be chosen from the existing source tables, and SHALL start with no table selected: the select shows a prompt and submit stays disabled until one is chosen.

The **write discipline** is the source table's `write` member: `append`, which keeps every row written, or `upsert_by_key`, which collapses the table to the latest row per ordering key and so makes the ordering key its unique key. It SHALL be offered as a two-option selection seeded to `append`, and SHALL always be sent — the create payload SHALL carry the selected value rather than relying on the service's own default, so the choice the user saw is the choice recorded. Each option SHALL be presented with the consequence of choosing it. The control's label SHALL carry an information control whose tooltip states that the value is fixed for the table's lifetime and that the key is the ordering key, defined with the rest of the schema, in the manner the schema-definition surface already explains its physical keys (see "Table schema keys are explained where they are chosen and where they are read"). The tooltip SHALL be reachable by keyboard. No later request changes the value: it selects the storage engine, which is frozen when the table is materialized, and the service rejects `write` on the schema-definition endpoint and on every mutating endpoint.

The write discipline is a **source-only** field. The popup SHALL NOT offer it while Enrichment is the chosen type, and the enrichment create payload SHALL NOT carry it — an enrichment is always keyed and collapsed on its grain key, and the service answers 422 to a body that carries the member for one. Changing the type SHALL keep the name and description already typed.

#### Scenario: Popup state is discarded on close

- **WHEN** the user opens the create popup, edits fields, and closes it
- **THEN** re-opening the popup shows a fresh, empty form with Source chosen
- **AND** the write-discipline selection is back to `append`

#### Scenario: Create offers one popup for both types

- **WHEN** the user activates the header's Create action
- **THEN** the "Create table" popup opens with Source chosen and offers the choice of Source or Enrichment
- **AND** no type has to be picked before the popup opens

#### Scenario: Create sends identity only

- **WHEN** the user creates a source (name + optional description + write discipline) or an enrichment (name + source table + optional description) and submits
- **THEN** the create payload carries only identity/metadata fields and no `columns` or physical key
- **AND** on success the user is routed to the new table's detail view, which shows the table as a draft (`PENDING`)

#### Scenario: Enrichment requires a source table

- **WHEN** the user chooses Enrichment in the create popup
- **THEN** a source-table select appears with no table selected
- **AND** submit is disabled until a source table is chosen

#### Scenario: Choosing a type swaps its fields

- **WHEN** the user switches the chosen type from Source to Enrichment and back
- **THEN** the write-discipline selection shows only for Source and the source-table select only for Enrichment
- **AND** the name and description typed before the switch are kept

#### Scenario: Source create offers the two write disciplines

- **WHEN** the user opens the create popup with Source chosen
- **THEN** it offers a write-discipline selection with exactly the two options `append` and `upsert_by_key`, seeded to `append`
- **AND** each option states what it does to a write against a key the table already holds
- **AND** the label's information tooltip states that the choice is fixed once the table is created

#### Scenario: A source table is created upsert-keyed

- **WHEN** the user selects the collapsing discipline and submits the create form with Source chosen
- **THEN** the create payload carries `write: "upsert_by_key"`

#### Scenario: A source table created with the default still sends it

- **WHEN** the user submits the create form with Source chosen without touching the write-discipline selection
- **THEN** the create payload carries `write: "append"`

#### Scenario: Enrichment create never carries a write discipline

- **WHEN** the user chooses Enrichment in the create popup and submits it
- **THEN** no write-discipline control is offered
- **AND** the create payload carries no `write` member

### Requirement: Delete confirmation identifies the table by name

Every delete-table confirmation dialog — the catalog list's row delete action and the detail view's **Delete table** action — SHALL show the target table's name as its own labeled row in the dialog, in addition to the standard warning copy, so the two surfaces present identical confirmation content.

#### Scenario: Catalog delete confirmation shows the table name

- **WHEN** the user activates a catalog row's delete action
- **THEN** the confirmation dialog shows a Name row with that table's name

#### Scenario: Detail delete confirmation shows the table name

- **WHEN** the user activates the detail view's Delete table action
- **THEN** the confirmation dialog shows a Name row with that table's name, matching the catalog's confirmation content

### Requirement: System-owned tables are read-only

The catalog and detail views SHALL reflect the table's server-provided `system` flag. System-owned tables are seeded server-side and reject every modifying request (`409 table_is_system`), so the UI SHALL NOT offer modify actions for them: in the catalog the row's delete action SHALL be hidden and a System indicator SHALL be shown; in the detail view the delete-table / add-column actions and the column details panel and trash button SHALL be suppressed, replaced by a read-only indicator. System tables SHALL remain fully viewable and navigable, including their column display names and descriptions.

The **read-side** controls are the exception, because the service accepts read grants and row policies on a system table, which carries the shared data a policy most often narrows: a user who can manage access SHALL still be offered the Access tab on an `ACTIVE` system table, where **Get**, **Read**, the sensitive clearance, row limits and column limits are editable and **Write** and **Modify** are locked with the reason (see "Role drawer edits one role's entry").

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
- **AND** its drawer allows **Read**, the sensitive switch and a row limit and locks **Write** and **Modify**

### Requirement: Analytics table role capability model

The system SHALL expose, on `AppContext`, the capability inputs for Analytics tables: `isFullAdmin`
(true when the caller's access resolves to full: authentication is disabled, org units are off, or Core reports
`adminAccess` `FULL`), the existing `isReadOnlyAdmin`, and `isEnableAuth`. The `AnalyticsTable` model SHALL
carry an optional
`permissions` object supplied by the data-access service, with the boolean flags `get`, `read`,
`sensitive`, `write`, `modify`, `grant`, `rows_restricted` and `columns_restricted`: the calling identity's
effective per-table privileges, whether it may manage the table's access, and whether a row policy or a column
policy confines it. A hook `useAnalyticsTablePermissions(table?)` (`src/hooks/`) SHALL
derive:

- `canCreate` SHALL equal `isFullAdmin`.
- `canDelete` SHALL equal `isFullAdmin && !table.system`.
- `canManageRoles` SHALL equal `table.permissions.grant` when present, otherwise `!isEnableAuth`. The service reports `grant` for a system table and for an enrichment as for any table, because both accept access entries.
- `canWrite` SHALL equal `table.permissions.write` when present, otherwise `!isEnableAuth`.
- `canModify` SHALL equal `table.permissions.modify` when present, otherwise `!isEnableAuth`.
- `canChangeSensitive` SHALL equal `canModify && table.permissions.sensitive` when `sensitive` is present, otherwise `!isEnableAuth`.
- `isRowsRestricted` SHALL equal `table.permissions.rows_restricted` when present, otherwise `false`.
- `isColumnsRestricted` SHALL equal `table.permissions.columns_restricted` when present, otherwise `false`.

#### Scenario: Full admin can act on a non-system table

- **WHEN** authentication is enabled, Core reports `adminAccess` `FULL`, and a non-system table reports
  `permissions {write:true, modify:true, sensitive:true, grant:true}`
- **THEN** `canCreate`, `canDelete`, `canManageRoles`, `canWrite`, `canModify`, and `canChangeSensitive` are all `true`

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

#### Scenario: Modify without the clearance cannot change sensitivity

- **WHEN** a table reports `permissions {modify:true, sensitive:false}`
- **THEN** `canModify` is `true` and `canChangeSensitive` is `false`

#### Scenario: Missing permissions default safely

- **WHEN** a table omits `permissions` and authentication is enabled
- **THEN** `canWrite`, `canModify`, `canChangeSensitive` and `canManageRoles` are `false` and `isRowsRestricted` and `isColumnsRestricted` are `false`; **AND WHEN** authentication is disabled the first four are `true` and the two restriction flags stay `false`

### Requirement: Tables catalog gates catalog-level actions to full admins

The Tables catalog view (`components/Analytics/Tables/TablesView.tsx`) SHALL render the **Create** button and the per-row Delete action only when the user is `FULL_ADMIN` (`canCreate` / `canDelete`). The existing per-row rule keeping Delete unavailable for system tables SHALL be preserved. Read paths (listing and opening tables, including the row's open-in-new-tab entry) SHALL be unaffected.

#### Scenario: Full admin sees catalog actions

- **WHEN** the catalog renders for a `FULL_ADMIN`
- **THEN** the Create button and the row Delete action are present

#### Scenario: Non-admin sees a read-only catalog

- **WHEN** the catalog renders for a user who is not `FULL_ADMIN` (auth enabled)
- **THEN** neither the Create button nor the row Delete action is rendered
- **AND** the row's open-in-new-tab entry is still offered

### Requirement: Table schema keys are explained where they are chosen and where they are read

Every physical-key field of a table SHALL carry an info affordance on its label, on both surfaces that
present it: the schema-definition surface of a `PENDING`/`FAILED` table, and the read-only
schema-metadata summary of an `ACTIVE` table. The fields are **Ordering key**, **Partition column**,
**Granularity**, **Identity column** and **Version column** for a source, and **Grain key** for an
enrichment.

Each hint SHALL lead with what the choice gives the reader, and SHALL state its restrictions after
that, in language that does not require knowledge of the storage engine: no engine, part, granule, or
SQL-clause vocabulary. Each hint SHALL carry at least the following, and SHALL NOT contradict it:

| Field | The hint SHALL state |
| --- | --- |
| Ordering key | Rows are stored in this order, and filtering or sorting by the key's leading columns reads only part of the table; the most-filtered columns belong first; eligible columns are non-empty and neither Object nor Map |
| Partition column | Rows are grouped into time chunks and a query filtered on this column skips the chunks it does not cover; most tables need no partition; only non-empty Date and Timestamp columns are eligible |
| Granularity | How much time one chunk covers, and that too many small chunks read slower rather than faster |
| Identity column | With Version column, it lets pipelines read the table in batches without handling a row twice; the value must differ in every row, uniqueness is not validated, and repeated values cause skipped rows; eligible columns are non-empty, not sensitive and not Array, Object or Map |
| Version column | It is how a pipeline tells which rows are new since its last pass; the value is expected at write time and must never move backwards, is not validated, and a backdated value causes missed rows; eligible columns are non-empty, non-sensitive Timestamp columns |
| Grain key | It links this table to its source table, a row attaches to every source row carrying the same value, and only one row is kept per value — a repeated key replaces the previous row; Object and Map columns are not eligible |

On the schema-definition surface the key fields SHALL be grouped under a **Keys** sub-header carrying a
single note stating that the group defines how the table is stored and read, and that the selected values can no
longer be edited after publishing. The note SHALL lead with a warning marker that is hidden from assistive
technology, since the sentence carries the meaning. That statement SHALL appear only in the group note, and SHALL
NOT be repeated in the individual hints.
The `ACTIVE` summary SHALL NOT carry the note — its values are already read-only.

The info affordance SHALL be a focusable control whose accessible name is the hint text, so the hint is
reachable by keyboard and addressable by assistive technology; the icon inside it SHALL NOT contribute a
competing name. A non-focusable icon SHALL NOT be used for this purpose anywhere on either surface.

#### Scenario: Every key field on the draft surface is explained

- **WHEN** a `PENDING` **source** table's schema-definition surface renders with a partition column
  chosen
- **THEN** the Ordering key, Partition column, Granularity, Identity column, and Version column labels
  each carry an info affordance
- **AND** a `PENDING` **enrichment** table's surface carries one on its Grain key label

#### Scenario: The one-time nature of the keys is stated once

- **WHEN** a `PENDING` table's schema-definition surface renders
- **THEN** its key fields appear under a Keys sub-header whose note states that the selected values can no
  longer be edited after publishing
- **AND** no individual key hint repeats that statement

#### Scenario: An active table's key summary carries the same explanations

- **WHEN** an `ACTIVE` source table with an ordering key, a partition, and a scan-metadata pair renders
- **THEN** each summarized key's label carries the same info affordance as the draft surface
- **AND** an `ACTIVE` enrichment table's grain key label carries its own
- **AND** neither summary shows the Keys group note

#### Scenario: A hint is reachable by keyboard and named for assistive technology

- **WHEN** a key field's info affordance renders on either surface
- **THEN** it is a control that can be focused by keyboard, and its accessible name is the hint text

#### Scenario: Key hints state which columns are eligible

- **WHEN** the Ordering key, Partition column or Grain key hint renders
- **THEN** the Ordering key hint states that eligible columns are non-empty and neither Object nor Map
- **AND** the Partition column hint states that only non-empty Date and Timestamp columns are eligible
- **AND** the Grain key hint states that Object and Map columns are not eligible

### Requirement: Public Analytics endpoints are surfaced to the table detail page

The system SHALL expose two optional environment variables carrying the endpoints an external client would call: `ANALYTICS_PUBLIC_URL` for the REST surface and `ANALYTICS_FLIGHT_SQL_PUBLIC_URL` for the Arrow Flight SQL surface. Both SHALL be read server-side in the table detail page (`app/[lang]/tables/[id]/page.tsx`) and passed to the detail view; neither SHALL be added to the `FeatureFlags` object, which carries booleans consumed app-wide. When a variable is unset or blank the detail view SHALL receive an empty value for it.

The Flight endpoint SHALL NOT be derived from the REST one. They are unrelated addresses — a different scheme, a separately exposed port, and commonly a different host — so deriving one from the other would produce a confidently wrong endpoint rather than an obviously unset one.

#### Scenario: Configured endpoints reach the view

- **WHEN** `ANALYTICS_PUBLIC_URL` and `ANALYTICS_FLIGHT_SQL_PUBLIC_URL` are set and the table detail page renders
- **THEN** the detail view receives both values

#### Scenario: An unset endpoint yields a blank value

- **WHEN** either variable is not set
- **THEN** the detail view receives an empty value for it rather than `undefined` leaking into a snippet

#### Scenario: Each endpoint is independent

- **WHEN** only `ANALYTICS_PUBLIC_URL` is set
- **THEN** the REST snippets carry that endpoint and the Flight snippets still carry their own placeholder

### Requirement: Table detail Connect panel

The Table detail page SHALL offer a **Connect** header action, shown only while the table is `ACTIVE`, and otherwise regardless of the viewer's per-table `write`/`modify` permissions. It SHALL be offered for a table of type **source**, and for a table of type **enrichment** whose payload names a source table: an enrichment is not queryable under its own name, but its columns are readable as table-qualified fields on its source table, and its detail page is the one place a reader is shown how. An enrichment whose payload names no source table SHALL offer no Connect action, since no runnable query can be generated for it. It SHALL NOT be shown for a `PENDING` or `FAILED` table, which has no materialized table to connect to. **Connect** SHALL be the header's primary action, so an `ACTIVE` table always presents exactly one primary action whatever the viewer's permissions are.

Activating **Connect** SHALL open a right-side overlay panel titled `Connect to <table name>`, dismissible by its close control, by the `Escape` key, and by activating the backdrop. The panel SHALL overlay the page rather than reflow it, and SHALL occupy the full viewport width below the layout's tablet breakpoint.

The panel SHALL be a modal dialog for assistive technology: it SHALL carry a dialog role and modal state with an accessible name matching its title, SHALL move focus into the panel on open, SHALL confine `Tab` cycling to the panel while open, and SHALL return focus to the **Connect** button on close.

The panel body SHALL be organised by **task, not by technology**: for a table a client can write, two tabs — **Write data** and **Read data** — with **Write data** selected by default from every entry point. Writing and reading are done by different people and carry different authorization, so each tab SHALL carry its own authorization statement and its own language examples, and neither SHALL require reading the other.

For a **system** table and for an **enrichment** table the panel SHALL offer the read path only: no **Write data** tab, no write snippets, and no write-role list. It SHALL state which reason applies. A system table is fed out of band and its row endpoint refuses every write regardless of any access list, so a write tab would teach a path that cannot succeed. An enrichment's rows are produced by the enrichment process, which is the same reason this UI offers no hand-written insert for one. In neither case SHALL the panel request the table's access lists, which cannot authorize anything there.

The API-key instruction SHALL be shown once at the top of the panel rather than duplicated inside each tab, and SHALL state that every example the panel shows takes the same key. It SHALL NOT be phrased in terms of the two tabs, since the read-only variants render no tabs at all.

That shared block SHALL carry the key **and nothing else**. An endpoint belongs to the surface that reads it: the REST base URL SHALL be shown as its own setup block above **each** REST example — Python and `curl` alike — and the Flight endpoint above the Flight example, so no example asks the reader to set a variable it never uses, and none asks them to find a variable it does. The Python examples SHALL additionally keep their endpoint default inline, so a copied script still runs when the export is skipped; `curl`, which can carry no default, depends on it.

The **Write data** tab SHALL cover posting rows to this table in Python (standard library only) and as a `curl` command. The **Read data** tab SHALL cover querying this table in Python, as a `curl` command, and over Arrow Flight SQL with pandas and the ADBC driver. Flight SQL SHALL appear only under Read, because that endpoint rejects write statements, and the panel SHALL say so. For Flight SQL the panel SHALL state that it needs its own Python packages.

Each code block SHALL offer a copy action that places that block's exact text on the clipboard and announces the result to assistive technology.

The panel assumes the deployment has API-key authentication and the Flight endpoint enabled. Both are backend configuration this application cannot read; the panel SHALL neither detect nor caveat either.

#### Scenario: Connect is offered on an active table

- **WHEN** the detail view renders an `ACTIVE` table
- **THEN** a **Connect** header action is present, rendered as the header's primary action

#### Scenario: An enrichment table offers Connect with the read path only

- **WHEN** the panel opens for an `ACTIVE` enrichment table
- **THEN** no **Write data** tab, write snippet, or write-role list is present, and the read path is shown with a statement of why it is the only one
- **AND** no request is made for the table's access lists

#### Scenario: An enrichment table offers no Connect action

- **WHEN** the detail view renders an `ACTIVE` enrichment table whose payload names no source table, the only case in which no runnable query can be generated for it
- **THEN** no **Connect** action is present
- **AND** the schema and catalog actions its permissions allow are still present

#### Scenario: Connect is not offered before materialization

- **WHEN** the detail view renders a `PENDING` or `FAILED` table
- **THEN** no **Connect** action is present

#### Scenario: Connect is offered to a viewer with no write or modify permission

- **WHEN** an `ACTIVE` table reports `permissions {write:false, modify:false}`
- **THEN** the **Connect** action is still present, even though no **Add column** action is

#### Scenario: Opening the panel

- **WHEN** the user activates **Connect** on a source table a client can write
- **THEN** a side panel titled `Connect to <table name>` opens with the **Write data** and **Read data** tabs, and **Write data** is the selected tab

#### Scenario: The panel takes and returns focus

- **WHEN** the panel opens
- **THEN** focus moves into the panel and `Tab` cycles within it
- **AND WHEN** the panel is closed by any of its dismissal routes
- **THEN** focus returns to the **Connect** button

#### Scenario: A system table offers the read path only

- **WHEN** the panel opens for a `system` table
- **THEN** no **Write data** tab, write snippet, or write-role list is present, and the read path is shown with a statement of why it is the only one
- **AND** no request is made for the table's access lists

#### Scenario: Each tab carries only its own authorization

- **WHEN** the **Write data** tab renders
- **THEN** it names the roles a key must carry to write to this table, and states no read-access rule
- **AND WHEN** the **Read data** tab renders
- **THEN** it states that reading is not scoped per table, and names no write role

#### Scenario: Flight SQL appears only under Read

- **WHEN** the **Read data** tab renders
- **THEN** a Flight SQL example is present, with a statement that the endpoint rejects write statements
- **AND WHEN** the **Write data** tab renders
- **THEN** no Flight SQL example is present

#### Scenario: Dismissing the panel

- **WHEN** the panel is open and the user activates its close control, presses `Escape`, or activates the backdrop
- **THEN** the panel closes and the detail page is unchanged

#### Scenario: Copying a snippet

- **WHEN** the user activates a code block's copy action
- **THEN** that block's exact text is placed on the clipboard and a success notification is shown

### Requirement: Connect panel snippets are generated from the table schema

Every snippet the Connect panel renders SHALL be generated from the table currently being viewed, so that a copied snippet runs against that table without editing. Snippets SHALL be derived from the table's declared columns; a column whose physical name begins with `_` SHALL be omitted, because the platform sets those and a row naming one is rejected. The exclusion SHALL hold for the read projection as well as the write snippets, so no part of the panel names a platform column.

**Write snippets** SHALL key each row field by the column's **physical source name**, which is what the row-insert endpoint accepts. The panel SHALL NOT explain that identifier or contrast it with the exposed name: the two are equal on every table this application can produce — its column editor fills both from one input, and a rename sets both — so the distinction is invisible here and naming it would teach a concept the reader cannot act on.

Each field's value SHALL be a mock literal of the column's declared type, chosen so the row is valid input:

- `uuid` — a well-formed UUID literal
- `string` — a quoted example string
- `integer` / `long` — a whole number
- `decimal` — a **quoted** numeric string, so the digits reach the store exactly rather than through a JSON float
- `boolean` — a boolean literal in the snippet's own syntax (`True` in Python, `true` in JSON and shell)
- `date` — a `YYYY-MM-DD` literal
- `timestamp` — an ISO-8601 literal with a `T` separator and an explicit zone (`2026-01-15T10:00:00.000Z`), the only form the insert path accepts; a space separator, a missing zone, a bare date, or an epoch number is rejected with `422 validation_error`
- `object` — an empty object literal
- `map` — an object literal with one string key mapped to a string value (`{"key": "value"}`), so the snippet shows the bag's shape; a non-string value is not a map entry
- `array` — a literal array of two values shaped by the column's `element_type`
- `enum` — **one of the column's own declared values** (its first), never a generic example string: the domain is closed and the server itself refuses a value outside it, so a placeholder literal is a row the reader cannot insert

A nullable column SHALL still receive a value rather than a null, so the snippet stays a working example.

**Read snippets** SHALL carry an explicit `LIMIT` no greater than the REST maximum, and SHALL project a **key subset** of the table rather than every column, so the example teaches the shape of a query instead of the width of the table:

- For a **source** table the projection SHALL be the table's **ordering-key columns** — the set a reader filters, sorts, and joins on — less any entry naming a `_`-prefixed platform column. `ordering_key` reports **physical source names**, while the query surface binds a `SELECT` list against the **exposed** name each column is published under, so each entry SHALL be matched to its declared column by source name and projected by that column's exposed name. The two spellings are equal on every table this application creates; on a table created through the API with a differing pair, projecting the physical name is an unknown-column error. An entry no declared column matches SHALL be projected as reported, since nothing better is known about it.
- For an **enrichment** table the query SHALL read `FROM` the enrichment's **source table**, never from the enrichment's own name, since an enrichment is not queryable under its own name. Its projection SHALL be the enrichment's **grain key**, which is a column of that source table, together with one of the enrichment's own columns — the first declared column whose physical name does not begin with `_`. The enrichment's column SHALL be addressed as `"<enrichment>.<column>"`, quoted as a **single** identifier with the dot inside it: the service exposes an enrichment column on the source table under a name that literally contains a dot, and quoting it as two identifiers (`"<enrichment>"."<column>"`) is rejected with `Table '<enrichment>' not found`.
- Every projected column SHALL be quoted, not only the enrichment column that has to be, so that one `SELECT` list does not mix quoted and bare names for no reason a reader can see.
- Where the rules above yield no column at all — a table declaring no ordering key or one naming only platform columns, an enrichment with neither a grain key nor a non-platform column — the projection SHALL be `*`, so no snippet is ever generated with an empty projection.

The **Read data** tab SHALL state that its snippet projects a subset and that any of the table's columns may be selected, so the shortened projection is not read as a restriction. That statement SHALL be shown **only when the snippet actually names columns** — where the rules above fell back to `*` it SHALL be omitted, since it would describe a projection the reader is not looking at. For an **enrichment** it SHALL additionally state that the query reads through the table it enriches, that every column of the enrichment is reachable as `"<enrichment>.<column>"`, and that any column of the source table may be selected in the same query. That statement SHALL **name** the source table rather than referring to it by a pronoun: two tables are in play, so "that table" resolves against either.

Snippets SHALL read each endpoint from an environment variable whose default is the corresponding configured public endpoint: `DIAL_ANALYTICS_BASE_URL` for the REST surfaces and `DIAL_ANALYTICS_FLIGHT_SQL_URL` for Flight SQL, with the key in `DIAL_API_KEY`. When an endpoint is not configured its default SHALL be a visible placeholder — `<analytics-base-url>` and `grpc://<analytics-host>:32010` respectively — and the panel SHALL show a note to replace it, positioned with **every** export block that carries it — the REST endpoint's export block is repeated above each REST example, and `curl` cannot carry an inline default the way the Python examples can, so a reader working from any one of them SHALL be told the value is a placeholder.

Every name a snippet asks the reader to set SHALL be one the product uses publicly. The analytics service's internal name SHALL NOT appear in any snippet, placeholder, or panel string — a reader configuring a client has no way to connect it to anything they were given.

A table with no declared columns SHALL still render every tab, with the write snippet carrying an empty row rather than failing to render.

**The panel's format guidance SHALL be generated from the schema, exactly as its snippets are, and SHALL name this table's own columns rather than the types they happen to have.** For each declared column whose type carries a value-format rule — a timestamp's representation, a decimal's quoting, an array's element shape, a map's string-to-string entries — the panel SHALL state the rule against the column's name, listing the columns of that type when there is more than one. A rule no declared column's type uses SHALL be omitted entirely, so a table of strings and integers shows no format guidance.

The timestamp entry SHALL state the write format — ISO-8601 with `Z` or an explicit offset — **and** that it is the same form queries return, so a value read back can be written unchanged.

Rules that are not per-column SHALL be stated separately from the per-column list. These are the write batch maximum (10 000 rows per request) and, on the Read tab, the row limits below.

The Read tab SHALL state the row limits per surface, because they differ in kind and not only in value:

- **REST** (`/v1/queries/execute-sql`) — a query with no `LIMIT` runs with a default of 100; an explicit `LIMIT` above 1 000 is **rejected**, not reduced.
- **Flight SQL** — an oversized `LIMIT` is **clamped** to the endpoint's cap, never rejected; a query whose result exceeds that cap fails outright and returns no partial page. The cap is deployment-configured, so the panel SHALL describe it rather than printing a number.

After the write snippets — not before them, since the generated snippet already satisfies the rules above — the panel SHALL surface the likeliest rejections, phrased as the message the caller sees and what to change: an unknown column, a missing or null value in a non-nullable column, and an authorization failure. The authorization failure SHALL be stated as the `403 forbidden` the backend actually returns, never as "not authorized". The non-nullable rejection (`422`, "column '<col>' is not nullable and must be present with a non-null value") SHALL name this table's non-nullable, non-platform columns, and SHALL be omitted when the table has none. The unknown-column rejection SHALL be presented as one message covering both a mistaken display name and a `_`-prefixed platform column, because the backend does not distinguish them.

#### Scenario: Write snippets key by the physical source name

- **WHEN** the user opens the Connect panel
- **THEN** each write snippet's row fields are keyed by the columns' physical source names

#### Scenario: The panel teaches no second column identifier

- **WHEN** any part of the panel renders
- **THEN** it contains no explanation of, or contrast between, the physical and exposed column identifiers

#### Scenario: Read snippets project the ordering key

- **WHEN** the panel opens for a source table declaring columns `event_id`, `request_time`, and `total` with an ordering key of `event_id, request_time`
- **THEN** every read snippet — Python, `curl`, and Flight SQL — queries `SELECT "event_id", "request_time" FROM <table> LIMIT <limit>`, and `total` appears in none of them

#### Scenario: A platform column named by the ordering key is not projected

- **WHEN** a source table's ordering key names a `_`-prefixed platform column such as `_ingested_at` alongside an ordinary column
- **THEN** the read snippets project only the ordinary column

#### Scenario: A table with no usable ordering key projects everything

- **WHEN** the panel opens for a source table whose payload declares no ordering key, or one naming only `_`-prefixed platform columns
- **THEN** the read snippets query `SELECT * FROM <table> LIMIT <limit>`

#### Scenario: An enrichment reads from its source table

- **WHEN** the panel opens for an enrichment named `widget_scores` over source table `widget_events`, with grain key `event_id` and first declared column `score`
- **THEN** every read snippet queries `SELECT "event_id", "widget_scores.score" FROM widget_events LIMIT <limit>`
- **AND** no snippet queries `FROM widget_scores`

#### Scenario: The enrichment read tab states the qualified form

- **WHEN** the **Read data** tab renders for an enrichment
- **THEN** it names the source table the query reads through, states that every column of the enrichment is reachable there as `"<enrichment>.<column>"` quoted as one name, and states that any column of the source table may be selected in the same query

#### Scenario: The read tab states that the projection is a subset

- **WHEN** the **Read data** tab renders
- **THEN** it states that any of the table's columns may be selected, so the snippet's projection is not read as a restriction

#### Scenario: Timestamp columns use the insert format

- **WHEN** a table has a `timestamp` column
- **THEN** its value in the write snippets is the ISO-8601 literal `2026-01-15T10:00:00.000Z`
- **AND** the format guidance states that this is the same form queries return

#### Scenario: Non-nullable columns are named as required

- **WHEN** a writable table declares non-nullable columns
- **THEN** the rejection guidance names each of them as required with a non-null value in every row
- **AND** when every column is nullable, no such rejection is shown

#### Scenario: Decimal columns are quoted

- **WHEN** a table has a `decimal` column
- **THEN** its value in the write snippets is a quoted numeric string

#### Scenario: Array columns are shaped by their element type

- **WHEN** a table has an `array` column whose `element_type` is `string`
- **THEN** its value in the write snippets is an array of quoted strings, and an `array` of `long` yields an array of whole numbers

#### Scenario: Map columns are shown as a string-to-string object

- **WHEN** a table has a `map` column `attributes`
- **THEN** its value in the write snippets is an object with one string key and one string value, in each snippet's own syntax
- **AND** the format guidance states, against `attributes`, that its value is an object whose keys and values are all strings

#### Scenario: Format guidance names columns, not types

- **WHEN** a table has a `decimal` column named `score` and a `timestamp` column named `recorded_at`
- **THEN** the format guidance states the quoting rule against `score` and the representation rule against `recorded_at`, naming neither type

#### Scenario: Several columns share a rule

- **WHEN** a table has two `timestamp` columns
- **THEN** the representation rule is stated once, naming both columns

#### Scenario: Irrelevant rules are omitted

- **WHEN** a table declares no `decimal`, `timestamp`, `date`, `array`, or `map` column
- **THEN** the panel shows no per-column format guidance

#### Scenario: Row limits are stated per surface

- **WHEN** the **Read data** tab renders
- **THEN** it states that a REST query without a limit runs with a default of 100 and that an explicit limit above 1 000 is rejected
- **AND** it states that Flight SQL clamps an oversized limit rather than rejecting it, and fails without a partial page when a result exceeds its cap

#### Scenario: Platform columns are omitted

- **WHEN** a table has a column whose physical name begins with `_`
- **THEN** that column appears in no snippet

#### Scenario: Endpoint defaults to the configured public URL

- **WHEN** a public Analytics endpoint is configured and the user opens the panel
- **THEN** the snippets default `DIAL_ANALYTICS_BASE_URL` to that endpoint

#### Scenario: Flight endpoint falls back to its own placeholder

- **WHEN** no public Flight endpoint is configured
- **THEN** the Flight snippets default `DIAL_ANALYTICS_FLIGHT_SQL_URL` to a `grpc://` placeholder, never to the REST endpoint, and the Read tab shows a note to replace it

#### Scenario: Endpoint falls back to a placeholder

- **WHEN** no public Analytics endpoint is configured
- **THEN** the snippets default `DIAL_ANALYTICS_BASE_URL` to `<analytics-base-url>` and the panel shows a note to replace it above every REST example, on both tabs — each `DIAL_ANALYTICS_BASE_URL` export block carries its own copy of the note

#### Scenario: The subset note is omitted over a wildcard projection

- **WHEN** the read snippets fall back to `SELECT *` — the table declares no ordering key, or names only platform columns
- **THEN** the Read tab omits the note about projecting a few columns, rather than stating it over a projection that selects every column

#### Scenario: The ordering key is projected by exposed name

- **WHEN** a source table's `ordering_key` names a column whose physical source name differs from its exposed name
- **THEN** the read snippets project that column's exposed name, which is the spelling the query surface binds

#### Scenario: The shared block carries only the key

- **WHEN** the panel renders
- **THEN** the block above the tabs exports `DIAL_API_KEY` and no endpoint variable
- **AND** the Flight SQL example, which needs the key but not the REST endpoint, sets no `DIAL_ANALYTICS_BASE_URL`
- **AND** each REST example is preceded by its own `DIAL_ANALYTICS_BASE_URL` export block

#### Scenario: A table with no columns still renders

- **WHEN** the user opens the Connect panel for an `ACTIVE` table that declares no columns
- **THEN** every tab renders and the write snippet carries an empty row

#### Scenario: Rejections are shown after the snippets

- **WHEN** the **Write data** tab renders
- **THEN** the unknown-column and authorization rejections appear below the write snippets, each naming the message the caller would see

#### Scenario: An enum column's write snippet uses one of its declared values

- **WHEN** the Connect panel renders the write snippet for a table declaring an enum column whose values are
  `pending`, `running`, `failed`
- **THEN** that column's field in the generated row carries `pending`
- **AND** it does not carry a generic example string

### Requirement: Connect panel states the authentication and role contract

The panel SHALL instruct the user to supply a DIAL API key through a `DIAL_API_KEY` environment variable rather than pasting it into the script. Every surface the panel shows takes the same key in the same `Api-Key` header; the Flight SQL client sends it as a gRPC call header, which is why its driver option carries the lower-cased name. The panel SHALL NOT render, echo, or offer to generate an actual key; the value in every snippet SHALL be a placeholder.

The panel SHALL read this table's access lists when it opens. The **Write data** tab SHALL render the `write` role names as the roles a key must carry to write rows to this table. These are the only role names the panel SHALL render.

The panel SHALL NOT name the analytics backend's application roles. Those are derived by that service from a provider-role mapping this application cannot read, they are not names an operator can attach to a key, and the similarly named role this application holds is a different service's notion of the same word. Where the panel must refer to that level of access it SHALL do so descriptively.

For the same reason the panel SHALL NOT present the current viewer's own per-table permissions as a statement about the key the snippets will use: `permissions` describes this console session, while the snippets run under a key the user supplies.

The **Write data** tab SHALL state that a key with administrator access can write to this table regardless of the list, together with the note that a role scoped to this table is the better choice for a job that only appends rows. It SHALL offer no step or instruction for obtaining such a key. Where the panel points at role management it SHALL attribute it to a full administrator rather than implying an on-screen control, since the header's **Manage access** action renders only for full admins on non-system tables. The panel SHALL offer no access-management control of its own; the header already carries one for those who can use it.

When the `write` list is empty the panel SHALL say so and name the consequence — that as configured, only a key with administrator access can write to this table.

The **Read data** tab SHALL state that read access is not scoped per table: a key able to query this table can query the whole catalog, and no per-table read-only role exists.

While the access request is in flight the panel SHALL show a loading state in place of the role list, and SHALL render every other part of the panel immediately. When the request fails — including the `403` returned to a caller holding neither application role — the panel SHALL omit the role list, keep every other part rendered, and SHALL NOT surface an error notification. Because that failure hides the role names from exactly the reader who cannot yet write, the panel SHALL NOT be described as guaranteeing that reader an answer.

#### Scenario: Write roles are listed

- **WHEN** the panel opens for a table whose `write` access list contains `analytics-writer`
- **THEN** the **Write data** tab lists `analytics-writer` as a role a key must carry to write to this table

#### Scenario: No internal service name is exposed

- **WHEN** any snippet, placeholder, or panel string renders
- **THEN** none of them contains the analytics service's internal name

#### Scenario: No application-role constant is rendered

- **WHEN** any part of the panel renders
- **THEN** neither `FULL_ADMIN` nor `READ_ONLY_ADMIN` appears in it, and the only role names shown are those returned by the table's access lists

#### Scenario: Administrator access is a caution, not an option

- **WHEN** the **Write data** tab renders
- **THEN** it states that a key with administrator access can write to this table regardless of the list, and that a scoped role is the better choice for a job that only appends rows
- **AND** it offers no step or instruction for obtaining such a key

#### Scenario: Role management is attributed, not pointed at

- **WHEN** the panel refers to granting a role
- **THEN** it attributes that to a full administrator rather than directing the reader to a control that may not be rendered for them

#### Scenario: Read scope is stated on the Read tab

- **WHEN** the **Read data** tab renders
- **THEN** it states that a key able to query this table can query the whole catalog, and that no per-table read-only role exists

#### Scenario: Empty write list names its consequence

- **WHEN** the panel opens for a table whose `write` access list is empty
- **THEN** the **Write data** tab states that as configured, only a key with administrator access can write to this table
- **AND** it does not present using such a key as the resolution

#### Scenario: Access is loading

- **WHEN** the access request has not yet resolved
- **THEN** the role list shows a loading state and every other part of the panel is already rendered

#### Scenario: Access is unreadable

- **WHEN** the request for the table's access lists fails
- **THEN** the role list is omitted, no error notification is shown, and the tabs and snippets still render

#### Scenario: No key is ever rendered

- **WHEN** any tab renders
- **THEN** the API key in every snippet is a placeholder, and the panel offers no way to reveal or generate a real key

#### Scenario: The panel offers no access-management control

- **WHEN** the panel renders for a viewer who can manage roles
- **THEN** it contains no control that opens the table's access management surface

### Requirement: Entity schema responses are cached per caller role

An entity's schema describes the shape of a table rather than its contents: it changes when the table's
schema is patched, not when rows arrive. Re-fetching it on every page load spends a request on an answer that
did not change. The system SHALL therefore serve the `conversations` entity schema from a cache rather than
querying the analytics service on each page load.

The cache key SHALL include the caller's role, not the entity name alone. The service filters `sensitive`
columns from the schema by the caller's role, so one entity has more than one correct answer: a key that
ignores the role would either disclose to a caller field names their role withholds, or withhold from a
caller field names their role permits. A cached entry SHALL NOT be served to a caller whose role differs from
the one it was resolved under.

A cached entry SHALL expire after a bounded lifetime. The schema is stable, not immutable — a table schema
patch changes it — so an entry that never expires would pin the view to a field set the entity no longer has.

A cache miss, an expired entry, or a failed lookup SHALL fall through to the service exactly as an uncached
fetch does, and a fetch failure SHALL NOT be cached: a failure is a statement about one request, not about
the schema, and caching it would extend one outage over the entry's whole lifetime.

#### Scenario: A repeated load does not re-query the schema

- **WHEN** the sessions page is loaded twice in succession by the same caller within the entry's lifetime
- **THEN** the entity schema is fetched from the analytics service once
- **AND** the second load renders the same column catalog as the first

#### Scenario: A different role does not read another role's entry

- **WHEN** a caller whose role withholds sensitive columns loads the page after a caller whose role permits them
- **THEN** the schema served to the second caller is the one their own role resolves
- **AND** it does not offer a column their role withholds

#### Scenario: An expired entry is re-resolved

- **WHEN** the page is loaded after the cached entry's lifetime has elapsed
- **THEN** the schema is fetched from the analytics service again
- **AND** a field added to the entity since the entry was cached is offered in the catalog

#### Scenario: A failed schema fetch is not cached

- **WHEN** a schema fetch fails and the page is loaded again
- **THEN** the schema is fetched from the analytics service again rather than the failure being replayed

### Requirement: Table Audit tab lists the table's own and its columns' activities

The global Activity Audit page's own `Analytics` view — the third option in its `View` selector, its
fetcher, its rollback absence, and how one of its rows resolves and renders on the audit detail page —
is specified by the `activity-audit-analytics-view` capability. This requirement covers only the tab
on the table detail view.

The **Audit** tab SHALL render the shared entity audit surface with the Activities list as its only
sub-tab — no Dashboard, Traces, or Conversations sub-tab, which report DIAL request telemetry keyed
by a deployment name and have no meaning for a catalog table — and with no view-type selector.

The list SHALL be sourced from the analytics backend (`POST /v1/activities` at
`DIAL_ANALYTICS_API_URL`) and SHALL be narrowed to the table being viewed **and its columns**. The
request SHALL carry a `resourceType` filter with the `in` operator and the value `Table,TableColumn`,
and a `resourceId` filter with the `co` operator and the table's name. Because `co` is a substring
match and the analytics backend names a column activity `<table>:<column>`, rows SHALL be narrowed
client-side to those whose `resourceId` is exactly the table's name or begins with the table's name
followed by `:`; a row belonging to any other table SHALL NOT be displayed.

Because the list carries two resource types, the grid SHALL show the `Resource type` and
`Resource identifier` columns, so a column activity states which column it refers to. Rows SHALL be
listed flat, newest first, with no row-expander column.

The tab renders the same `Analytics` view as the global page, so the suppression of a deleted table's
child column activities (`activity-audit-analytics-view`, *A child activity of a deleted table is not
listed*) applies here too. It is inert in practice — a deleted table has no detail view from which to
open this tab — and it never touches a column dropped from the table being viewed, whose parent is a
`Table` `Update`.

The tab SHALL offer the same time-period filter `EntityAudit` already renders for other entities,
initialized to the default period, and changing it SHALL re-request the list for the new range. The
row action menu SHALL offer `Open in a new tab` and SHALL NOT offer `Rollback` — the analytics backend
exposes no endpoint that writes an audit record, revision, or snapshot. A failed request SHALL leave
the grid in its existing error/empty state and SHALL NOT raise a toast notification; this surface is
read-only and performs no action a success or error notification would describe.

#### Scenario: Request is narrowed to the table and its columns

- **WHEN** the Audit tab is opened on the table named `conversations` and the grid requests its first
  row block
- **THEN** the analytics activity feed is requested with a `resourceType` filter
  `{ operator: "in", value: "Table,TableColumn" }` and a `resourceId` filter
  `{ operator: "co", value: "conversations" }`
- **AND** the request is not sent to the admin backend or the deployment-manager backend

#### Scenario: An activity belonging to a similarly named table is excluded

- **GIVEN** the Audit tab is open on the table named `orders`
- **AND** the feed response contains an activity with `resourceType: "TableColumn"` and
  `resourceId: "my_orders:total"`
- **WHEN** the grid renders the block
- **THEN** that row is not displayed
- **AND** a row with `resourceId: "orders"` and a row with `resourceId: "orders:total"` are both
  displayed

#### Scenario: A column activity states which column it refers to

- **GIVEN** the Audit tab is open on the table named `orders`
- **WHEN** the list contains an activity with `resourceType: "TableColumn"` and
  `resourceId: "orders:total"`
- **THEN** that row's `Resource type` cell reads the localized `Table column` label
- **AND** its `Resource identifier` cell reads `orders:total`

#### Scenario: Audit tab renders only the Activities sub-tab

- **WHEN** the user selects the `Audit` tab
- **THEN** the sub-tab rail lists `Activities` and nothing else
- **AND** no `Config / Deployments / Analytics` view-type dropdown is rendered

#### Scenario: Row click opens the global audit detail page

- **GIVEN** the Audit tab lists an activity whose `activityId` is `abc-123`
- **WHEN** the user clicks that row's Activity ID link
- **THEN** the browser opens `/activity-audit/abc-123` in a new tab, as the shared audit list already
  does for every other view
- **AND** no `/tables/{name}/{activityId}` URL is requested

#### Scenario: No rollback action is offered

- **WHEN** the user opens the row action menu on any row in the Audit tab
- **THEN** the menu offers `Open in a new tab`
- **AND** the menu does not offer `Rollback`

#### Scenario: Table with no recorded history

- **GIVEN** a table for which the analytics activity feed returns zero rows
- **WHEN** the user opens the Audit tab
- **THEN** the grid shows its existing empty state, with no error and no notification
- **AND** the tab remains usable and the user can navigate away normally

#### Scenario: Changing the time period re-requests the list

- **GIVEN** the Audit tab is open
- **WHEN** the user changes the time-period filter
- **THEN** the next request to the analytics activity feed carries the updated
  `epochTimestampMs` `ge` and `le` filters

### Requirement: Pasting another environment's table response into a draft document

Pasting the JSON body of `GET /v1/tables/{name}` copied from another environment SHALL yield a document usable as-is for Save on this table. The client SHALL derive the two request bodies from the **parsed document** rather than from the editor's text, and in doing so it SHALL:

- drop the members the service does not accept on a write and that a read response carries: `status`, `system`, `permissions`, `column_count`, `name`, `type`, `source_table`;
- unpack the nested read shape `grain: { grain_key, cardinality }` into the flat `grain_key` and `cardinality` members the schema body uses, omitting `cardinality` when the nested object does not carry it, and leaving a flat member already present in the document as the winner over the nested one;
- route `description` and `tag_order` to the metadata request;
- pass every other member through to the schema request untouched, including one this console does not otherwise read or write.

The editor's text SHALL NOT be rewritten in response to a paste or to any other accepted edit: the transformation above is applied to what is sent, so the author's text, cursor and whitespace are never rewritten under them.

#### Scenario: Read-only and identity members are dropped from the schema request

- **WHEN** the author pastes a read response carrying `status`, `system`, `permissions`, `column_count`, `name`, `type` and `source_table`, and saves
- **THEN** the schema request body carries none of those seven members

#### Scenario: A nested grain object is unpacked into flat members

- **WHEN** the pasted document is an enrichment table's and carries `grain: { grain_key, cardinality }`, and the author saves
- **THEN** the schema request body carries `grain_key` and `cardinality` as top-level members and no `grain` object

#### Scenario: An unrecognized member is passed through to the schema request

- **WHEN** the pasted document carries a member this console does not otherwise read or write
- **THEN** the schema request body carries that member exactly as pasted

#### Scenario: Pasting does not rewrite the editor's text

- **WHEN** the author pastes a read response into the editor
- **THEN** the editor keeps showing exactly the pasted text, including the members that will be dropped from the request

### Requirement: The displayed definition is copyable in one action

While the read-only JSON view of an `ACTIVE` table is shown, the header SHALL offer a copy control — a button with a copy icon and the text **Copy** — immediately before the JSON-editor toggle that opened the view, and no other table action (see "An ACTIVE table's definition can be read as a JSON document"), so the document can be taken without scrolling it. Its accessible name SHALL state that it copies, and that name SHALL be unchanged by a copy; the confirmation of the copy names the value. The control SHALL be shown **only while the document is** — it copies what is displayed, so it has no meaning when nothing is, and a permanent control in the header would offer to copy a document that is not on screen.

The read-only view itself SHALL carry no toolbar and no heading of its own: it is reached by a labelled toggle that names the surface, and the copy control travels with that toggle, so the whole body below the header is the document.

Activating the control SHALL place the **entire** document on the clipboard — the same text the read-only view displays, character for character including its indentation, whatever part of the document is scrolled into view and whatever the editor's own selection happens to be. The control SHALL be offered to every caller the view itself is offered to, including one the table reports `permissions {write: false, modify: false}` for.

A successful copy SHALL be confirmed by a notification raised through the console's notification container, which is itself a polite live region (`role="status"`, `aria-live="polite"`) distinct from the control's own accessible name, so the outcome is announced without the reader having to see a transient visual cue. The change SHALL introduce no new error path: a clipboard write the browser rejects is the shared copy control's existing behaviour and raises no notification.

#### Scenario: The copy control is offered with the document

- **WHEN** a reader opens the JSON view of an `ACTIVE` table
- **THEN** a **Copy** button with a copy icon is offered in the header, immediately before the JSON-editor toggle, with no other table action beside it
- **AND** it is offered to every caller the view is offered to, including one the table reports `permissions {write: false, modify: false}` for

#### Scenario: The copy control is absent while the JSON view is off

- **WHEN** the detail view of an `ACTIVE` table renders with the JSON view off, and again after a reader turns the view on and then off
- **THEN** no copy-definition control is present in the header in either case, and the JSON-editor toggle is still the header's last control
- **AND** on a `PENDING` or `FAILED` table no copy-definition control is present in any state, whether that table's own JSON editor is open or closed

#### Scenario: Copying places the whole displayed document on the clipboard

- **WHEN** the reader activates that control
- **THEN** the clipboard holds the entire document the view displays — the paste-ready shape, complete and identically formatted — whatever part of it is scrolled into view and whatever the editor's own selection is

#### Scenario: The copy is announced to assistive technology

- **WHEN** the copy succeeds
- **THEN** a confirmation naming the copied value is announced politely through the console's notification container, a live region distinct from the control's own accessible name
- **AND** the control's accessible name is unchanged by the copy

### Requirement: Table detail view is organized into Properties, Access and Audit tabs

The table detail view (`/tables/{name}`) SHALL, for a table whose `status` is `ACTIVE`, present its
content under a horizontal tab strip, built from the design system's 2.0 tabs component, with the tabs
**Properties**, **Access** and **Audit**, in that order. The **Access** tab SHALL be offered only as
"Access tab lists a table's roles" states; where it is not offered the strip carries **Properties** and
**Audit** alone. `Properties` SHALL be the selected tab when the view is first opened. The selected tab is
held by the view, as the other entity views' tabs are, and is not part of the URL.

The view header — the table name, the lifecycle status badge, the Rows restricted and Columns restricted badges, the kind tag, the
system tag, and the whole header action row (Delete table,
Connect, the draft **Publish** action, and the **Discard** and **Save** that replace them while column edits are staged) — SHALL render **above** the tab strip and SHALL be otherwise unchanged
by this reorganization: the same controls, in the same order, under the same permission and status
conditions as before, visible whichever tab is selected. Every other element the "A published table's detail page shows its schema summary, description and columns grid", "Publish a table schema from the column-by-column surface", and "Table detail row writes"
requirements describe as being on the detail page — the read-only schema-metadata summary, the
description, the columns grid with its panels or the draft schema editor, and the modals those actions open — SHALL render inside the
**Properties** tab where a tab strip is rendered, and directly beneath the header where it is not
(see the status and feature-flag conditions below). Whichever of the two applies, that content SHALL
be the same content, in the same order, as before this change.

The Audit tab SHALL be offered **only** on a table whose `status` is `ACTIVE`. On a table at any other
status — `PENDING` (Draft), `FAILED`, or a table whose status the backend does not report — the detail
view SHALL render no tab strip and no Audit or Access tab, SHALL render the Properties content directly, and
SHALL issue no request to the analytics activity feed or to the access endpoint. A table that
has not been materialized has no audit history for the tab to show: it has no columns, and the analytics
activity feed returns zero activities for its name, so the tab could only ever be empty. On an `ACTIVE`
table the Audit tab SHALL require no permission beyond the one that already allows reading the table, and
SHALL NOT consult the per-table `write` / `modify` permissions.

The tab strip SHALL therefore be rendered only when `featureFlags.analyticsEnabled` is true **and**
the table's status is `ACTIVE`. With analytics disabled the detail view SHALL render the Properties
content directly, with no tab strip and no Audit or Access tab, and SHALL issue no request to the analytics
activity feed or to the access endpoint — the same rendering as the non-`ACTIVE` case above.
The route itself is not guarded —
`/tables/{name}` renders whenever it is reached, today and after this change; hiding the Analytics
menu group is not a route guard, so a bookmarked or pasted link still opens this view and the tab
condition is what keeps an analytics-disabled installation from issuing an activity request. Guarding
the route is a separate concern about the whole tables feature and is out of scope here.

#### Scenario: Properties is the selected tab when the detail view opens

- **WHEN** the user opens the detail view of a table whose `status` is `ACTIVE`
- **THEN** a tab strip showing `Properties`, `Access` (for a viewer who can manage it) and `Audit` is rendered
- **AND** `Properties` is the selected tab
- **AND** the read-only schema-metadata summary and the columns grid are shown beneath it

#### Scenario: Header and its actions stay above the tab strip

- **GIVEN** the detail view of a table whose `status` is `ACTIVE`
- **WHEN** the user switches from `Properties` to `Access` or `Audit`
- **THEN** the table name, status badge, kind tag, and every header action button
  the user's permissions allow remain rendered above the tab strip, unchanged

#### Scenario: A viewer who cannot manage access sees two tabs

- **GIVEN** a table whose `status` is `ACTIVE` and which reports `permissions.grant = false`
- **WHEN** the detail view renders
- **THEN** the strip shows `Properties` and `Audit` only, and no request is made to the access endpoint

#### Scenario: Audit tab is hidden on a draft table

- **GIVEN** a table whose `status` is `PENDING`
- **WHEN** the user opens its detail view
- **THEN** no tab strip and no `Audit` or `Access` tab are rendered
- **AND** the schema-metadata summary and the draft schema editor are shown directly, as they are
  before this change
- **AND** no request is issued to the analytics activity feed or to the access endpoint

#### Scenario: Audit tab needs no permission beyond reading the table

- **GIVEN** a table whose `status` is `ACTIVE`
- **AND** a viewer whose per-table permissions report `write: false` and `modify: false`
- **WHEN** the user opens the table detail view
- **THEN** the `Audit` tab is present and selectable

#### Scenario: Audit tab absent when analytics is disabled

- **GIVEN** `featureFlags.analyticsEnabled` is false
- **AND** a table whose `status` is `ACTIVE` — so the flag alone decides
- **WHEN** the user reaches `/tables/{name}` by a direct link
- **THEN** no tab strip and no `Audit` or `Access` tab are rendered
- **AND** the schema-metadata summary and the columns grid or draft schema editor are shown directly
- **AND** no request is issued to the analytics activity feed or to the access endpoint

### Requirement: Access tab lists a table's roles

The table detail view SHALL offer an **Access** tab to a user for whom `canManageRoles` is true, on a table that has an `ACTIVE` status (see "Table detail view is organized into Properties, Access and Audit tabs"). Its content SHALL be backed by one request, `GET /v1/tables/{name}/access` of the data-access service, issued when the detail view of such a table loads. The request SHALL NOT be issued for a table that reports `permissions.grant` as false.

The tab SHALL NOT be offered when the access read nevertheless answers `403`, and that answer SHALL produce no notification, because a user who cannot manage access has nothing to be told. Any other failure of the request SHALL surface an error notification carrying the service's message and request id, SHALL leave the tab offered with an empty roles table, and SHALL keep **Add role** and every row action disabled until a reload succeeds.

The tab SHALL render a roles table with one row per entry in the response's `roles`, sorted by role name, with these columns:

- **Role**: the role name, with a sensitive indicator when the entry's `privileges` hold `sensitive`, and a warning indicator when the service reports a warning for the role (see "Access warnings are shown whenever the tab is loaded").
- **Get**, **Read**, **Write**, **Modify**: a mark per privilege. A privilege the entry's `privileges` hold SHALL show a full mark. A privilege the role holds only by implication — `get` through `read` or `modify` — SHALL show a lighter mark, and a stored entry SHALL NOT be reported as expanded by that implication. A privilege the role does not hold SHALL show a neutral placeholder.
- **Rows**: the role's row limit rendered as a readable condition summary when the entry has `rows` and holds `read`; otherwise **All rows** when the entry holds `read`; otherwise **Cannot read rows**. An entry that has `rows` but does not hold `read` SHALL show **Cannot read rows** followed by a muted note that the filter is kept, naming the condition summary, because the limit stays stored and applies to the role by whatever path it reads the table, while this table's own entry gives it no read scope.
- **Columns**: the role's column limit, as "Column limit of a role" states.

An entry that holds no privilege and a row or column limit SHALL be listed, with every privilege mark neutral and its kept limit shown. The roles table SHALL offer a role-name search and two filters, **Can read** and **Rows limited**, applied on the client to the loaded rows. Selecting a row SHALL open the role drawer on that role (see "Role drawer edits one role's entry"); **Add role** SHALL open it on a new role.

Every row SHALL be operable by keyboard, and a row's mark cells SHALL carry an accessible name stating the privilege and whether it is stored or implied.

#### Scenario: A table's roles are listed with their grants

- **GIVEN** a table whose access holds an entry for `team-x` with `read` and an entry for `ingest-bot` with `write`
- **WHEN** a user who can manage access opens its Access tab
- **THEN** one row is shown for each role, sorted by name
- **AND** `team-x` shows a lighter **Get** mark and a full **Read** mark, and `ingest-bot` shows a full **Write** mark

#### Scenario: The stored list is not shown as expanded

- **GIVEN** an entry for `team-x` whose `privileges` hold `read` and not `get`
- **WHEN** the tab renders
- **THEN** the **Get** mark of `team-x` is the lighter, implied mark, not the full one

#### Scenario: Rows column states what each role reads

- **GIVEN** `team-x` holds `read` and has a row limit, `pii-analysts` holds `read` and has none, and `ingest-bot` holds only `write`
- **WHEN** the tab renders
- **THEN** `team-x` shows its condition summary, `pii-analysts` shows **All rows**, and `ingest-bot` shows **Cannot read rows**

#### Scenario: A row policy kept after Read is removed is marked as kept

- **GIVEN** the entry of `analysts` holds `modify` only and still has `rows`
- **WHEN** the tab renders
- **THEN** the Rows column of `analysts` shows **Cannot read rows** followed by a muted note that the filter is kept with its condition summary
- **AND** the **Rows limited** filter still lists `analysts`

#### Scenario: A role with only a row policy is listed

- **GIVEN** an entry that has `rows` and an empty `privileges`
- **WHEN** the tab renders
- **THEN** the role is listed with every privilege mark neutral
- **AND** its Rows column shows **Cannot read rows** with the kept filter noted

#### Scenario: One request loads the tab

- **WHEN** the detail view of an `ACTIVE` table loads for a user who can manage access
- **THEN** one `GET /v1/tables/{name}/access` is sent and no other access request

#### Scenario: Another failure is surfaced and keeps the tab

- **WHEN** the access read fails with a status other than `403`
- **THEN** an error notification is shown, the Access tab is offered with an empty roles table, and **Add role** is disabled

#### Scenario: The tab is hidden when the access read is forbidden

- **GIVEN** a table that reports `permissions.grant = true` whose `GET /access` answers `403`
- **WHEN** the detail view of an `ACTIVE` table loads
- **THEN** no Access tab is offered and no notification is shown

#### Scenario: Filters narrow the loaded rows

- **WHEN** the user selects **Can read**
- **THEN** only the roles that hold `read` remain listed, without a new request

### Requirement: Role catalog for the drawer

The role picker SHALL be fed from DIAL Core's own merged role population, and the option rules of the earlier per-table role panel SHALL be kept: the catalog is the union of the roles written through Core's API and the roles declared in Core's configuration file, merged by bare name with an API-written entry superseding a configuration-file entry of the same name, and degrading to whichever population could be read rather than to an empty catalog. The admin backend's roles list SHALL NOT be requested. Each option's value SHALL be the role's bare name, which is the raw provider-role string the service matches against; no resource reference is ever stored. Each option SHALL state the population its entry came from after the merge — **API** or **Configuration file** — with the same labels as the Source column of the entity pickers.

Options SHALL be presented in alphabetical order, independently of the order the two populations were read in. A role the table already names in any list or policy SHALL always be offered when editing that role, even when the catalog does not contain it, so a grant to a role outside the catalog is never invisible and never silently revoked.

While the catalog is being fetched the picker SHALL show a loading state. A failed catalog fetch SHALL surface its own error notification, distinct from the access-load failure, and SHALL leave the roles already on the table listed and editable.

#### Scenario: Options are ordered alphabetically

- **WHEN** the catalog resolves in an order other than alphabetical
- **THEN** the picker presents its options sorted by name

#### Scenario: Each option states where the role came from

- **GIVEN** the catalog holds `team-x` written through Core's API and `analysts` declared only in Core's configuration file
- **WHEN** the user opens the picker
- **THEN** `team-x` is labelled **API** and `analysts` is labelled **Configuration file**

#### Scenario: The admin backend's roles list is not requested

- **WHEN** the drawer opens
- **THEN** no request is made to the admin backend's roles endpoint

#### Scenario: A granted role outside the catalog stays editable

- **GIVEN** the table's `write` list names a role the catalog does not offer
- **WHEN** the user opens that role's row
- **THEN** the drawer shows that role and a save made after changing only another step keeps the role in the `write` list

#### Scenario: A catalog failure is surfaced independently

- **WHEN** the role catalog fails to load while the table's access loads
- **THEN** an error notification distinct from the access-load failure is shown
- **AND** the roles on the table remain listed

#### Scenario: Roles that already have an entry are not offered for a new role

- **GIVEN** `team-x` already has an entry on the table
- **WHEN** the user opens **Add role**
- **THEN** `team-x` is not offered in the picker

### Requirement: Drawer reports grants that change nothing

When the response to `PUT /access` carries `ineffective_grants`, the drawer SHALL stay open after the save, SHALL render one in-drawer banner entry per reported item, using the item's `message` verbatim, with the entries for `get`, `read`, `write` and `modify` stacked together in one group under the privilege cards, in one layout whichever privilege they name, and SHALL change its primary action from **Save role** to **Done**. A banner is for an entry that was stored — it is not an error and SHALL NOT be shown as a notification. An item whose `key` is `sensitive` SHALL mark the sensitive step. The drawer SHALL render an item whatever its `reason`, so a reason the service adds later needs no change here.

The row and column limits of a role whose grant changed nothing are stored with the entry and SHALL be shown, because a limit applies to its role whatever path the role reads the table by.

An error response to `PUT /access` — a `403`, a `404`, a `409 table_is_system`, a `409 enrichment_follows_source` or a `422` — SHALL be an error notification carrying the service's message and request id, and SHALL NOT be shown as a banner. The two `409` answers of "A role changed by someone else is not overwritten" are handled as stated there.

#### Scenario: A grant the service reports as redundant shows a banner

- **GIVEN** the service answers with `ineffective_grants` of reason `already_global` for the `read` key
- **THEN** the drawer stays open and a banner with the item's `message` appears in the group of banners under the privilege cards, not inside the **Read** card
- **AND** the primary action reads **Done**
- **AND** no notification is shown for it

#### Scenario: The lifted-policies message is a banner

- **GIVEN** the save of `*` answers with `ineffective_grants` of reasons `lifts_row_policies` and `everyone_reads_all_rows` for the `read` key
- **THEN** the drawer stays open, a warning banner shows each item's `message`, and the primary action reads **Done**

#### Scenario: Done closes the drawer

- **WHEN** the drawer shows **Done** and the user selects it
- **THEN** the drawer closes without sending a request

#### Scenario: A refusal is a notification

- **WHEN** `PUT /access` answers `422`
- **THEN** an error notification shows the service's message and request id
- **AND** the drawer stays open, nothing is saved, and no banner is shown for it

#### Scenario: A row limit is still saved beside a banner

- **GIVEN** the save reports a redundant grant and the entry carries a row limit
- **THEN** the limit was stored by the same request and the roles table shows it

### Requirement: Remove a role from a table

The roles table SHALL offer **Remove role** on each row, which opens a confirmation dialog titled with the role name. The dialog SHALL list what will be removed: the table, the role's privileges (**Read (with Get)** where Get is implied), its row limit when it has one, and its column limit when it has one, and SHALL state that the access and the limits are removed together and that, if the role also reads every table through its privilege mapping, its users will then see every row and every column of this table.

Confirming SHALL send one request, `DELETE /v1/tables/{name}/access` with the role as the `role` query value and the `generation` the tab last received. A `404` answer SHALL be treated as success, because it means the entry is already gone. A confirmed removal SHALL show a success notification and drop the role from the roles table. A failure SHALL show an error notification carrying the service's message and request id and SHALL leave the roles table unchanged.

#### Scenario: The dialog names what is removed

- **GIVEN** `team-x` holds `read`, has a row limit and a column limit
- **WHEN** the user selects **Remove role** on its row
- **THEN** the dialog names `team-x`, the table, **Read (with Get)**, the row limit and the column limit
- **AND** it warns that the users of the role may then see every row and every column

#### Scenario: Confirming removes grants and policy

- **WHEN** the user confirms
- **THEN** one `DELETE /access?role=team-x` is sent, carrying the generation
- **AND** the role disappears from the roles table

#### Scenario: An entry that is already gone counts as removed

- **WHEN** the delete answers `404`
- **THEN** no error notification is shown and the role disappears from the roles table

#### Scenario: A role without a row limit sends no policy delete

- **GIVEN** a role that has no row limit
- **WHEN** the user confirms its removal
- **THEN** the one `DELETE /access?role=` request is the only request sent

#### Scenario: Cancelling changes nothing

- **WHEN** the user cancels the dialog
- **THEN** no request is sent

### Requirement: Rows restricted badge

A table whose `permissions.rows_restricted` is true SHALL show a **Rows restricted** badge, with a filter icon, on the table detail header beside the status badge, and in the Tables catalog row beside the table name. The detail header badge SHALL carry a tooltip stating that a row policy limits which rows of the table the user reads through every query surface. The limit itself — the policy's predicate — SHALL NOT be shown or requested for this user. A table whose `rows_restricted` is false or missing SHALL show no such badge.

The badge SHALL be shown to every viewer the service reports confined, whether or not the viewer can manage access.

#### Scenario: A confined user sees the badge

- **WHEN** a table reports `permissions.rows_restricted = true`
- **THEN** the detail header and the catalog row each show **Rows restricted**
- **AND** hovering the header badge shows the explanation

#### Scenario: An unconfined user sees no badge

- **WHEN** a table reports `rows_restricted = false` or omits it
- **THEN** no Rows restricted badge is shown

#### Scenario: The policy is not revealed

- **WHEN** a user who cannot manage access views a table that reports `rows_restricted = true`
- **THEN** no request is made to the access endpoint and no predicate is displayed

### Requirement: Changing a column's sensitivity is locked without the clearance

In the column editor, the **Sensitive** switch SHALL be locked, with a lock icon and a tooltip stating that changing sensitivity needs the sensitive clearance on this table, whenever the viewer's per-table permissions do not report both `modify` and `sensitive`, because the service refuses the change with `403` otherwise. A locked switch SHALL keep its current value visible and SHALL NOT be togglable. The rest of the editor SHALL stay editable.

#### Scenario: The switch is locked without the clearance

- **GIVEN** a viewer with `permissions.modify = true` and `permissions.sensitive = false`
- **WHEN** the column editor opens
- **THEN** the Sensitive switch shows the column's value, is not togglable, and shows the lock with its reason

#### Scenario: The switch is togglable with the clearance

- **GIVEN** a viewer with `permissions.modify = true` and `permissions.sensitive = true`
- **WHEN** the column editor opens
- **THEN** the Sensitive switch can be toggled

### Requirement: Backfill data is offered to a full admin from the Tables toolbar

The Tables page SHALL offer a **Backfill data** button in its toolbar, beside the controls that create a
table, to a full admin. It SHALL be withheld from a caller who is not a full admin, and while a backfill run
is in progress. The button SHALL open the backfill drawer and SHALL NOT start anything itself.

#### Scenario: A full admin sees the button

- **GIVEN** a full admin on the Tables page and no backfill run in progress
- **THEN** the toolbar offers Backfill data

#### Scenario: A caller who is not a full admin sees no button

- **GIVEN** a caller who is not a full admin
- **THEN** the toolbar offers no Backfill data control and the page shows no backfill banner

#### Scenario: A run in progress replaces the button

- **GIVEN** a backfill run in progress
- **THEN** the toolbar offers no Backfill data button and the banner above the listing opens the drawer

### Requirement: A backfill run in progress is stated above the Tables listing

While a backfill run is in progress the Tables page SHALL show a banner above the listing stating that data
is being backfilled, how far it has got as "day N of M", and when it started, with a control that opens the
backfill drawer. The banner SHALL be read from the service's list of runs filtered to running, so it is
present after a reload without the run id being known. It SHALL NOT be shown for a run that has finished.

"Day N of M" SHALL count the days the run has finished, completed or failed, against the range's total; it
SHALL NOT be presented as a percentage.

The console SHALL read the run again on an interval while it is running and SHALL stop when the run reaches
a terminal state or the drawer and banner are no longer shown.

#### Scenario: The banner follows a running run

- **GIVEN** a run covering thirty days that has finished eleven
- **THEN** the banner states day 12 of 30 together with the start time

#### Scenario: A finished run shows no banner

- **GIVEN** the service reports no running run
- **THEN** the Tables listing shows no backfill banner

#### Scenario: A reload finds the run

- **GIVEN** a run started earlier by this or another session
- **WHEN** the Tables page loads
- **THEN** the banner is shown without the console having held the run id

#### Scenario: Polling stops at a terminal state

- **GIVEN** the drawer is open on a running run
- **WHEN** the service reports the run done or failed
- **THEN** the console stops reading it again

### Requirement: The backfill drawer is three blocks: the run, the start form and the retained runs

The backfill drawer SHALL be a modal panel at the right edge of the page, 600px wide, and SHALL be divided into
up to three labelled blocks, each on a background a step lighter than the drawer panel's own rather than behind a border.

The **start form** block SHALL come first, and SHALL be present only while no run is in progress: starting a run
is what a reader opens the drawer for, and it SHALL NOT sit under the figures of the last one. The **run** block
SHALL follow it and present one run: the run the reader has chosen from the list, or else the run in progress, or
else the most recent run. The **retained runs** block SHALL come last and list the runs the service retains, newest first, each by status, range
and the days it finished against the total; choosing one SHALL present it in the run block. The run block is
absent when the service retains no run, and so is the retained runs block — an empty list SHALL NOT be drawn as a
heading over a sentence.

The run's facts SHALL come in one fixed order, the same on the pipeline drawer and named alike: the id (copyable),
the window, then how the run went in rows of figures — days total, days completed, days failed; then rows inserted,
rows skipped, rows dropped — then what else it measured (the date being processed while it runs, files processed,
failed blobs), then start and finish together in one row of their own, finish only once finished. Days completed
SHALL be coloured as a success when above zero, and days failed and failed blobs as a failure when above zero; a
zero stays the text colour. The failed days SHALL NOT be listed, and neither SHALL the failed blobs. What skipped
and dropped rows mean SHALL be explained behind an info icon beside each of those two labels, not in a paragraph.
The window SHALL be kept on one line.

**Failed blobs** is the service's count of the blobs the run could not ingest, and it only grows while the run
works through its range. It SHALL carry an info icon explaining that the failed blobs are listed among the ingest
failures, and that a blob which has since ingested on another path no longer appears there. Above zero, and while the
service serves the failure listing, the figure SHALL be a link that opens the ingest failures drawer narrowed to
that run; otherwise it SHALL be plain text. Failed
blobs belongs to an ingest run only; the pipeline drawer has no such figure.

The drawer SHALL NOT describe the service's retention under the list.

#### Scenario: A run in progress is the one presented

- **GIVEN** a running run and earlier finished runs
- **WHEN** the drawer opens
- **THEN** the run block presents the running run, there is no start form block, and the list shows all retained runs

#### Scenario: The latest run is presented when none is running

- **GIVEN** no running run and one finished run
- **WHEN** the drawer opens
- **THEN** the start form block comes first and the run block presenting that run follows it

#### Scenario: The blocks come in a fixed order

- **GIVEN** a retained run and none in progress
- **THEN** the blocks are, from the top, the start form, the run, the retained runs

#### Scenario: Choosing a run from the list

- **GIVEN** several retained runs
- **WHEN** the reader chooses an earlier one
- **THEN** the run block presents that run

#### Scenario: No runs are retained

- **GIVEN** the service retains no run
- **THEN** the drawer holds only the start form block, with no run block and no retained runs block

#### Scenario: The three blocks are told apart without borders

- **GIVEN** a retained run and none in progress
- **THEN** the run, the start form and the retained runs are three separate labelled blocks, each on a lighter background than the drawer's

#### Scenario: Skipped and dropped rows are explained beside their labels

- **GIVEN** a presented run
- **THEN** the labels of rows skipped and rows dropped each carry an info icon with their explanation, and the run block has no paragraph about them

#### Scenario: The facts come in one order

- **GIVEN** a presented run
- **THEN** its facts are, in order, the id, the window, days total, days completed, days failed, rows inserted, rows skipped, rows dropped, files processed, failed blobs, start and finish

#### Scenario: Failed blobs are coloured and explained

- **GIVEN** a presented run that could not ingest three blobs
- **THEN** failed blobs reads 3 as a failure, with an info icon explaining that they are listed among the ingest failures and that blobs ingested since drop out of that list
- **AND** activating the figure opens the ingest failures drawer narrowed to that run

#### Scenario: A run with no failed blob

- **GIVEN** a presented run in which no blob failed
- **THEN** failed blobs reads 0 in the text colour and is not a link

#### Scenario: Days are coloured by outcome

- **GIVEN** a run that completed 28 days and failed 2
- **THEN** days total, days completed and days failed share one row, days completed reads as a success and days failed as a failure

#### Scenario: Rows share a row too

- **GIVEN** a presented run
- **THEN** rows inserted, rows skipped and rows dropped share one row

#### Scenario: Start and finish share a row

- **GIVEN** a finished run
- **THEN** start and finish are in one row of their own, below the other measures

#### Scenario: Nothing is said about retention

- **GIVEN** retained runs
- **THEN** the retained runs block lists them and carries no sentence about memory or restarts

#### Scenario: The run id can be copied

- **GIVEN** a presented run
- **THEN** its id is shown with a control that copies it

### Requirement: Run status is presented in one vocabulary and never inferred from counts

The console SHALL present the service's `completed` state as **Done**, and its `running` and `failed` states
as Running and Failed. A run that ended before working through its range SHALL be presented as Failed on the
service's state alone: the console SHALL NOT infer an early stop from the counts, because a run that stops
on its last day has counts that sum to the total and is still failed.

A Done run that has failed days SHALL show that: days failed above zero, coloured as a failure. Done SHALL NOT be
presented as clean, and nothing is added beside the status for it. The failed days themselves are not listed.

#### Scenario: An early stop is Failed whatever the counts

- **GIVEN** a failed run whose completed and failed days sum to the total
- **THEN** the console presents it as Failed

#### Scenario: Done with failed days is not clean

- **GIVEN** a run that is done and carries two failed days
- **THEN** the status is Done and days failed reads as a failure

#### Scenario: Failed days are not listed

- **GIVEN** a run whose failed days the service names
- **THEN** the run block does not list them

### Requirement: A backfill range is two inclusive UTC dates within the span limit

The start form SHALL take a first and a last date, both inclusive and both UTC, and SHALL state the number of
days they cover. It SHALL send them to the service as calendar dates, not as moments. It SHALL NOT allow a
last date after today's UTC date, a first date after the last, a missing date, or a span longer than the
span limit, and SHALL disable the start control while the range is not valid. "Today" SHALL be today in UTC,
not in the reader's time zone.

The span limit SHALL be held in one constant, changed together with the service's default. It SHALL be stated
in one place only: the message for a range that exceeds it, which SHALL give the number of days. When the service
refuses a range the console SHALL show the service's own message.

#### Scenario: A valid range enables the start control

- **GIVEN** a first date and a last date no later than today in UTC, within the span limit
- **THEN** the form states the number of days and the start control is enabled

#### Scenario: An invalid range disables the start control

- **GIVEN** a range that is longer than the span limit, ends in the future, or is inverted
- **THEN** the start control is disabled

#### Scenario: A range that is too long names the limit

- **GIVEN** a range longer than the span limit
- **THEN** the message says the range is longer than the limit and gives that number of days

#### Scenario: Today is UTC

- **GIVEN** a reader whose local date differs from the UTC date
- **THEN** the last selectable date is the UTC date

#### Scenario: A refused range reports the service's message

- **GIVEN** the service answers 400 to a range the form accepted
- **THEN** the console shows the service's message

### Requirement: A backfill skips what is already ingested unless asked to re-ingest

Every backfill the console starts SHALL ask the service to skip what it has already ingested, unless the
admin chooses **Re-ingest already ingested data**. The choice SHALL be offered on the start form and beside
**Rerun failed**, SHALL be off by default in both, and SHALL NOT be carried over from the run being re-run,
which does not report how it was started. Beside it the console SHALL state that re-ingesting writes every log
in the range again and that the re-written rows re-trigger the pipelines reading the source tables. A run that
skips ingested data over a range that is already ingested finishes with zero files and zero rows. The service reports the same zero for a range that holds no logs at all, so the
drawer SHALL say, for a Done run with zero files processed, that nothing new was written because the range was
already ingested or holds no logs — and SHALL NOT say which of the two it was, which the service does not report.

#### Scenario: The request skips ingested data

- **WHEN** the console starts a backfill or a re-run without choosing to re-ingest
- **THEN** it sends the range with re-ingest off

#### Scenario: Re-ingest is chosen on the start form

- **WHEN** an admin chooses re-ingest on the start form and starts a backfill
- **THEN** the console sends the range with re-ingest on

#### Scenario: A re-run re-ingests only when chosen

- **GIVEN** a finished run that offers **Rerun failed**
- **WHEN** an admin chooses re-ingest beside it and re-runs
- **THEN** the console sends the re-run range with re-ingest on
- **AND** the choice starts off for every run presented, whichever way that run was started

#### Scenario: The cost is stated beside the choice

- **WHEN** the re-ingest choice is offered
- **THEN** it says that every log in the range is written again and that the re-written rows re-trigger the
  pipelines reading the source tables
- **AND** beside **Rerun failed** it says that the days of the re-run range that succeeded are written again too

#### Scenario: A run that wrote nothing says why it may have

- **GIVEN** a Done run that processed no files
- **THEN** the drawer states that nothing new was written, because the range was already ingested or holds no logs

### Requirement: A finished run can be re-run from its first failed day

A run that is Done and carries failed days, or that is Failed, SHALL offer **Rerun failed**, and only when no run
is in progress. The control starts the re-run from the run's earliest failed day. The re-run SHALL cover the earliest failed day through the last day
of the original range, because a run that stopped early names only the days it attempted and leaves the rest
unattempted. A Failed run that named no failed day SHALL re-run its whole original range.

A Done run with no failed day SHALL offer no re-run.

#### Scenario: A Done run with failed days

- **GIVEN** a Done run over a range whose failed days are the fourth and the seventeenth
- **THEN** Rerun failed is offered, and starts a run from the fourth through the last day of the original range

#### Scenario: A Failed run covers its unattempted days

- **GIVEN** a Failed run that stopped on the seventeenth of a range ending on the thirtieth, and named the fourth and the seventeenth as failed
- **THEN** the re-run covers the fourth through the thirtieth

#### Scenario: A Failed run that named no failed day

- **GIVEN** a Failed run that stopped before attempting any failing day, over a range from the first through the thirtieth
- **THEN** Rerun failed is offered, and covers the first through the thirtieth

#### Scenario: No re-run while another run is in progress

- **GIVEN** a run in progress
- **THEN** no run offers a re-run

#### Scenario: A clean Done run offers no re-run

- **GIVEN** a Done run with no failed day
- **THEN** no re-run is offered

### Requirement: A refused start reports the service's message

When the service refuses to start a backfill the console SHALL show the service's own message and SHALL leave
the form as it was. This includes a refusal because a run is already in progress, because the backfill is
switched off in the service's configuration, and because the range is invalid. The console SHALL NOT hide the
Backfill data button on the basis of a probe: the service reports that backfill is switched off only when a
start is attempted.

#### Scenario: A run is already in progress

- **GIVEN** the service answers a start with a conflict
- **THEN** the console shows its message and the form remains

#### Scenario: Backfill is switched off

- **GIVEN** the service answers a start with its backfill-disabled refusal
- **THEN** the console shows its message

### Requirement: The backfill drawer closes when the reader moves away from it

The backfill drawer SHALL close through its close control, on Escape, and when the scrim around the panel is pressed.
A press on something that is outside the panel but opened from inside it — a calendar's popup — SHALL NOT close it,
and neither SHALL a press that began inside the panel and ended on the scrim, such as dragging a text selection out.
Closing SHALL discard nothing the reader would miss: the form holds two dates. While it is closed the drawer SHALL
not be mounted, so each opening reads the service afresh.

#### Scenario: A press on the scrim closes it

- **GIVEN** the drawer open
- **WHEN** the reader presses the page around the panel
- **THEN** the drawer closes

#### Scenario: Choosing a date does not close it

- **GIVEN** the drawer open with a calendar's popup showing
- **WHEN** the reader chooses a day
- **THEN** the popup closes, the drawer stays open, and the date is in the form

#### Scenario: The close control and Escape close it

- **GIVEN** the drawer open
- **WHEN** the reader presses its close control, or Escape
- **THEN** the drawer closes

#### Scenario: A drag out of the panel does not close it

- **GIVEN** a press that began inside the panel
- **WHEN** it ends on the scrim
- **THEN** the drawer stays open

### Requirement: Ingest failures are offered to a full admin from the Tables toolbar

The Tables page SHALL offer an **Ingest failures** button in its toolbar, before Backfill data, to a full admin,
and SHALL withhold it from a caller who is not a full admin. The button SHALL open the ingest failures drawer with
no run narrowing and SHALL NOT retry anything itself. It SHALL stay offered while a backfill run is in progress.

On load the page SHALL read how many failures need an operator — the service's `parked` state — and SHALL state
that number beside the button's label when it is above zero, in the warning colour. The number SHALL be the
service's count of matching failures, not the length of a returned page. At zero the button SHALL carry no number.
The number SHALL be part of the button's accessible name, so it is not conveyed by colour or position alone.

A failed read on load SHALL leave the button offered without a number and SHALL raise no notification of its
own: the drawer reports a failed read when it is opened. When the service does not serve the failure listing at
all — an Analytics service released before it — the button SHALL be withheld and nothing SHALL be reported as an
error.

The number SHALL be read again whenever the drawer closes, so a retry made in it is reflected on the toolbar.

#### Scenario: A full admin sees the button with the number that needs retry

- **GIVEN** a full admin on the Tables page and three failures in the parked state
- **THEN** the toolbar offers Ingest failures stating 3
- **AND** the button's accessible name includes the number

#### Scenario: A caller who is not a full admin sees no button

- **GIVEN** a caller who is not a full admin
- **THEN** the toolbar offers no Ingest failures control and no failure listing is read

#### Scenario: The number is exact beyond one page

- **GIVEN** 1500 parked failures
- **THEN** the button states 1500

#### Scenario: Nothing needs retry

- **GIVEN** no failure in the parked state
- **THEN** the button is offered and carries no number

#### Scenario: An older service hides the entry point

- **GIVEN** an Analytics service that does not serve the failure listing
- **THEN** the toolbar offers no Ingest failures control
- **AND** no error is reported

### Requirement: The ingest failures drawer summarizes what needs an operator and what retries itself

The ingest failures drawer SHALL be a modal panel at the right edge of the page, 600px wide, and SHALL close
through its close control, on Escape and when the scrim around the panel is pressed, under the same rules as the
backfill drawer. While closed it SHALL NOT be mounted, so each opening reads the service afresh.

The drawer SHALL open with a summary of the failures the service holds outstanding, in two tiles:

- **Needs retry** — the failures in the `parked` state. The service does not retry them on its own. The tile
  SHALL say so in a phrase, and SHALL say that the cause is to be fixed before they are retried.
- **Retrying automatically** — the failures in the `pending` state. The service retries them on its own with
  backoff. The tile SHALL say so in a phrase and SHALL offer no action.

Both figures SHALL be the service's counts of matching failures per state, exact however many rows were
returned. The summary SHALL also state the age of the newest failure. The drawer SHALL read the rows of each state
on its own, so a long list of one state cannot hide the other.

When the service reports that its automatic retry pass is switched off, the drawer SHALL state, above the
groups, that failures retrying automatically and failures queued for retry wait until the pass is switched on.
The Retrying automatically tile SHALL then not claim that they are being retried.

The drawer SHALL NOT break the failures down by kind and SHALL offer no kind, reason or date filter. The kind is
stated on each failure, and the grouping below is the one an operator acts on.

#### Scenario: Both states are summarized

- **GIVEN** three parked failures and five pending ones
- **WHEN** a full admin opens the drawer
- **THEN** Needs retry states 3 and Retrying automatically states 5
- **AND** the age of the newest failure is stated

#### Scenario: The summary is exact beyond one page

- **GIVEN** 2400 pending failures
- **THEN** Retrying automatically states 2400

#### Scenario: The automatic tile offers nothing to do

- **GIVEN** pending failures
- **THEN** the Retrying automatically tile offers no action

#### Scenario: A switched-off retry pass is stated

- **GIVEN** the service reports its automatic retry pass as switched off
- **WHEN** the drawer is opened
- **THEN** it states that automatic and queued retries wait until the pass is switched on

### Requirement: The ingest failures drawer can be narrowed to one backfill run

Opened from a backfill run's Failed blobs, the drawer SHALL be narrowed to the failures that run met since they
were last resolved. The narrowing SHALL apply to the summary, the rows of both states and every retry the drawer
sends. The drawer SHALL state the narrowing as a dismissible **Run {id}** indicator, the same shape as the
pipeline failures card's run filter; dismissing it SHALL read the failures again without the narrowing. Opened
from the toolbar, the drawer is not narrowed.

#### Scenario: Opening from a backfill run narrows the drawer

- **GIVEN** a backfill run with failed blobs
- **WHEN** the reader activates its Failed blobs figure
- **THEN** the ingest failures drawer opens with a Run indicator naming that run
- **AND** its summary and rows count only that run's failures

#### Scenario: Dismissing the narrowing shows every failure

- **GIVEN** the drawer narrowed to a run
- **WHEN** the reader dismisses the Run indicator
- **THEN** the drawer presents every outstanding failure

#### Scenario: A group retry under a narrowing stays within the run

- **GIVEN** the drawer narrowed to a run
- **WHEN** the reader confirms a group's Retry all
- **THEN** the request names that run along with the group's state, reason and kind

### Requirement: Failures that need retry are grouped by reason and kind

Under the summary the drawer SHALL list the failures that need retry, **grouped by reason and kind**: one group
per pair of the latest failure's reason and the failure's kind (blob, day or skipped records). A reason that occurs
on two kinds SHALL form two groups. Groups SHALL be ordered by their newest failure, newest first, and the
failures in a group SHALL be ordered the same way.

A group SHALL state its reason in plain words with a plain-language description of what it means, its kind, how
many of its failures are shown, and a **Retry all** control for the group. For a reason the service classes as
deterministic, the group SHALL state that retrying unchanged parks the failure again, so the cause is to be fixed
first.

Each failure SHALL be presented as a row stating its subject — the blob's file name, or the day — with the full
key reachable, its day, the age of its latest failure, a selection checkbox and a **Retry** control. When the
service holds more parked failures than the drawer received, the drawer SHALL state above the groups how many are
shown out of how many.

The failures that are retrying automatically SHALL be presented after the groups as one line stating their
number, with a control that expands them into rows below it. Their rows SHALL state the same facts as a row that
needs retry, plus when the service is next due to attempt it, and SHALL offer no selection and no retry control.
The expansion SHALL be stated programmatically.

#### Scenario: Failures are grouped by reason and kind

- **GIVEN** two parked blobs with a mapping error and one parked day whose listing failed
- **WHEN** the drawer is opened
- **THEN** it presents a mapping error group of two blobs and a listing failed group of one day

#### Scenario: One reason on two kinds forms two groups

- **GIVEN** a parked blob and a parked skipped-records failure, both refused by the server
- **THEN** they are presented in two groups, one per kind

#### Scenario: A deterministic group says to fix the cause first

- **GIVEN** a group whose reason the service classes as deterministic
- **THEN** the group states that retrying unchanged parks the failures again

#### Scenario: More failures than shown are stated

- **GIVEN** 1500 parked failures and a drawer that received 1000 of them
- **THEN** the drawer states that 1000 of 1500 are shown

#### Scenario: Automatic retries are one expandable line

- **GIVEN** four pending failures
- **THEN** one line states 4 retrying automatically
- **AND** expanding it presents their rows with their next attempt, no checkbox and no retry control

### Requirement: Failures that need retry can be selected and retried together

Each row that needs retry SHALL carry a checkbox, and each group SHALL carry a checkbox that selects or clears all
of its shown rows, stated as mixed while only some are selected. The selection MAY span groups and kinds. While at
least one row is selected, the drawer SHALL state how many are selected and SHALL offer **Clear selection** and
**Retry selected**. Retry selected SHALL send one request naming each selected failure by its kind and subject, so
a blob and its skipped records are told apart even when both are selected. It SHALL be confirmed in a dialog
stating how many failures are queued. The selection SHALL be cleared after any retry and whenever the failures
are read again.

#### Scenario: A selection spanning kinds is retried in one request

- **GIVEN** a selected parked blob and a selected skipped-records failure on another blob
- **WHEN** the reader confirms Retry selected
- **THEN** one request names both failures, each with its own kind and subject

#### Scenario: The count of selected failures is stated

- **GIVEN** three selected rows
- **THEN** the drawer states 3 selected and offers Clear selection and Retry selected

#### Scenario: A group checkbox selects its rows

- **GIVEN** a group of four shown failures, one of them selected
- **THEN** the group checkbox is stated as mixed
- **AND** activating it selects all four

#### Scenario: Clearing the selection

- **GIVEN** selected rows
- **WHEN** the reader activates Clear selection
- **THEN** no row is selected and Retry selected is no longer offered

### Requirement: An ingest failure's detail is opened in place

Activating a failure's row SHALL open its detail as a full-width region directly beneath it, and activating it
again SHALL close it. Activating its checkbox or its Retry control SHALL NOT toggle the detail. The expansion SHALL
be stated programmatically. The detail SHALL state, as labelled values: the full blob key or the day, with a
control that copies it; the kind; the reason and what it means; whether the service retries it automatically; the
ingest path of the latest failure (poller, reconciliation, backfill or retry pass); the attempts since it was last
retried; when it first and last failed; for a blob, its last-modified time; for a failure retrying automatically,
when the next attempt is due; and the backfill runs it failed on since it was last resolved, when there are any.

The detail SHALL state the service's message in full, wrapped rather than truncated, with a control that copies
it, as the service wrote it. A failure the service recorded no message for SHALL say so.

#### Scenario: A blob's detail states its key and message

- **GIVEN** a parked blob failure
- **WHEN** the reader opens its detail
- **THEN** the full blob key is stated with a control that copies it
- **AND** the message is presented in full with a control that copies it

#### Scenario: A pending failure states its next attempt

- **GIVEN** a pending failure
- **WHEN** the reader opens its detail
- **THEN** the detail states when the next attempt is due

#### Scenario: A failure met by a backfill names the run

- **GIVEN** a failure that failed on one backfill run since it was last resolved
- **WHEN** its detail is opened
- **THEN** the detail names that run

#### Scenario: A failure with no message says so

- **GIVEN** a failure the service recorded no message for
- **WHEN** its detail is opened
- **THEN** the detail states that no message was recorded

### Requirement: An ingest failure can be queued for retry

The drawer SHALL offer three retries, each sending exactly what the reader asked for:

- **one failure**, from its row: a request naming that failure's kind and subject. It SHALL be sent without
  confirmation. The request SHALL always name the kind, because a blob and its skipped records share one key.
- **the selected failures**, from Retry selected, as the selection requirement states.
- **every failure of a group**, from the group's Retry all: a request naming the parked state, the group's reason
  and its kind, and the run when the drawer is narrowed to one. It SHALL be confirmed in a dialog first.

The group dialog SHALL state exactly how many failures the retry reaches, read from the service with the group's
filters when the dialog opens, including failures the drawer did not receive. For a deterministic reason it SHALL
repeat that retrying unchanged parks them again. Cancelling a dialog SHALL send nothing.

A retry queues failures for the service's next retry pass; it does not ingest them. The console SHALL report the
outcome as a status message stating how many failures the service queued, which can be fewer than the dialog
stated, and SHALL NOT state or imply that they were fixed. The message SHALL also state:

- when the next pass is due, while the pass is switched on;
- that the queued failures take several passes, when the service queued more than one pass handles;
- that the queued failures wait until the pass is switched on, when it is switched off.

When the service queued none, the message SHALL say that nothing was left to queue. After any retry the console
SHALL read the failures again, whether or not it succeeded.

A retry the service refuses — including a refusal for lack of permission — SHALL be reported by notification with
the service's own message, and the drawer SHALL stay as it was.

#### Scenario: One failure is queued without confirmation

- **GIVEN** a parked blob failure
- **WHEN** the reader activates its Retry control
- **THEN** a request naming the kind blob and that blob's key is sent
- **AND** no confirmation is presented
- **AND** a status message states that one failure was queued and when the next pass is due
- **AND** the failures are read again

#### Scenario: Skipped records are retried apart from their blob

- **GIVEN** a parked skipped-records failure whose blob also has a parked blob failure
- **WHEN** the reader retries the skipped-records failure
- **THEN** the request names the kind records and the blob's key, and the blob failure is not queued

#### Scenario: A group retry is confirmed with its exact count

- **GIVEN** a mapping error group of blobs that the service counts as 1200
- **WHEN** the reader activates the group's Retry all
- **THEN** a dialog states that 1200 failures will be queued and that the cause is to be fixed first
- **AND** confirming it sends a request naming the parked state, the reason mapping error and the kind blob

#### Scenario: A retry larger than one pass says so

- **GIVEN** a retry the service queues more failures for than one pass handles
- **THEN** the status message states that they take several passes

#### Scenario: A retry while the pass is switched off says they wait

- **GIVEN** the service reports its automatic retry pass as switched off
- **WHEN** the reader retries a failure
- **THEN** the status message states that the failure was queued and waits until the pass is switched on

#### Scenario: Nothing left to queue

- **GIVEN** a failure that resolved after the drawer was read
- **WHEN** the reader retries it and the service queues none
- **THEN** the status message states that nothing was left to queue
- **AND** the failures are read again

#### Scenario: A refused retry reports the service's message

- **GIVEN** a caller whose role the service does not allow to retry
- **WHEN** they retry a failure
- **THEN** a notification states the service's message and the drawer is unchanged

### Requirement: The ingest failures drawer states why it has nothing to show

The drawer SHALL distinguish the reasons it is empty:

- **no outstanding failures** — the drawer SHALL state that there are no ingest failures, with no group and no
  retry control. Narrowed to a run, it SHALL state that the run has no outstanding failure.
- **nothing needs retry, but some retry automatically** — the drawer SHALL state that nothing needs retry, and
  SHALL still present the line of automatic retries.
- **the read failed** — the drawer SHALL report it by notification with the service's message and SHALL state in
  place that the failures could not be read, with a control that reads them again. It SHALL NOT present a failed
  read as "no failures".

#### Scenario: No outstanding failures

- **GIVEN** the service holds no outstanding failure
- **WHEN** the drawer is opened
- **THEN** it states that there are no ingest failures and offers no retry

#### Scenario: A narrowed run with nothing outstanding

- **GIVEN** a backfill run whose failed blobs have all ingested since
- **WHEN** the drawer is opened from its Failed blobs
- **THEN** it states that the run has no outstanding failure

#### Scenario: Only automatic retries are outstanding

- **GIVEN** no parked failure and two pending ones
- **THEN** the drawer states that nothing needs retry and presents the line of two retrying automatically

#### Scenario: A failed read is not an empty list

- **GIVEN** the service cannot be read
- **WHEN** the drawer is opened
- **THEN** a notification states the service's message
- **AND** the drawer states that the failures could not be read and offers to read them again
- **AND** it does not state that there are no failures

### Requirement: A column may be declared with a map type

The column-type vocabulary the schema editors offer SHALL include **map**, a bag of string keys mapped to string
values — the service's `map` type, which carries no key or value type of its own. It SHALL be offered wherever a
column is declared — the schema-definition surface of a `PENDING`/`FAILED` table, the add-column panel of an
`ACTIVE` one, and the JSON draft editor — and for both **source** and **enrichment** tables, since the service
accepts it on either. A map column row SHALL offer no type-specific control: it takes neither an element type nor
a value list.

The column-type picker SHALL list Map **last**, after Array. The picker shows ten options before it scrolls, with
no scrollbar at rest, so whichever types sit past the tenth are found only by scrolling; the long-established
Array keeps its place and the newest type takes the one least likely to be looked for first.

A map column SHALL be labelled with its type wherever a column's type is shown — the columns grid, the field
dropdowns of the Query Builder, and the type badge, which SHALL give it a colour token of its own so it is not
mistaken for an Object column. A map column MAY be marked sensitive, as any other column can.

The rules that follow from the type — Nullable forced off, never offered as a key, an identity column or an
element type, and its Connect panel literal — are stated in "Define and materialize
a table schema" and "Connect panel snippets are generated from the table schema".

#### Scenario: Map is offered as a column type

- **WHEN** the user opens the type picker on a column row of a source or an enrichment table
- **THEN** Map is offered, listed after Array
- **AND** choosing it shows no element-type or value-list control on the row

#### Scenario: A declared map column submits its type

- **WHEN** the user declares a column `attributes` typed Map and saves the schema
- **THEN** the submitted column carries `type: "map"` and does not carry `nullable: true`, `element_type`, or `enum_values`

#### Scenario: A served map column shows its type

- **WHEN** an `ACTIVE` table's schema reports a column typed `map`
- **THEN** the columns grid shows its type as Map
- **AND** its type badge uses a colour distinct from an Object column's

### Requirement: An assigned role is edited from the roles grid

The roles grid SHALL offer **Edit** on each row, beside **Remove**, in the row's action menu. Choosing Edit SHALL open the same drawer that activating the row opens, in its edit mode and pre-filled with that role's privileges and row limit. Edit SHALL be unavailable under the same condition as Remove: while the table's access has not finished loading. Activating a row, by click or by Enter on a focused cell, SHALL remain an equivalent way to open the drawer, so changing a role's permissions never requires removing it and adding it again.

#### Scenario: The row menu offers Edit and Remove

- **WHEN** the user opens the action menu of a roles-grid row
- **THEN** the menu offers Edit and Remove

#### Scenario: Edit opens the drawer pre-filled for the role

- **WHEN** the user chooses Edit on a role's row
- **THEN** the drawer opens in edit mode for that role
- **AND** it shows that role's current privileges and row limit

#### Scenario: Editing and removing stay separate

- **WHEN** the user chooses Remove on a role's row
- **THEN** the removal confirmation opens and the drawer does not

### Requirement: Everyone grantee on the Access tab

The Access tab SHALL treat the role `*` of the analytics-data-access-service as the **Everyone** grantee, which stands for every authenticated caller. Wherever a role name is displayed — the roles table, the drawer's role step, the remove dialog, the warnings and the notifications — `*` SHALL be shown as **Everyone (all authenticated users)** and never as a role name, and SHALL be distinguishable from a provider role by more than its text. In every request and in every comparison with the service's responses (the `roles` of `GET /v1/tables/{name}/access`, the `role` query value, `ineffective_grants`) it SHALL remain the literal string `*`.

For a new role, the role picker SHALL offer **Everyone** as its first option, ahead of the catalog roles, with a description saying that it covers every authenticated caller, whenever the table has no entry for `*`. The option SHALL NOT depend on the role catalog: it SHALL be offered while the catalog is loading and when the catalog failed to load. The roles table's role-name search SHALL find the Everyone row by its displayed label.

For the Everyone grantee the **Write** and **Modify** cards SHALL be locked and unselected, with the reason that everyone can be given read-side access only. **Get**, **Read**, the sensitive switch, the row step and the column step SHALL behave as for any role. A refusal the service still returns for an entry of `*` SHALL be an error notification carrying the service's message and request id.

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
- **AND** searching the roles table for `everyone` keeps the row listed

#### Scenario: Write and Modify are locked for Everyone

- **WHEN** the drawer is open on the Everyone grantee
- **THEN** **Write** and **Modify** are locked and unselected with the stated reason
- **AND** **Get**, **Read** and the sensitive switch are selectable

#### Scenario: The entry is sent for the literal grantee

- **WHEN** the user picks **Everyone**, selects **Read**, sets a row limit and saves
- **THEN** one `PUT /v1/tables/{name}/access` is sent whose `role` query value decodes to `*` and whose body holds `read` and the row limit

### Requirement: Everyone reading every row is warned about and confirmed

While the drawer is open on the Everyone grantee with **Read** selected and **All rows** chosen, the row step SHALL show a warning, before anything is saved, stating that every authenticated caller will read every row of the table and that the row limits of every other role on the table will stop applying. The warning SHALL disappear once **Only some rows** is chosen or **Read** is deselected.

Choosing **Save role** in that state SHALL send nothing and SHALL first open a confirmation dialog that repeats the consequence and offers three ways on: **Set a row limit**, which closes the dialog, chooses **Only some rows** in the drawer and sends nothing; **Grant to everyone**, which sends the entry; and cancelling, which closes the dialog with the drawer unchanged and sends nothing. The save SHALL NOT be forbidden: the service accepts the entry, and a table read in full by everyone is a legitimate configuration. The confirmation SHALL NOT be asked when the stored entry of `*` already holds `read` with no row limit, because that save does not create the state.

The row limit and the grant of Everyone are stored by the one request that stores the entry, so no moment exists in which a row limit chosen for Everyone is not yet in force.

#### Scenario: The warning appears before saving

- **GIVEN** the drawer is open on **Everyone**
- **WHEN** the user selects **Read** and keeps **All rows**
- **THEN** the row step warns that every authenticated caller will read every row and that other roles' row limits will stop applying

#### Scenario: A row limit removes the warning

- **GIVEN** the warning is shown
- **WHEN** the user chooses **Only some rows**
- **THEN** the warning is no longer shown

#### Scenario: The warning is not shown for a provider role

- **WHEN** the drawer is open on a role other than **Everyone** with **Read** and **All rows**
- **THEN** no such warning is shown and saving asks for no confirmation

#### Scenario: Saving asks before opening the table to everyone

- **GIVEN** the drawer is open on **Everyone** with **Read** and **All rows**, and the table has no entry for `*`
- **WHEN** the user chooses **Save role**
- **THEN** a confirmation dialog opens and no request is sent
- **AND WHEN** the user chooses **Grant to everyone**
- **THEN** the entry is sent

#### Scenario: The dialog leads to a row limit instead

- **GIVEN** the confirmation dialog is open
- **WHEN** the user chooses **Set a row limit**
- **THEN** the dialog closes, the drawer shows **Only some rows** with the row-limit editor, and no request was sent

#### Scenario: Cancelling the confirmation sends nothing

- **GIVEN** the confirmation dialog is open
- **WHEN** the user cancels it
- **THEN** the drawer is as it was and no request was sent

#### Scenario: An entry already open to everyone is saved without the question

- **GIVEN** the stored entry of `*` holds `read` with no row limit
- **WHEN** the user turns the sensitive switch on and chooses **Save role**
- **THEN** the entry is sent without a confirmation dialog

### Requirement: Caller value operand in the row-limit editor

The row-limit editor SHALL let a condition compare a column with a **caller value** instead of a literal: the reading caller's user hash (`caller.user_hash`) or the reading caller's project (`caller.project`). In the visual view the compared value SHALL offer a choice between **Value** and **Caller value**, and **Caller value** SHALL reveal a picker of the two values, each with a description saying which callers have it and that a caller without it reads no rows.

**Caller value** SHALL be offered only while the condition's operator is **Equals** or **Not equals** and its column is of the `string` type. Changing the operator or the column to one outside that rule SHALL return the compared value to an empty literal. A condition set to **Caller value** with no value picked SHALL count as unfinished and SHALL keep the limit from being saved.

A caller-value condition SHALL be serialized as a predicate whose arguments are the column and `{"type":"param","name":"<caller value>"}`. A stored predicate holding a caller value SHALL open in the visual view when the rest of it is representable, with the column shown first whichever side the service stored the caller value on, and SHALL be editable in the JSON view like any other.

The roles table's Rows column and the kept-filter note SHALL summarize such a condition with the caller value's name, for example `project_id = caller.project`.

The editor SHALL NOT judge parameter names typed in the JSON view: a predicate the service refuses — another parameter name, or a caller value outside an equality on a string column — SHALL be reported with the service's message as described in "Row limit of a role".

The Query Builder's Filter section, which shares the condition editor, SHALL NOT offer **Caller value**.

#### Scenario: A caller value is offered for an equality on a string column

- **GIVEN** a condition on a `string` column with the operator **Equals**
- **WHEN** the user opens the compared-value kind choice
- **THEN** **Value** and **Caller value** are offered
- **AND WHEN** the user chooses **Caller value**
- **THEN** a picker offers the caller's user hash and the caller's project

#### Scenario: A caller value is not offered for another operator or type

- **WHEN** the condition's operator is **Contains**, or its column is not of the `string` type
- **THEN** **Caller value** is not offered

#### Scenario: Leaving the rule returns the condition to a literal

- **GIVEN** a condition compared with the caller's project
- **WHEN** the user changes the operator to **is one of**
- **THEN** the compared value is an empty literal and the condition counts as unfinished

#### Scenario: A caller-value limit is saved as a parameter

- **WHEN** the user builds `project_id` **Equals** the caller's project and saves
- **THEN** the entry sent carries `rows` with a `filter` whose `eq` arguments are the field `project_id` and `{"type":"param","name":"caller.project"}`

#### Scenario: A caller value with nothing picked cannot be saved

- **GIVEN** a condition set to **Caller value** with no value picked
- **THEN** the editor says an unfinished condition is not stored, and **Save role** is disabled

#### Scenario: A stored caller-value policy is listed and opens visually

- **GIVEN** a role whose stored row limit compares `user_hash` with `caller.user_hash`
- **WHEN** the Access tab renders
- **THEN** the role's Rows column reads `user_hash = caller.user_hash`
- **AND WHEN** the user opens the role
- **THEN** the row-limit editor shows the condition in the visual view with **Caller value** chosen

#### Scenario: A refused parameter is reported with the service's message

- **GIVEN** the JSON view holds a predicate with a parameter the service does not accept
- **WHEN** the user saves and the request answers `422`
- **THEN** an error notification shows the service's message

#### Scenario: The Query Builder does not offer a caller value

- **WHEN** the user edits a condition in the Query Builder's Filter section
- **THEN** no **Caller value** choice is offered

### Requirement: Column limit of a role

The role drawer SHALL let a role be limited to some of the table's columns, as the step **Which columns can it see?** with the choices **All columns** and **Only some columns**. The step SHALL be offered only while **Get**, **Read** or **Modify** is held, stored or implied, because a column limit narrows what a role sees of a table it can already see. **All columns** SHALL be chosen for a role whose entry has no column limit.

**Only some columns** SHALL reveal a searchable multiple-choice picker of column names. It SHALL offer the table's own stored columns, a sensitive column marked as such, and, on a table that has enrichments, the columns of each enrichment named `<enrichment>.<column>` and labelled with the enrichment they belong to. A note in the step SHALL state that a sensitive column also needs the sensitive clearance, and that the limit applies on every query surface.

A column limit is stored in the role's entry as `columns`: the list of chosen names for **Only some columns**, and `null` for **All columns**. **Only some columns** with no column chosen SHALL NOT be savable, because the service refuses an empty list. A name the stored entry holds that the picker does not know SHALL stay chosen and SHALL be sent back unchanged, so a save made after changing another step never drops it. While the step is not offered, the stored column limit SHALL be sent back unchanged: it still narrows the role by whatever path it sees the table.

When the columns of an enrichment cannot be read, the step SHALL say so beside the picker, and the picker SHALL still offer the table's own columns and the names the entry already holds. A refusal by the service — an unknown column name, `409 column_in_column_policy` — SHALL be an error notification carrying the service's message and request id, with the drawer open and the input intact.

The roles table SHALL state each role's column limit in a **Columns** column: **All columns** for an entry with none, otherwise the number of columns the entry lists followed by their names, the full text reachable from the cell when it does not fit.

#### Scenario: The step is offered with a verb that shows the table

- **WHEN** only **Write** is selected
- **THEN** the **Which columns can it see?** step is not offered
- **AND WHEN** **Get** is selected
- **THEN** it is offered with **All columns** chosen for a role that has no column limit

#### Scenario: A column limit is saved with the entry

- **WHEN** the user selects **Read**, chooses **Only some columns**, picks `model` and `project_id`, and saves
- **THEN** the entry sent carries `columns` with those two names
- **AND** the roles table shows the role with **2 columns** and the two names

#### Scenario: All columns removes the limit

- **GIVEN** a role whose entry lists columns
- **WHEN** the user chooses **All columns** and saves
- **THEN** the entry sent carries `columns` as `null`, and the roles table shows **All columns**

#### Scenario: An empty choice cannot be saved

- **WHEN** **Only some columns** is chosen and no column is picked
- **THEN** **Save role** is disabled

#### Scenario: Enrichment columns are offered under their enrichment

- **GIVEN** a source table with an enrichment `payload` that stores the column `request_body`
- **WHEN** the user opens the column picker
- **THEN** `payload.request_body` is offered, labelled as a column of `payload`, beside the table's own columns

#### Scenario: A stored name the picker does not know is kept

- **GIVEN** a role whose entry lists a column name the picker does not offer
- **WHEN** the user changes only the sensitive switch and saves
- **THEN** the entry sent still lists that name

#### Scenario: A limit is kept while its step is hidden

- **GIVEN** a role whose entry lists columns and holds `read` only
- **WHEN** the user deselects **Read**, selects **Write**, and saves
- **THEN** the entry sent carries the same `columns`

#### Scenario: A refused column is reported with the service's message

- **WHEN** the request answers `422` naming a column
- **THEN** an error notification shows the service's message and request id, and the drawer stays open with the choice intact

### Requirement: A role changed by someone else is not overwritten

Every request that changes an entry SHALL carry the access `generation` the tab last received — from `GET /v1/tables/{name}/access` or from the response to its own last save — as `generation` in the body of a `PUT` and as the `generation` query value of a `DELETE`.

When a save answers `409 access_conflict`, nothing was stored and the role was changed since the tab read it. The drawer SHALL stay open, SHALL state in an error banner that the role was changed by someone else since it was opened, SHALL disable **Save role**, and SHALL offer **Reload role**. **Reload role** SHALL read the table's access again and reset every step of the drawer to the role's stored entry, or to an entry with nothing granted when the role no longer has one, after which **Save role** works again. The user's unsaved input is discarded by the reload and not before it. A removal that answers `409 access_conflict` SHALL show an error notification carrying the service's message, close the dialog, read the access again, and leave the role listed as it is now stored.

When a save or a removal answers `409 table_busy`, an error notification SHALL carry the service's message, the drawer or dialog SHALL stay as it was with its action still offered, and repeating the action SHALL send the same request again.

A change made by someone else to another role SHALL NOT keep this role from being saved.

#### Scenario: A save carries the generation that was read

- **GIVEN** the access read answered `generation` 7
- **WHEN** the user saves a role
- **THEN** the request body carries `generation` 7
- **AND WHEN** the response carries `generation` 8 and the user saves another role without reloading
- **THEN** that request does not answer a conflict because of the first save

#### Scenario: A conflicting save is not repeated blindly

- **WHEN** a save answers `409 access_conflict`
- **THEN** the drawer stays open with an error banner saying the role was changed by someone else, **Save role** is disabled, and **Reload role** is offered
- **AND** the roles table is unchanged

#### Scenario: Reload role shows what is stored

- **GIVEN** the conflict banner is shown
- **WHEN** the user chooses **Reload role**
- **THEN** the access is read again, the drawer's steps show the role's stored entry, the banner is gone, and **Save role** is enabled once something is changed

#### Scenario: A busy table can be retried

- **WHEN** a save answers `409 table_busy`
- **THEN** an error notification shows the service's message, the drawer stays open with the input intact, and **Save role** is still offered

#### Scenario: A conflicting removal keeps the role

- **WHEN** a removal answers `409 access_conflict`
- **THEN** an error notification shows the service's message, the dialog closes, and the roles table shows the role as it is now stored

### Requirement: Access warnings are shown whenever the tab is loaded

The Access tab SHALL show the warnings the service reports in `ineffective_grants` of `GET /v1/tables/{name}/access` on every load, and not only after a save. It SHALL show each item's `message` verbatim and SHALL NOT decide by itself whether a configuration deserves a warning.

Items whose `role` is `*` SHALL be shown as a warning banner above the roles table, one entry per item in the order the service returned them, because they concern every caller of the table. Items of any other role SHALL be shown on that role's row: a warning indicator in the Role cell whose accessible name carries the messages, which are also shown on hover. A table whose read reports no item SHALL show neither.

After a successful save or removal the tab SHALL read the access again, so that a warning which depends on another role's entry appears or disappears without a page reload.

#### Scenario: A table open to everyone carries a standing warning

- **GIVEN** the access read reports an item for `*` with the reason `everyone_reads_all_rows`
- **WHEN** the Access tab is opened, and again after the page is reloaded
- **THEN** a warning banner above the roles table shows that item's `message`

#### Scenario: Several warnings of Everyone are listed together

- **GIVEN** the read reports `lifts_row_policies` and `everyone_reads_all_rows` for `*`
- **THEN** the banner shows both messages, in the order returned

#### Scenario: A provider role's warning is shown on its row

- **GIVEN** the read reports an item for `team-x` with the reason `already_global`
- **THEN** the row of `team-x` shows a warning indicator whose message is that item's `message`
- **AND** no banner is shown above the roles table for it

#### Scenario: A warning caused by another role appears after a save

- **GIVEN** `*` holds `read` with no row limit and no other role has a row limit
- **WHEN** the user saves a row limit for `team-x`
- **THEN** the access is read again and the banner shows the `lifts_row_policies` message the read now reports

#### Scenario: No warning, no banner

- **WHEN** the read reports an empty `ineffective_grants`
- **THEN** no banner and no row indicator is shown

### Requirement: An enrichment table's read access is set on its source

On a table of the enrichment type the Access tab SHALL state, above the roles table, that who can read the enrichment, which rows and which columns is decided by its source table's access, naming the source and linking to its detail page.

The role drawer on an enrichment SHALL offer **Write** and **Modify** only: **Get** and **Read** SHALL be locked and unselected with the reason that read access comes from the source table, and the sensitive, row and column steps SHALL NOT be offered. An entry saved for an enrichment SHALL carry no privilege other than `write` and `modify`, and `rows` and `columns` as `null`. The system-table lock of **Write** and **Modify** SHALL apply to a system enrichment as to any system table.

In the roles table of an enrichment the Rows and Columns cells SHALL read **Set on source** for every role.

A `409 enrichment_follows_source` the service still returns SHALL be an error notification carrying the service's message and request id.

#### Scenario: The tab points at the source

- **WHEN** the Access tab of an enrichment whose source is `usage` is opened
- **THEN** a note says that read access, rows and columns are set on `usage`, with a link to that table

#### Scenario: Only Write and Modify can be granted

- **WHEN** the drawer is opened on an enrichment
- **THEN** **Get** and **Read** are locked with the stated reason, **Write** and **Modify** are selectable, and no sensitive, row or column step is shown

#### Scenario: The entry sent holds nothing the source decides

- **WHEN** the user grants **Modify** to a role on an enrichment and saves
- **THEN** the entry sent holds `modify` only, with `rows` and `columns` `null`

#### Scenario: The roles table does not state rows or columns

- **WHEN** the roles table of an enrichment renders
- **THEN** every row's Rows and Columns cells read **Set on source**

### Requirement: Columns restricted badge

A table whose `permissions.columns_restricted` is true SHALL show a **Columns restricted** badge on the table detail header beside the status badge, and in the Tables catalog row beside the table name, next to the **Rows restricted** badge when both apply. The detail header badge SHALL carry a tooltip stating that a column limit hides some of the table's columns from the user on every query surface. The hidden columns SHALL NOT be named or requested for this user. A table whose `columns_restricted` is false or missing SHALL show no such badge.

The badge SHALL be shown to every viewer the service reports restricted, whether or not the viewer can manage access.

#### Scenario: A column-restricted user sees the badge

- **WHEN** a table reports `permissions.columns_restricted = true`
- **THEN** the detail header and the catalog row each show **Columns restricted**
- **AND** hovering or focusing the header badge shows the explanation

#### Scenario: Both restrictions are shown side by side

- **WHEN** a table reports `rows_restricted = true` and `columns_restricted = true`
- **THEN** both badges are shown

#### Scenario: An unrestricted user sees no badge

- **WHEN** a table reports `columns_restricted = false` or omits it
- **THEN** no Columns restricted badge is shown

### Requirement: Limits are stated not to carry over to derived tables

While the role drawer has a row limit or a column limit chosen, it SHALL state, once, that tables which pipelines build from this table do not inherit the limit and need access entries of their own: in the column step when a column limit is chosen, otherwise in the row step. The note SHALL be general: it SHALL NOT list those tables and SHALL cause no request.

#### Scenario: The note accompanies a row limit

- **WHEN** the user chooses **Only some rows**
- **THEN** the row step says that tables built from this one by pipelines need their own access entries

#### Scenario: The note accompanies a column limit

- **WHEN** the user chooses **Only some columns**
- **THEN** the column step says the same

#### Scenario: Both limits carry one note

- **WHEN** the user chooses **Only some rows** and **Only some columns**
- **THEN** the note is shown once, in the column step

#### Scenario: No limit, no note

- **WHEN** **All rows** and **All columns** are chosen
- **THEN** the note is not shown

### Requirement: Role drawer edits one role's entry

The Access tab SHALL edit a role in a **drawer** that opens over the right edge of the page, keeps the roles table visible, and closes with its close control, with Escape, and with **Cancel**. The drawer SHALL hold the following steps in order, each addressable by a numbered heading:

1. **Role**: for a new role, a single-choice picker over the role catalog described in "Role catalog for the drawer", offering only roles that have no entry on the table, preceded by the **Everyone** grantee while it has no entry (see "Everyone grantee on the Access tab"); for an existing role, the role's name, read-only. A role that already has an entry is edited by selecting its row.
2. **What it can do**: shown only once a role is chosen (always, for an existing role); four selectable cards — **Get**, **Read**, **Write**, **Modify**. **Get** SHALL show as held, with the note that it comes from **Read** or **Modify**, while either is selected, and SHALL then be neither separately togglable nor stored by this save unless it was already stored.
3. **Sensitive columns**: a switch that grants the sensitive clearance, naming the table's sensitive columns. A note beneath it SHALL state that the clearance belongs to the role and covers everything it can do on this table. This step SHALL be offered only while **Get**, **Read** or **Modify** is held, stored or implied, because the clearance authorizes nothing by itself.
4. **Which rows can it read?**: **All rows** or **Only some rows**. This step SHALL be offered only while **Read** is selected. **Only some rows** reveals the row-limit editor (see "Row limit of a role"). A note in this step SHALL state that the limit also applies to SQL, CSV export and Flight SQL.
5. **Which columns can it see?**: **All columns** or **Only some columns** (see "Column limit of a role"). Its heading SHALL be numbered 4 while the row step is not offered, so the visible steps are numbered without a gap.

On a `system` table, **Write** and **Modify** SHALL be locked and unselected, with the reason that the service feeds system tables so they cannot be written to or changed, and that read access and limits work as on any table. Steps 3, 4 and 5 SHALL work as on any other table. An enrichment table narrows the drawer as "An enrichment table's read access is set on its source" states.

The footer SHALL offer the actions **Cancel** and **Save role**.

**Save role** SHALL be disabled until the role is chosen and at least one privilege is held or a row or column limit is set, and while a request is in flight. It SHALL send one request, `PUT /v1/tables/{name}/access` with the role as the URL-encoded `role` query value, whose body is the role's whole entry: the `generation` (see "A role changed by someone else is not overwritten"), the selected `privileges`, `rows` and `columns`. The privileges, the row limit and the column limit of a role are therefore stored together or not at all. No other role's entry SHALL be read for, or sent with, the save.

A successful save SHALL show a success notification, update the roles table from the service's response, and close the drawer, unless the response reports grants that change nothing (see "Drawer reports grants that change nothing"). A save that fails SHALL show an error notification carrying the service's message and request id, SHALL leave the drawer open with the user's input intact, and SHALL change nothing in the roles table.

Turning **Read** off SHALL leave the role's existing row limit untouched — the entry is sent with the stored `rows` — because that limit still narrows the role if it reads the table by another path, and removing it would widen the role's access.

#### Scenario: Adding a role grants Read and implies Get

- **WHEN** the user chooses **Add role**, picks `team-z`, selects **Read**, and saves
- **THEN** one `PUT /access?role=team-z` is sent whose `privileges` hold `read` and not `get`
- **AND** the roles table shows `team-z` with a full **Read** mark and an implied **Get** mark

#### Scenario: Only the edited role is sent

- **GIVEN** the table has entries for `team-x` and `pii-analysts`
- **WHEN** the user grants **Write** to `ingest-bot` and saves
- **THEN** the only request names `ingest-bot`, and the access is not read before it

#### Scenario: A role name is sent as an encoded query value

- **WHEN** the user saves the role `/analytics/viewers`
- **THEN** the request's `role` query value is `%2Fanalytics%2Fviewers`

#### Scenario: The whole entry is stored by one request

- **WHEN** the user selects **Read**, sets a row limit and a column limit, and saves
- **THEN** one request carries `privileges`, `rows` and `columns`
- **AND WHEN** it fails
- **THEN** the roles table shows none of the three as changed

#### Scenario: Nothing below the role is shown until a role is chosen

- **WHEN** the drawer opens on a new role and no role is chosen
- **THEN** only the **Role** step is shown, with no privilege cards
- **AND WHEN** a role is chosen
- **THEN** the **What it can do** step appears

#### Scenario: Sensitive is offered only with a verb

- **WHEN** no privilege is selected
- **THEN** the **Sensitive columns** step is not offered
- **AND WHEN** **Modify** is selected
- **THEN** the step is offered

#### Scenario: The row step is offered only for Read

- **WHEN** only **Write** is selected
- **THEN** the **Which rows can it read?** step is not offered
- **AND WHEN** **Read** is selected
- **THEN** it is offered with **All rows** chosen for a role that has no row limit

#### Scenario: A system table locks Write and Modify

- **WHEN** the drawer is opened on a `system` table
- **THEN** **Write** and **Modify** are locked with the stated reason, and **Read**, the sensitive switch, the row step and the column step behave as on any table

#### Scenario: Turning Read off keeps the row limit

- **GIVEN** a role with a row limit
- **WHEN** the user deselects **Read**, selects **Modify**, and saves
- **THEN** the entry sent carries the stored `rows` unchanged

#### Scenario: A failed save keeps the drawer open

- **WHEN** `PUT /access` fails
- **THEN** an error notification shows the service's message and request id
- **AND** the drawer stays open with the selections unchanged and the roles table unchanged

#### Scenario: The drawer closes with Escape

- **WHEN** the drawer is open and the user presses Escape
- **THEN** it closes without sending a request

### Requirement: Row limit of a role

When the user chooses **Only some rows**, the drawer SHALL show a row-limit editor that builds a predicate over the table's own columns. The editor SHALL be the filter-condition editor of the Query Builder's Filter section, shared rather than duplicated, and SHALL show the same condition and group controls, operators, value inputs and operator rules for the same column types. It SHALL NOT depend on a Query Builder's state: its columns SHALL be the table's stored columns — sensitive columns included, whatever the viewer sees — and it SHALL offer no function operand, no aggregate, and no parameter other than the caller values of "Caller value operand in the row-limit editor", because the service refuses a row limit that uses them. A column the table does not store, including a dotted enrichment field, SHALL NOT be offered.

The editor SHALL also offer a **JSON** view of the same predicate in the service's stable filter serialization — the one the Query Builder's JSON view uses — and a predicate that nests deeper than the visual editor can hold SHALL open in the JSON view with a note saying why, without changing it. Editing the predicate in either view SHALL keep the other in step when the predicate is representable visually.

The row limit is stored in the role's entry as `rows`: `{"filter": …}` for **Only some rows**, and `null` for **All rows**. **Only some rows** with an empty predicate SHALL NOT be savable. A visual predicate holding a condition that names no column, a condition compared with a blank literal value (other than an explicit null comparison), an **is one of** condition with no non-blank item, or a nested group with no members, SHALL NOT be savable either, and the editor SHALL say so: serialization skips such an element, so what would be stored is wider than what the editor shows. An invalid JSON predicate SHALL NOT be sent, and leaving the JSON view for text that is not a filter (an empty or blank document is an empty predicate, not such text) SHALL keep the JSON view with a message of its own, distinct from the one for a predicate that is too deep.

A predicate the service refuses SHALL store nothing of the entry: the drawer SHALL stay open with the input intact and **Save role** still offered, and an error notification SHALL carry the service's message — which names the offending field for a `422`. A predicate the service rejects for a field the user can see in JSON SHALL have that field highlighted there when the service names it.

#### Scenario: A row limit is saved with the grants

- **WHEN** the user selects **Read**, chooses **Only some rows**, builds `project_id is one of Z-PRJ-3, Z-PRJ-4`, and saves
- **THEN** one `PUT /access` is sent whose `rows` carries a `filter` for that predicate

#### Scenario: Switching to All rows removes the limit

- **GIVEN** a role with a row limit
- **WHEN** the user chooses **All rows** and saves
- **THEN** the entry sent carries `rows` as `null`

#### Scenario: A rejected row limit stores nothing

- **GIVEN** the save answers `422` naming `region`
- **THEN** an error notification shows the service's message
- **AND** the drawer stays open, the roles table is unchanged, and the footer action still reads **Save role**
- **AND** `region` is highlighted in the JSON view

#### Scenario: A deeply nested predicate opens as JSON

- **GIVEN** a role whose stored predicate nests deeper than the visual editor holds
- **WHEN** the drawer opens on it
- **THEN** the row-limit editor shows the JSON view with a note that the predicate is too deep for the visual editor, and the predicate is unchanged

#### Scenario: Only the table's own columns are offered

- **WHEN** the user adds a condition
- **THEN** the column picker lists the table's stored columns, including a sensitive column, and no dotted enrichment field

#### Scenario: Function operands are not offered

- **WHEN** the user edits a condition in the row-limit editor
- **THEN** no function operand is offered for either side

#### Scenario: An unfinished condition keeps the limit from being saved

- **GIVEN** one condition on `project_id` is filled and a second condition has no column chosen
- **THEN** the editor says an unfinished condition is not stored, and **Save role** is disabled

#### Scenario: A condition with a blank value cannot be saved

- **GIVEN** a condition on `status` with the operator **Equals** and an empty value
- **THEN** the editor says an unfinished condition is not stored, and **Save role** is disabled
- **AND WHEN** the user fills the value
- **THEN** **Save role** is enabled

#### Scenario: An explicit null comparison is complete

- **WHEN** the user compares a column with null instead of typing a value
- **THEN** the condition is complete and **Save role** is enabled

#### Scenario: An empty JSON document returns to the visual view

- **WHEN** no condition was added, the user switches to the JSON view, and then back to the visual view
- **THEN** the visual view returns with no conditions and no message, and the empty document is not treated as invalid JSON

#### Scenario: Text that is not a filter keeps the JSON view with its own message

- **WHEN** the JSON text is not a filter and the user switches to the visual view
- **THEN** the JSON view stays, with a message that the JSON is not a valid filter, not the too-deep message

#### Scenario: An empty predicate cannot be saved

- **WHEN** **Only some rows** is chosen and no condition has been added
- **THEN** **Save role** is disabled

### Requirement: Tables catalog grid, filters and row actions

The Tables page SHALL render the tables the page fetched as a grid whose columns, in order, are name, description, type, source, column count, lifecycle status, and system, followed by the row action menu. The **source** column SHALL show the table an enrichment enriches and SHALL be blank for a source table, which enriches nothing. The column count SHALL be right-aligned in its header and its cells, as every numeric column in the console is. The type SHALL be shown as a round, tinted pill coloured by table type, so a source and an enrichment read as different at a glance. The system column SHALL show a System indicator for a system-owned table and nothing otherwise. The status SHALL be shown with the table status badge (Draft / Published / Failed). Clicking a row (other than the actions column) SHALL navigate to that table's detail page.

The grid SHALL sit inside the page surface with a 24px gutter on every side; its header row and filter row SHALL be 40px high and its body rows 56px; every header, filter and body cell SHALL carry 12px of horizontal padding, except the row-actions column, which is 40px wide and centres its button. The name, type and source columns SHALL have fixed widths of 300px, 160px and 200px, the columns, status and system columns 120px, and the description SHALL take the remaining width.

Every data column SHALL carry a column filter in a filter row under the headers, filtering the rows the page already holds. The name, description, type and source columns SHALL offer a search input that matches rows containing the typed text; the column count, status and system columns SHALL offer their filter control without an input. Each filter SHALL be reachable and operable by keyboard.

Each row SHALL offer an action menu (one kebab icon) with an **open in new tab** entry and a **delete** entry, mirroring the columns grid's own per-row action menu. **Open in new tab** SHALL open the table's detail page in a new browser tab. The **delete** entry SHALL be drawn in the theme's error colour, icon and label, and SHALL be hidden for system-owned tables, so their menu holds only **open in new tab**; delete's confirmation dialog SHALL use the danger (red confirm) variant. The row menu SHALL NOT offer an edit entry. The header SHALL provide one **Create** action that opens the create-table popup (see "Create table (source or enrichment)"). After a successful create or delete the catalog SHALL refresh client-side.

#### Scenario: Catalog lists tables with navigation

- **WHEN** the catalog renders with tables
- **THEN** each table appears as a row with its name, description, type, source table, column count, status badge, and System indicator where it applies, in that column order
- **AND** clicking a table's name link navigates to that table's detail page
- **AND** clicking elsewhere in the row does not navigate

#### Scenario: Catalog names the source table an enrichment enriches

- **WHEN** the catalog lists an enrichment table alongside a source table
- **THEN** the enrichment's row shows the name of the table it enriches in the source column
- **AND** the source table's row leaves that cell blank

#### Scenario: Source and enrichment tables carry different type tags

- **WHEN** the catalog lists a source table and an enrichment table
- **THEN** each row's type tag states its type
- **AND** the two tags differ in colour

#### Scenario: Draft and published tables are visually distinct

- **WHEN** the catalog lists a `PENDING`/`FAILED` table and an `ACTIVE` table
- **THEN** the draft/failed table shows a non-active status badge and the active table shows the "Published" badge

#### Scenario: A text filter narrows the rows

- **WHEN** the user types text into the name column's filter input
- **THEN** only the rows whose name contains that text remain
- **AND** clearing the input restores every row

#### Scenario: A column without a search input still filters

- **WHEN** the user opens the status column's filter control and picks a status
- **THEN** only the rows with that status remain

#### Scenario: Row action menu offers open in new tab and delete

- **WHEN** a non-system row's action menu is opened
- **THEN** it offers an open-in-new-tab entry and a delete entry
- **AND** it offers no edit entry

#### Scenario: Delete is drawn as a dangerous entry

- **WHEN** a non-system row's action menu is opened
- **THEN** the delete entry's icon and label use the theme's error colour
- **AND** the open-in-new-tab entry keeps the standard colours

#### Scenario: The column count is right-aligned

- **WHEN** the catalog renders
- **THEN** the Columns header and every column count are right-aligned within their cells

#### Scenario: A system table's row offers only open in new tab

- **WHEN** a system-owned table's row action menu is opened
- **THEN** it offers an open-in-new-tab entry
- **AND** it offers no delete entry

#### Scenario: Open in new tab

- **WHEN** the user activates a row's open-in-new-tab entry
- **THEN** that table's detail page opens in a new browser tab
- **AND** the catalog stays on screen

#### Scenario: Delete a table

- **WHEN** the user activates a row's delete action and confirms in the red confirmation dialog
- **THEN** the table is deleted and the catalog refreshes
- **AND** a failure surfaces an error notification without navigating away

### Requirement: Table status badge

The UI SHALL surface a table's lifecycle `status` (`PENDING`, `ACTIVE`, `FAILED`) with a status badge (an enum→label and enum→color-token mapping rendered as an uppercase rounded pill). The badge SHALL render `PENDING` as "Draft", `ACTIVE` as "Published", and `FAILED` as "Failed", using the theme color tokens (warning / success / error respectively). Only the label of `ACTIVE` differs from the status value the service reports; the value itself SHALL NOT change. The badge SHALL appear in the table detail header and in the catalog grid. The UI SHALL NOT poll for status — status changes only in response to the user's own schema-definition submission, and the badge reflects the last fetched definition.

#### Scenario: Detail header shows the status badge

- **WHEN** the table detail view renders
- **THEN** a status badge for the table's current `status` is shown next to the title

#### Scenario: An active table reads as Published

- **WHEN** a table's `status` is `ACTIVE`
- **THEN** its badge renders the "Published" (success) state
- **AND** a `PENDING` table still reads "Draft" and a `FAILED` table still reads "Failed"

### Requirement: An active table's catalog metadata has no editing surface

No catalog or detail surface SHALL offer editing of an `ACTIVE` table's catalog metadata — its `description` and its per-table `tag_order`. The catalog list's row action menu SHALL NOT offer an edit entry, and the table detail view SHALL NOT present a description or tag-order editing surface for an `ACTIVE` table.

A `PENDING`/`FAILED` table keeps one route to its metadata: the detail view's draft JSON document (see "A table draft can be authored as a JSON document") SHALL carry `description` and `tag_order`, and a save from that surface SHALL submit them through `updateTable` (`PUT /v1/tables/{name}`) before the schema request, as "Publishing a table draft as metadata then schema" specifies. `tag_order` keeps merge-patch semantics there: an empty order clears it and an absent member leaves the stored value unchanged.

#### Scenario: The catalog offers no metadata editing

- **WHEN** the catalog row action menu of any table is opened
- **THEN** it offers no entry that edits the table's description or tag order

#### Scenario: A draft's metadata is submitted from the detail view, an active table's is not

- **WHEN** a `PENDING`/`FAILED` table is saved from the detail view's JSON editor with a `description` and a `tag_order` in the document
- **THEN** `updateTable` is sent carrying those two members
- **AND** the detail view of an `ACTIVE` table offers no description or tag-order editing surface

### Requirement: Publish a table schema from the column-by-column surface

For a not-yet-materialized table (`status` `PENDING` or `FAILED`), the table detail view SHALL present a schema-definition surface in place of the live column surface. The surface SHALL let the user define the whole physical schema: for a **source**, a repeatable set of columns (a single **Name** field, used as both the column's exposed name and its physical source name since the two are always equal at definition time, type, nullable, optional tag, optional display name, optional description, optional sensitive flag, and — for a column typed Array — a required element type), an ordering key chosen from the declared columns that can key a table, an optional partition (a temporal column + a day/month/year granularity), and an optional scan-metadata pair (`identity_column` and `version_column`); for an **enrichment**, its columns plus a grain key chosen from those of its source table's columns that can key a table. Cardinality SHALL NOT be user-selectable — the enrichment submission SHALL send the single supported value (`zero_or_one`). Column rows SHALL be validated for identifier grammar, uniqueness, tag length, display-name length, and description length exactly as the create/add-columns editor validates today, against both the exposed-name and source-name uniqueness constraints (which the merged Name field satisfies identically).

The same document MAY instead be authored as JSON — see "A table draft can be authored as a JSON document" — in which case that requirement's seeding rule, publish gate and submission sequence apply and the rules in this requirement's remaining paragraphs govern the column-by-column surface only.

The **display name** and **description** fields SHALL be optional and SHALL be presented inline on the column row alongside its other fields, with field labels rendered on the first row only, as the row's existing fields already are. A blank value SHALL be valid and SHALL be omitted from the submitted column, exactly as a blank tag is — the service treats an absent metadata field as "not set". A display name longer than 128 characters or a description longer than 1024 characters SHALL be rejected client-side with a per-row validation message and SHALL disable Publish, because the service answers 422 for either (the same caps and the same message the per-column edit modal already applies).

An Array-typed column row's **Value** cell (see "A draft's column rows carry one Value column") SHALL be an element-type selector, restricted to the scalar column types — no Array, Object or Map element (no nested arrays, objects or maps). Submitting a row typed Array without an element type SHALL be rejected client-side (the backend also rejects it, 422). An Array-typed row's Nullable control SHALL be disabled and forced off — the backend rejects a nullable array column. An Object-typed row's Nullable control SHALL be disabled and forced off in the same way, because the backend rejects a nullable object column (the store has no nullable form of its JSON type). A Map-typed row's Nullable control SHALL be disabled and forced off for the same reason — the store has no nullable map, and an absent bag is written as the empty map `{}`. Retyping a row to Object or Map SHALL switch its Nullable off.

For a **source** table, the Partition column field's label SHALL carry an info affordance whose text includes the fact that only non-nullable Date/Timestamp-typed columns are selectable, since that restriction is not otherwise visually obvious; the affordance and the rest of its text follow "Table schema keys are explained where they are chosen and where they are read". The Granularity field SHALL be rendered only once a partition column is selected, and SHALL then be **required**: it SHALL offer only the day, month and year choices (no "none" choice, since a partition without a granularity cannot be defined), it SHALL be marked required, and while it is empty it SHALL show a validation message and Publish SHALL be disabled. Deselecting the partition column (including indirectly, by retyping the selected column away from Date/Timestamp) SHALL also clear any chosen granularity.

The key fields SHALL offer only columns the backend accepts as a key, so that a rejection it always answers (422 `validation_error`) cannot be reached from the surface. The **Ordering key** SHALL offer the declared columns that are non-nullable and neither `Object`- nor `Map`-typed (the store defines no comparison over a map, so it cannot key a table). The **Partition column** SHALL offer the declared `Date` and `Timestamp` columns that are non-nullable; a sensitive column remains eligible, because the backend does not reject it. An enrichment's **Grain key** SHALL offer its source table's columns that are neither `Object`- nor `Map`-typed. A column row can still be declared nullable, `Object` or `Map`; it is only not offered as a key.

For a **source** table only, the surface SHALL offer two additional optional selects — **Identity column** and **Version column** — the pair the governed incremental scan pages a source by. An **enrichment** SHALL offer neither (the backend rejects either member for an enrichment with 422). The Identity column options SHALL be the declared columns that are non-nullable, not sensitive and not `Array`-, `Object`- or `Map`-typed (the service refuses any of the three as a scan cursor); the Version column options SHALL be that same set narrowed to `Timestamp`-typed columns (`Date` SHALL NOT be offered — the backend requires `timestamp`). The column chosen as the Identity column SHALL NOT be offered as the Version column, and the column chosen as the Version column SHALL NOT be offered as the Identity column, so one column can never fill both roles; clearing either selection offers its column again in the other select. Both labels SHALL carry an info affordance stating that these values are promises the service does not verify (the version is assigned at ingest, monotonic, and never backdated; the identity is unique per row) — see "Table schema keys are explained where they are chosen and where they are read" for the affordance and the rest of its text.

Because the scan requires **both** members and the backend accepts one alone — producing a table that is permanently unscannable, since `POST /v1/tables/{name}/schema` answers 409 once the table is `ACTIVE` and no `PATCH` member sets the pair — the surface SHALL treat the pair as all-or-nothing: while exactly one of the two is chosen, Publish SHALL be disabled and the empty field SHALL show a validation message naming the other as required alongside it. Choosing neither SHALL be valid and SHALL leave the table unscannable, which is the correct declaration for a source whose row identity is its whole ordering key.

A key selection — the Ordering key, the Partition column, the Identity column and the Version column — SHALL be cleared when the column it references stops qualifying under that field's own rule — removed, retyped, or flipped to nullable or sensitive in the column rows — so the submission can never carry a stale or now-invalid column name. When the referenced column is renamed, the selection SHALL follow it to the new name, in all four fields alike, so that none keeps a name that no longer matches a column; a rename to a blank name SHALL clear the selection. Clearing a Partition column SHALL also clear its granularity. For a `FAILED` table, both selects SHALL be seeded from the values the definition already stores, because an omitted member leaves any stored value unchanged rather than clearing it; when the definition stores either member, both selects SHALL be required (the pair cannot be cleared by re-posting).

While the column-by-column surface is the active one, publishing the schema (the header **Publish** action, once confirmed as "Publishing a draft is confirmed by name" states) SHALL send the whole document via `defineTableSchema` (`POST /v1/tables/{name}/schema`) and SHALL send no other request — that surface has no `description` or `tag_order` field, so a publish from it can never change catalog metadata. `defineTableSchema` defines the schema **and** materializes the table in the same call, and its body replaces the draft stored by "A draft is saved without being published" rather than merging with it. The columns SHALL be submitted in the order their rows are shown. Each submitted column SHALL carry `display_name` and `description` only when the corresponding field is non-blank, and SHALL omit either key otherwise. The submitted payload SHALL carry `identity_column`/`version_column` only when chosen, and SHALL omit either key when unset. Publish SHALL be disabled until the schema is complete for its kind (a source needs at least one valid column, a non-empty ordering key, a granularity whenever a partition column is chosen, and a complete-or-absent scan-metadata pair; an enrichment needs a grain key), since the backend rejects an incomplete submission (422) without persisting it. Publish is offered while the draft is as stored — a saved draft, or a `FAILED` table seeded from its stored definition — so what is published is what was saved, once it is complete; while that gate is unmet the surface SHALL say why, as "An incomplete draft says why it cannot be published" states. "A table draft's header offers Delete and Publish, and Save as draft and Discard once edited" states that this completeness gate governs the column-by-column surface only. On success the view SHALL refresh showing the table `ACTIVE` with its live column surface. On a backend (ClickHouse) failure the table becomes `FAILED`; the detail view SHALL present the same schema-definition surface with an indication that activation failed, allowing the user to adjust the schema and resubmit. While the table is not `ACTIVE`, the write-rows action SHALL NOT be offered.

#### Scenario: Publishing from the column form sends only the schema request

- **WHEN** the column-by-column surface is the active one and the user, having saved it as a complete draft, publishes and confirms
- **THEN** `defineTableSchema` is sent and `updateTable` is not sent

#### Scenario: Publish is gated on a complete schema

- **WHEN** a draft's column-by-column surface is shown and a source table's schema still has no ordering key (or no columns), or an enrichment's schema still has no grain key
- **THEN** the header's Publish action is disabled while the draft is as stored
- **AND** once the schema is complete the Publish action is enabled

#### Scenario: Publish defines and activates the table

- **WHEN** the user publishes a `PENDING` table's complete schema, confirms, and the request succeeds
- **THEN** `defineTableSchema` is sent and the view refreshes showing the table as `ACTIVE` with its live column surface

#### Scenario: Failed activation can be retried

- **WHEN** a table is `FAILED`
- **THEN** the detail view shows the schema-definition surface with a failure indication
- **AND** the user can adjust the schema and publish again, or publish it as it stands

#### Scenario: Enrichment schema hardcodes cardinality

- **WHEN** an enrichment schema is submitted
- **THEN** the payload carries cardinality `zero_or_one` and no cardinality control is rendered

#### Scenario: Array column requires an element type

- **WHEN** the user sets a column row's type to Array and leaves its element type unset
- **THEN** the row shows a validation error and Publish is disabled
- **AND** choosing an element type (a non-array, non-object type) clears the error

#### Scenario: Array column cannot be nullable

- **WHEN** a column row's type is Array
- **THEN** its Nullable control is disabled and shows off
- **AND** the built column payload does not send `nullable: true` for that row

#### Scenario: Object column cannot be nullable

- **WHEN** a column row's type is Object
- **THEN** its Nullable control is disabled and shows off
- **AND** the built column payload does not send `nullable: true` for that row
- **AND** a row that had Nullable on and is then retyped to Object shows it off

#### Scenario: Map column cannot be nullable

- **WHEN** a column row's type is Map
- **THEN** its Nullable control is disabled and shows off
- **AND** the built column payload does not send `nullable: true` for that row
- **AND** a row that had Nullable on and is then retyped to Map shows it off

#### Scenario: Map is not an element type

- **WHEN** a column row is typed Array
- **THEN** its element-type selector offers neither Array, Object, Enum nor Map

#### Scenario: A column row offers display name and description

- **WHEN** a `PENDING` table's schema-definition surface renders its column rows
- **THEN** each row offers an optional Display name field and an optional Description field alongside its other fields
- **AND** only the first row shows the two field labels

#### Scenario: Authored display name and description are submitted

- **WHEN** the user fills a column's Display name with "Total tokens" and its Description with "Prompt plus completion tokens" and publishes a complete schema
- **THEN** that column in the submitted payload carries `display_name` "Total tokens" and `description` "Prompt plus completion tokens"

#### Scenario: Blank display name and description are omitted

- **WHEN** the user leaves a column's Display name and Description empty (or types only whitespace) and publishes
- **THEN** that column in the submitted payload carries neither a `display_name` nor a `description` key

#### Scenario: Over-cap display name or description blocks Publish

- **WHEN** a column row's Display name exceeds 128 characters, or its Description exceeds 1024 characters
- **THEN** that field shows a length validation message and Publish is disabled
- **AND** shortening the value within its cap clears the message and re-enables Publish

#### Scenario: A FAILED table seeds the authored display name and description

- **WHEN** the schema-definition surface renders a `FAILED` table whose stored definition has columns carrying `display_name` and `description`
- **THEN** each column row is seeded with those values, so resubmitting does not silently drop them

#### Scenario: Partition column restriction is explained via a tooltip

- **WHEN** a source table's schema-definition surface renders
- **THEN** the Partition column field's label carries a focusable info affordance
- **AND** its hint text states that only non-nullable Date/Timestamp columns are selectable

#### Scenario: Granularity is hidden until a partition column is chosen

- **WHEN** no partition column is selected
- **THEN** the Granularity field is not rendered
- **AND** selecting a partition column reveals it

#### Scenario: A chosen partition column requires a granularity

- **WHEN** the author selects a partition column and has not chosen a granularity
- **THEN** the Granularity field is marked required and shows a validation message, and Publish is disabled
- **AND** its choices are day, month and year, with no "none" choice
- **AND** choosing a granularity clears the message and enables Publish once the rest of the schema is complete

#### Scenario: Retyping the selected partition column clears granularity too

- **WHEN** the column currently selected as the partition column is retyped away from Date/Timestamp
- **THEN** the partition column selection is cleared
- **AND** the previously chosen granularity is cleared, and the Granularity field is hidden again

#### Scenario: Scan-metadata selects are offered for a source only

- **WHEN** a `PENDING` **source** table's schema-definition surface renders
- **THEN** an Identity column and a Version column select are shown, each optional and each with an info affordance on its label
- **AND** a `PENDING` **enrichment** table's surface shows neither

#### Scenario: Scan-metadata options are restricted to columns the scan can page by

- **WHEN** the declared column rows include a non-nullable `timestamp`, a nullable `timestamp`, a sensitive `timestamp`, a non-nullable `date`, and a non-nullable `string`
- **THEN** the Identity column options are the non-nullable, non-sensitive columns (the `timestamp`, the `date`, and the `string`)
- **AND** the Version column options are only the non-nullable, non-sensitive `timestamp` column

#### Scenario: Declaring both members submits both

- **WHEN** the user chooses an Identity column and a Version column and submits
- **THEN** Publish is enabled and the payload carries both `identity_column` and `version_column`

#### Scenario: Declaring neither member is valid

- **WHEN** the user leaves both scan-metadata selects empty and the rest of the source schema is complete
- **THEN** Publish is enabled and the payload carries neither `identity_column` nor `version_column`

#### Scenario: Declaring exactly one member blocks Publish

- **WHEN** the user chooses an Identity column and leaves the Version column empty (or the reverse)
- **THEN** Publish is disabled and the empty field shows a validation message naming the other member as required alongside it
- **AND** clearing the chosen one, or choosing the missing one, re-enables Publish

#### Scenario: A scan-metadata selection is cleared when its column stops qualifying

- **WHEN** the column currently chosen as the Version column is retyped away from `Timestamp`, removed, or flipped to nullable or sensitive
- **THEN** the Version column selection is cleared, so the submission cannot carry a stale or invalid column name

#### Scenario: The Ordering key offers only columns that can key a table

- **WHEN** the declared column rows include a nullable `string`, a non-nullable `string`, a non-nullable `object`, and a `map`
- **THEN** the Ordering key options are only the non-nullable `string`

#### Scenario: The Partition column offers only non-nullable temporal columns

- **WHEN** the declared column rows include a non-nullable `timestamp`, a nullable `timestamp`, a sensitive non-nullable `date`, and a non-nullable `string`
- **THEN** the Partition column options are the non-nullable `timestamp` and the sensitive non-nullable `date`

#### Scenario: An enrichment's Grain key excludes Object columns of its source

- **WHEN** an enrichment's source table has a `string` column and an `object` column
- **THEN** the Grain key options include the `string` column and exclude the `object` column
- **AND** a `map` column of the source is excluded the same way

#### Scenario: A non-scalar column is not offered as the Identity column

- **WHEN** the declared column rows include a non-nullable, non-sensitive `string`, an `array`, an `object` and a `map`
- **THEN** the Identity column options include the `string` and exclude the `array`, the `object` and the `map`

#### Scenario: An Ordering key or Partition selection is dropped when its column stops qualifying

- **WHEN** the column chosen in the Ordering key or as the Partition column is flipped to nullable, or the Ordering key's column is retyped to `object` or `map`
- **THEN** that selection is removed, and the removed Partition column also clears its granularity
- **AND** the submission carries neither the stale key nor the stale granularity

#### Scenario: Renaming a column carries every selection that references it

- **WHEN** a column chosen as the Ordering key, the Partition column, the Identity column or the Version column is renamed
- **THEN** each of those fields shows the new name and keeps its selection
- **AND** the Ordering key shows no tag for the old name

#### Scenario: Renaming a selected column to a blank name clears the selection

- **WHEN** the name of a column chosen in any of the four key fields is cleared to blank
- **THEN** that selection is cleared

#### Scenario: Identity and Version never offer the same column

- **WHEN** a column is chosen as the Identity column, and it is also a non-nullable, non-sensitive `timestamp`
- **THEN** the Version column options do not include it
- **AND** clearing the Identity column offers it as a Version column again
- **AND** choosing a Version column removes it from the Identity column options in the same way

#### Scenario: A FAILED table's stored pair is seeded and cannot be cleared

- **WHEN** the schema-definition surface renders a `FAILED` source whose definition already stores `identity_column` and `version_column`
- **THEN** both selects are seeded with those stored values
- **AND** both are required, because omitting a member on re-post leaves the stored value unchanged rather than clearing it

### Requirement: An enum column declares a closed, ordered value list

The column-type vocabulary the schema editors offer SHALL include **enum**, a string column whose value set is
closed. It SHALL be offered wherever a column is declared — the schema-definition surface of a `PENDING`/`FAILED`
table and the Add column panel of an `ACTIVE` one — and for both **source** and **enrichment** tables, since
the service accepts it on either. The two surfaces present the value list differently, as stated below; the
rules about the values themselves are the same on both.

On the schema-definition surface, a column row typed enum SHALL fill its **Value** cell (see "A draft's column
rows carry one Value column") with a **required** control that opens the **values panel**; the panel is specified
in "An enum column's values are authored in a side panel on the draft surface". On the Add column panel, the Values
field SHALL be a **required** list of entries in place of the element-type field an Array column offers, as stated in
"A published table's columns are added in a side panel". Either control SHALL present the declared
values as an **ordered** list the user can reorder, because a value's position in the list becomes its numeric id
in the physical type and the column therefore sorts in **declared order, not alphabetically**. Either control
SHALL state that ordering consequence, since nothing about a list of values otherwise suggests it. On the panel the
statement SHALL sit beneath the value list, so it reads as being about that column's values; a panel for a column
that is not an enum SHALL carry no such statement.

Each value SHALL be validated client-side against the service's rules, with a per-value message and the surface's
submit action — **Publish** on the schema-definition surface, **Add** on the panel — disabled while any
is violated:

- at least **1** and at most **512** values
- each value non-blank after trimming
- each value at most **64** characters
- values **distinct after trimming** — two entries differing only in surrounding whitespace collide

The Add column panel's value list SHALL refuse a value longer than 64 characters with the same message as the column row,
and its list-wide rules (at least one value, distinct values) SHALL disable **Add** while violated.

Values SHALL be submitted **trimmed**, which is how the service stores and materializes them. A value MAY
contain any characters, including commas and quotes, so the control MUST NOT treat any character as a
separator.

`enum_values` SHALL be submitted **if and only if** the column's type is enum: a column of any other type
carrying the key is rejected (422), and an enum column without it is rejected the same way. Retyping a row away
from enum SHALL discard the values it had collected, exactly as retyping away from Array discards its element
type, so a stale domain can never be submitted with a column that no longer has that type.

Enum SHALL NOT be offered as an Array column's **element type** — the service rejects an enum element. Enum
SHALL NOT appear among the **Version column** or **Partition column** candidates, both of which require a
temporal type. Enum SHALL be selectable as an **ordering key** entry, as an **Identity column**, and as an
enrichment's **grain key**, on the same terms as any other non-nullable, non-sensitive scalar.

#### Scenario: Enum is offered as a column type

- **WHEN** the user opens the column-type selector on a source or an enrichment table's column row
- **THEN** enum is among the offered types

#### Scenario: Choosing enum asks for values

- **WHEN** the user sets a column row's type to enum on the schema-definition surface
- **THEN** the row's Value cell offers a required control that opens the values panel
- **AND** Publish is disabled while the list is empty

#### Scenario: The Add column panel keeps its value list

- **WHEN** the user sets the type to enum in the Add column panel
- **THEN** the panel offers a required value list in place of the element-type field
- **AND** a note that the column sorts in declared order, not alphabetically, is shown beneath the list
- **AND** a panel for a column that is not an enum shows no such note

#### Scenario: Declared values are submitted in the authored order

- **WHEN** the user declares an enum column with the values `low`, `medium`, `high` in that order and publishes a
  complete schema
- **THEN** that column in the submitted payload carries `enum_values` `["low", "medium", "high"]` in that order

#### Scenario: Reordering the list changes what is submitted

- **WHEN** the user reorders a declared enum column's values so that `high` precedes `low`
- **THEN** the submitted `enum_values` carries the new order

#### Scenario: An over-long value is refused where it is entered

- **WHEN** the user enters a value longer than 64 characters in the values panel or in the Add column panel's value list
- **THEN** the entry shows the same length message as the column row and Apply is disabled
- **AND** a value of 64 characters, or a single character, is accepted

#### Scenario: A blank or over-long value blocks Publish

- **WHEN** an enum column's value list holds a blank entry, or an entry longer than 64 characters
- **THEN** that entry shows a validation message and Publish is disabled
- **AND** correcting the entry clears the message and re-enables Publish

#### Scenario: Duplicate values after trimming block Publish

- **WHEN** an enum column's value list holds `failed` and `failed ` (with a trailing space)
- **THEN** a validation message reports the collision and Publish is disabled

#### Scenario: Values are submitted trimmed

- **WHEN** the user declares an enum value as ` running ` and publishes
- **THEN** the submitted `enum_values` carries `running`

#### Scenario: More than 512 values blocks Publish

- **WHEN** an enum column's value list exceeds 512 entries
- **THEN** a validation message reports the cap and Publish is disabled

#### Scenario: Retyping away from enum drops the collected values

- **WHEN** a column row typed enum with declared values is retyped to string
- **THEN** the row no longer offers a way to set values, and its Value cell reads "Not applicable" on the schema-definition surface
- **AND** the submitted column carries no `enum_values`

#### Scenario: Enum is not offered as an array element type

- **WHEN** a column row is typed Array and the user opens its element-type selector
- **THEN** enum is not among the offered element types

#### Scenario: An enum column is not a version-column candidate

- **WHEN** a source table declares an enum column and the user opens the Version column selector
- **THEN** that column is not offered
- **AND** it is offered in the Ordering key and Identity column selectors

#### Scenario: An enum column can be added to a materialized table

- **WHEN** the user adds an enum column with a declared value list to an `ACTIVE` table and submits
- **THEN** the schema patch's `add` entry carries the column's type and its `enum_values`
- **AND** on success the detail view refreshes from the server

### Requirement: A table draft can be authored as a JSON document

For a table that is not yet materialized (`status` `PENDING` or `FAILED`) and that the caller may modify, the table detail view SHALL offer a JSON-editor toggle among the header's ordinary actions while the draft has no edits — once either surface has been edited the toggle is withdrawn with the header's other ordinary actions, as "A table draft's header offers Delete and Publish, and Save as draft and Discard once edited" specifies — and the two authoring surfaces SHALL be mutually exclusive: while the editor is the active surface the column-by-column schema-definition surface SHALL NOT be rendered, and toggling the editor off SHALL restore it. The **authoring** editor specified here SHALL NOT be offered on an `ACTIVE` table, whose schema is patched through the scoped add/drop/rename/update surface instead; the same toggle on an `ACTIVE` table's header opens the **read-only** view specified in "An ACTIVE table's definition can be read as a JSON document", which authors nothing and submits nothing.

The edited document SHALL be the schema body the column form would submit for the table's kind — for a **source** `columns`, `ordering_key`, `partition_by`, `identity_column`, `version_column`; for an **enrichment** `columns`, `grain_key`, `cardinality` — plus the table's catalog metadata `description` and `tag_order`, which the column form presents no field for. A member the column form would omit (an unset partition, an unset scan-metadata pair) SHALL be absent from the seeded document rather than present and empty.

The document SHALL be seeded **once**, when the editor is first opened, from the current column-form state and the table's stored `description`/`tag_order`. It SHALL NOT be re-seeded thereafter — not on a re-render, and not on a later entry into the editor — so an in-progress document is never silently replaced. The single action that does re-seed it is **Discard**, specified in "A table draft's header offers Delete and Publish, and Save as draft and Discard once edited"; nothing else replaces the author's document. After the first seed the two surfaces hold independent state: an edit to the document SHALL NOT change the column form, and an edit to the column form SHALL NOT change the document.

Two consequences of the toggle's withdrawal, stated because they bound what the two paragraphs above can be observed to mean. A later entry into the editor is reachable only from an **unchanged** draft — once either surface has been edited the toggle is gone — so seeding once and re-seeding from the stored state are indistinguishable on every reachable path, and the seed-once rule is a statement about the implementation rather than an observable one. For the same reason the two surfaces can never be visited in sequence after a change, so their independence is observable only in what a publish from each surface submits: "Publishing from the column form sends only the schema request" and "A successful publish sends the metadata update before the schema" are what pin it.

While the editor is the active surface, the column form's own completeness rules (at least one valid column, a non-empty ordering key, a complete-or-absent scan-metadata pair, a non-empty grain key, no invalid column row) SHALL NOT gate Save as draft or Publish. The only client-side gate SHALL be that the document parses as JSON, reported by the editor's own parse markers: with markers present, Save as draft and Publish SHALL send no request and SHALL surface the parse errors as notifications. No client-side validation of the document's *content* SHALL be performed — an incomplete or otherwise unacceptable document is a service rejection (the data-access service parses request bodies strictly and answers 422 on an unknown property or a missing required field), and that rejection SHALL be shown as-is.

#### Scenario: The editor toggle takes over the draft surface

- **WHEN** the detail view of a `PENDING` or `FAILED` table renders for a caller who may modify it
- **THEN** a JSON-editor toggle is offered among the header's ordinary actions, and activating it replaces the column-by-column schema-definition surface with the JSON document
- **AND** on an `ACTIVE` table the same toggle offers no authoring surface at all — it opens the read-only view of the stored definition, from which no publish is reachable

#### Scenario: A source draft's document is its schema plus catalog metadata

- **WHEN** the editor is first opened for a source draft whose column form declares columns, an ordering key and a partition, and whose scan-metadata pair is unset
- **THEN** the seeded document carries `columns`, `ordering_key`, `partition_by`, `description` and `tag_order`
- **AND** it carries neither `identity_column` nor `version_column`, and no `grain_key` or `cardinality`

#### Scenario: An enrichment draft's document is its schema plus catalog metadata

- **WHEN** the editor is first opened for an enrichment draft whose column form declares columns and a grain key
- **THEN** the seeded document carries `columns`, `grain_key`, `cardinality`, `description` and `tag_order`
- **AND** it carries none of `ordering_key`, `partition_by`, `identity_column`, `version_column`

#### Scenario: An in-progress document survives a re-render

- **WHEN** the author has edited the document and the surrounding view re-renders from an unrelated state change
- **THEN** the editor still shows the author's edited document, not a fresh seed

#### Scenario: Opening the editor and leaving it does not change what the column form submits

- **WHEN** the author opens the editor on an unchanged draft, makes no edit, toggles the editor off, then edits the column form and publishes
- **THEN** the draft still reads as unchanged while the editor is open and after it is closed, so the toggle stays offered throughout
- **AND** the publish sends `defineTableSchema` alone, carrying the column form's own body and no `updateTable`

#### Scenario: The column form's completeness rules do not gate Publish in the editor

- **WHEN** the editor is the active surface, the author has edited the document, and it parses but omits a member the column form requires — a source document with no `ordering_key`
- **THEN** the header's Publish is enabled, and submitting it sends the requests, so the service's answer decides the outcome

#### Scenario: A document that does not parse blocks saving and publishing

- **WHEN** the editor is the active surface, the document carries parse-error markers, and the author submits Publish
- **THEN** neither the metadata request nor the schema request is sent, and the parse errors are surfaced as notifications

### Requirement: Publishing a table draft as metadata then schema

While the JSON editor is the active surface, the header **Publish** action, once confirmed as "Publishing a draft is confirmed by name" states, SHALL send two requests in this order:

1. `updateTable` (`PUT /v1/tables/{name}`, `UpdateTableDto` — `description`, `tag_order`; merge-patch semantics, so an absent member leaves the stored value unchanged and `tag_order: []` clears it);
2. `defineTableSchema` (`POST /v1/tables/{name}/schema`), which defines the schema and materializes the table.

The schema request SHALL be sent only if the metadata request succeeded. On success the view SHALL refresh from the server, showing the table `ACTIVE` with its live column surface, and SHALL raise the same success notification the column-form publish raises. On either failure the service's error SHALL be surfaced as-is — its message and request id, under this app's own title for the failed action — with no client-side interpretation, and the view SHALL remain on the draft surface with the author's document intact so it can be corrected and published again. Re-publishing SHALL send both requests again, which is safe because the metadata request is a merge-patch.

#### Scenario: A successful publish sends the metadata update before the schema

- **WHEN** the editor is the active surface, the author has edited the document into one the service accepts, and publishes and confirms
- **THEN** `updateTable` is sent before `defineTableSchema`, the success notification is raised, and the refreshed view shows the table `ACTIVE` with its live column surface

#### Scenario: A failed metadata update blocks the schema request

- **WHEN** `updateTable` fails
- **THEN** `defineTableSchema` is not sent, the table's status is unchanged, and the service's error is shown as-is

#### Scenario: A failed schema request leaves the draft for a safe retry

- **WHEN** `updateTable` succeeds and `defineTableSchema` fails
- **THEN** the service's error is shown as-is, the view stays on the draft surface with the document intact, and publishing again re-sends both requests

### Requirement: A table draft's header offers Delete and Publish, and Save as draft and Discard once edited

For a table that is not yet materialized (`status` `PENDING` or `FAILED`), the detail view's header SHALL follow this console's changed-entity convention, with **Save as draft** in the place the convention gives Save. A draft is stored on the service without being published (see "A draft is saved without being published"), so the header separates the two: **Save as draft** stores what the author has edited, and **Publish** makes the table live from what is stored. Publish is the action of a draft that is as stored, and is never offered over unsaved edits.

A draft SHALL be treated as **changed** when either authoring surface differs from the table's stored state:

- the **column-by-column surface**, when the schema body it would submit differs from the schema body the table's stored definition yields — so a `PENDING` table whose form has not been touched, a saved draft that has not been edited since, and a `FAILED` table freshly seeded from its stored definition are all *unchanged*;
- the **JSON document**, when it differs from the document that same stored state seeds.

While the JSON editor is the active surface, unresolved parse markers SHALL additionally count as changed, because a marker suppresses the parse and the last successfully parsed document therefore cannot be compared — leaving the header in its ordinary state would offer no way out of a broken document but to fix it.

While the draft is **unchanged** the header SHALL present, in this order, **Delete table**, **Publish** and the JSON-editor toggle, and SHALL offer neither **Save as draft** nor **Discard**, exactly as this console's convention behaves on every other entity view. **Delete table** keeps the permission it has on every table. While the draft is **changed** the header SHALL present **Discard** and **Save as draft**, and SHALL withdraw **Delete table**, **Publish** and the JSON-editor toggle. Discard SHALL be confirmed through this console's shared discard confirmation before it takes effect. **Publish**, **Save as draft** and **Discard** SHALL be presented only to a caller who may modify the table; a caller who may only view or delete SHALL never see them, and SHALL keep whichever ordinary actions its permissions already allow.

**Publish** is offered whenever the draft is unchanged, so a saved draft and a `FAILED` draft seeded from its stored definition can be published as they stand. Its **disabled** state SHALL follow the active surface:

- from the **column-by-column surface**, Publish SHALL be disabled while that surface's own completeness rules are unmet — the rules "Publish a table schema from the column-by-column surface" states — and "An incomplete draft says why it cannot be published" applies;
- from the **JSON editor**, Publish SHALL NOT be disabled; its only client-side gate SHALL be the parse markers "A table draft can be authored as a JSON document" specifies.

Activating an enabled Publish SHALL open the confirmation "Publishing a draft is confirmed by name" states. Once confirmed it SHALL send from each surface exactly the requests that surface sends: "Publishing a table draft as metadata then schema" in the editor, `defineTableSchema` alone from the column form.

**Save as draft** SHALL be disabled from the column-by-column surface only while the draft declares something the service would refuse — "A draft is saved without being published" lists what — and never because the draft is incomplete; from the JSON editor it SHALL NOT be disabled, its only client-side gate being the parse markers. It SHALL send the requests "A draft is saved without being published" specifies.

**Discard** SHALL restore both surfaces to the table's stored state: the column form to the values the stored definition seeds, and — if a document has been seeded — the JSON document to the document that stored state yields. Any parse markers and the notifications they raised SHALL be cleared first, so a stale marker cannot hold the changed header up on its own. The active surface SHALL NOT change: an author who discards while the editor is open stays in the editor, looking at the restored document.

This requirement does not apply to an `ACTIVE` table's **column edits**, which are staged and saved from their own changed header (see "A published table's column edits are staged until Save"); that header offers **Discard** and **Save** and never **Publish** or **Save as draft**. No other **authoring** behaviour of an `ACTIVE` table SHALL change: its own actions — Delete table, Connect — SHALL be presented as "Table detail gates its actions and column edits by per-table permissions" specifies. The one control that view's header gains is the read-only JSON-view toggle of "An ACTIVE table's definition can be read as a JSON document": it is not an authoring surface, it never marks the table changed, and neither Publish, Save as draft nor Discard is reachable from it.

#### Scenario: Editing the JSON document swaps the header's actions

- **WHEN** the JSON editor is the active surface on a modifiable draft and the author edits the document
- **THEN** the header offers Discard and Save as draft
- **AND** Delete table, Publish and the JSON-editor toggle are no longer offered

#### Scenario: Editing the column form swaps the header's actions

- **WHEN** the author changes a value on a modifiable draft's column-by-column surface
- **THEN** the header offers Discard and Save as draft, and Delete table, Publish and the JSON-editor toggle are no longer offered

#### Scenario: An untouched draft offers Delete, Publish and the toggle

- **WHEN** a modifiable draft renders and neither surface has been edited
- **THEN** the header offers Delete table, Publish and the JSON-editor toggle, in that order
- **AND** it offers neither Save as draft nor Discard

#### Scenario: An untouched incomplete draft cannot be published

- **WHEN** a `PENDING` table with no columns renders for a caller who may modify it and nothing has been edited
- **THEN** Publish is offered and disabled

#### Scenario: An untouched FAILED draft can be published as it stands

- **WHEN** the detail view of a `FAILED` table renders for a caller who may modify it, both surfaces seeded from the table's stored definition and neither edited
- **THEN** Publish is offered and, the stored definition being complete, enabled
- **AND** confirming it sends the stored definition again

#### Scenario: Unresolved parse markers hold the changed header up

- **WHEN** the JSON editor is the active surface and the document carries parse-error markers
- **THEN** the header offers Discard and Save as draft even though the last successfully parsed document is unchanged

#### Scenario: The JSON editor never disables Publish or Save as draft

- **WHEN** the JSON editor is the active surface and the author has edited the document into one the column form would consider incomplete
- **THEN** Save as draft is enabled, and the service's answer decides the outcome

#### Scenario: Discard restores both surfaces to the stored state

- **WHEN** the draft is changed and the author confirms Discard
- **THEN** the column form shows the values the table's stored definition seeds, the JSON document shows the document that stored state yields, the editor is still the active surface if it was, and the header returns to Delete table, Publish and the JSON-editor toggle

#### Scenario: Discard is confirmed before it takes effect

- **WHEN** the author activates Discard on a changed draft
- **THEN** a discard confirmation is presented, and dismissing it leaves both surfaces and the header as they were

#### Scenario: Publish, Save as draft and Discard are offered only to a caller who may modify

- **WHEN** a draft's detail view renders for a caller who may delete but may not modify
- **THEN** none of Publish, Save as draft and Discard is offered in any state, and the actions that caller's permissions do allow are presented as before

#### Scenario: An ACTIVE table's header offers none of Discard, Save as draft and Publish

- **WHEN** the detail view of an `ACTIVE` table whose columns are unchanged renders for a caller with full permissions
- **THEN** no Discard, Save as draft or Publish action is offered, in any state that view can be put in — the read-only JSON view included
- **AND** Delete table and Connect are presented as before, alongside the read-only JSON-view toggle

### Requirement: An ACTIVE table's definition can be read as a JSON document

For a table whose `status` is `ACTIVE`, the table detail view SHALL offer among the header's actions the **same JSON-editor toggle a draft offers**, and activating it SHALL replace the view's whole body — the Properties/Audit tab strip included — with the table's stored definition rendered as a JSON document, **read-only**. The only difference from the draft's arrangement SHALL be that nothing inside the document can be changed. Toggling the control off SHALL restore the body as it was, on the tab the reader had selected; the toggle SHALL stay in the header while the document is shown, so the way back is visible at all times and no other surface of the page is reachable behind it.

The document SHALL be the **paste-ready write shape**, not the `GET /v1/tables/{name}` read body: the schema body for the table's kind — for a **source** `columns`, `ordering_key`, `partition_by`, and `identity_column`/`version_column` when the stored definition declares them; for an **enrichment** `columns`, `grain_key`, `cardinality` — plus the catalog metadata `description` and `tag_order`. It SHALL carry none of `status`, `system`, `permissions`, `column_count`, `name`, `type`, `source_table`, nor a nested `grain` object. It SHALL be the identical document a `PENDING`/`FAILED` table's JSON editor seeds ("A table draft can be authored as a JSON document"), so a definition read here pastes into that editor on another environment with no member removed, renamed or unpacked. Each declared column SHALL carry the metadata the stored definition holds for it — its physical `source_name`, its exposed `name`, `type`, `nullable`, and `element_type`, `enum_values`, `tag`, `display_name`, `description` and `sensitive` where they are set — so that a column renamed after materialization contributes both names and the target environment reproduces the rename rather than losing it.

The toggle SHALL be offered on every `ACTIVE` table to every caller who can open its detail page:

- whatever the table reports for `permissions.write` and `permissions.modify` — including a system table, which reports `{write: false, modify: false}` to everyone — on the same reasoning that already keeps **Connect** free of a permission gate ("Table detail gates its actions and column edits by per-table permissions"); and
- whatever `ANALYTICS_ENABLED` reports: with analytics disabled the detail view renders the Properties content as the whole body and no tab strip, and the toggle SHALL swap that body for the document just the same.

The JSON view SHALL offer no way to change the table. Its editor SHALL reject typing and pasting; no **Publish**, no **Discard** and no changed-entity header SHALL be presented in any state a reader can reach from it; and no table write SHALL be issued from it — neither `updateTable` (`PUT /v1/tables/{name}`) nor `defineTableSchema` (`POST /v1/tables/{name}/schema`) nor `updateTableSchema` (`PATCH /v1/tables/{name}/schema`). Because the view is read-only there are no form fields to validate and no request to report on, so it raises no success or error notification of its own; the only notification it can produce is the copy confirmation specified in "The displayed definition is copyable in one action".

A publish that materializes a draft **from its JSON editor** SHALL leave the reader on the live column surface of the now-`ACTIVE` table, not on the read-only JSON view: after a successful `defineTableSchema` the toggle SHALL be off, so that "Publish a table schema from the column-by-column surface" — "the view SHALL refresh showing the table `ACTIVE` with its live column surface" — keeps holding now that the same control has a meaning on an `ACTIVE` table.

While the JSON view is on, the header SHALL offer only the **copy control** and the toggle: Delete table and Connect are not rendered, and they return, each behaving exactly as before, when the view is turned off. The toggle is not offered while column edits are staged, because the header then offers only Discard and Save (see "A published table's column edits are staged until Save"). The JSON-editor toggle SHALL be the **last** control of the header row (see "Table detail gates its actions and column edits by per-table permissions"). It is a view switch rather than an action on the table, and it is the one control that persists across the swap and that the reader returns to.

#### Scenario: The JSON-editor toggle is offered in an ACTIVE table's header

- **WHEN** the detail view of an `ACTIVE` table renders
- **THEN** the header offers the same JSON-editor toggle a draft's header offers, as the last control of the row, after **Connect**
- **AND** activating it shows the table's stored definition as a read-only JSON document

#### Scenario: Opening the JSON view replaces the whole body

- **WHEN** a reader activates the toggle on an `ACTIVE` table whose body is showing the Properties/Audit tab strip
- **THEN** the document takes over the body, the tab strip is no longer rendered, and neither the columns grid nor the Audit tab's content is on screen
- **AND** the toggle is still in the header, showing that the JSON view is the active surface

#### Scenario: Closing the JSON view restores the tab the reader was on

- **WHEN** a reader on the **Audit** tab of an `ACTIVE` table opens the JSON view and then toggles it off
- **THEN** the tab strip is rendered again with **Audit** still selected and its content shown
- **AND** the same holds for the **Properties** tab

#### Scenario: A source table's document is the write shape, not the GET response

- **WHEN** a reader opens the JSON view on an `ACTIVE` source table whose stored definition declares columns, an ordering key, a partition and a scan-metadata pair
- **THEN** the document shows `columns`, `ordering_key`, `partition_by`, `identity_column`, `version_column`, `description` and `tag_order`
- **AND** it shows none of `status`, `system`, `permissions`, `column_count`, `name`, `type`, `source_table`, nor a nested `grain` object
- **AND** on a source table whose scan-metadata pair is unset, neither `identity_column` nor `version_column` is present

#### Scenario: An enrichment table's document carries its enrichment members

- **WHEN** a reader opens the JSON view on an `ACTIVE` enrichment table
- **THEN** the document shows `columns`, `grain_key`, `cardinality`, `description` and `tag_order`
- **AND** it shows no source-only member — no `ordering_key`, no `partition_by`, no `identity_column`, no `version_column` — and no `source_table`

#### Scenario: A column's stored metadata survives into the document

- **WHEN** a reader opens the JSON view on an `ACTIVE` table one of whose columns was renamed after materialization and carries a tag, a display name, a description and the sensitive flag
- **THEN** that column appears with both its physical `source_name` and its exposed `name`, and with its `tag`, `display_name`, `description` and `sensitive` as stored
- **AND** a member the stored definition does not set is absent from that column rather than present and empty

#### Scenario: The document is the shape a draft editor seeds

- **WHEN** the document shown for an `ACTIVE` table is compared with the document a `PENDING` table of the same kind seeds its JSON editor with
- **THEN** the two are built from the same shape, so the text read here needs no member removed, renamed or unpacked before it is published from that editor

#### Scenario: A caller with no write or modify permission still sees it

- **WHEN** the detail view of an `ACTIVE` table renders for a caller the table reports `permissions {write: false, modify: false}` for — which is every caller on a system table
- **THEN** the JSON-editor toggle is offered and opens the document
- **AND** no permission-gated action appears alongside it

#### Scenario: The JSON view is reachable with analytics disabled

- **WHEN** the detail view of an `ACTIVE` table renders with `ANALYTICS_ENABLED` off, so that no Properties/Audit tab strip is rendered and the Properties content is the whole body
- **THEN** the JSON-editor toggle is offered, and activating it replaces that body with the document

#### Scenario: The view cannot be edited

- **WHEN** a caller with every permission opens the JSON view of an `ACTIVE` table and types or pastes into the document
- **THEN** the document's content is unchanged

#### Scenario: No publish path exists from an ACTIVE table's JSON view

- **WHEN** the JSON view is shown on an `ACTIVE` table, in any state a reader can put it in
- **THEN** neither Publish nor Discard is offered, the changed-entity header is never presented, and no `updateTable`, `defineTableSchema` or `updateTableSchema` request is issued from it

#### Scenario: The ACTIVE view's own actions are unaffected

- **WHEN** the detail view of an `ACTIVE` table renders for a caller with every permission and the JSON view is off
- **THEN** Delete table and Connect are all offered, each behaving exactly as before
- **AND** **Connect** is still the header's only primary action, though it is no longer the header's last control — the JSON-editor toggle follows it

#### Scenario: Turning the JSON view on leaves only copy and the toggle

- **WHEN** the reader turns the JSON view on
- **THEN** the header shows the copy control and the JSON-editor toggle and no other control, and turning the view off restores Delete table and Connect

#### Scenario: Materializing a draft from the JSON editor lands on the live column surface

- **WHEN** an author publishes a `PENDING` table from its JSON editor and the schema request succeeds, so the refreshed table is `ACTIVE`
- **THEN** the body shows the live column surface of the now-`ACTIVE` table, not the read-only JSON view
- **AND** the toggle is off, so the reader turns it on again to read the definition as a document

#### Scenario: A not-yet-materialized table is untouched

- **WHEN** the detail view of a `PENDING` or `FAILED` table renders
- **THEN** the toggle authors the draft exactly as before — it opens the editable JSON editor, not a read-only view — and the column-by-column schema-definition surface, the changed-entity header and the toggle's own `canModify` gate are all as before

#### Scenario: Staged column edits take the toggle away

- **WHEN** the working copy of an `ACTIVE` table's columns is changed
- **THEN** the header offers no JSON-editor toggle until the edits are saved or discarded

### Requirement: A draft is saved without being published

**Save as draft** SHALL store the draft on the service without materializing it, so the author can leave and return to unfinished work. From the column-by-column surface it SHALL send one request, `PUT /v1/tables/{name}/schema` (the draft save), whose body is the schema body "Publish a table schema from the column-by-column surface" builds — the same members, with the columns in the order their rows are shown — and no other request; that surface has no `description` or `tag_order` field, so a save from it can never change catalog metadata. The service replaces the stored draft as a whole: a member the body omits is cleared, so the body SHALL carry every member the form holds and SHALL omit one the form leaves unset. A column row with no name is not a declared column: it SHALL be left out of the saved body and SHALL NOT disable Save as draft. The save issues no `CREATE TABLE` and leaves `status` as it was, so a `PENDING` table stays `PENDING` and a `FAILED` table stays `FAILED`.

A draft MAY be incomplete — a source with no columns or no ordering key, an enrichment with no grain key — but what it declares SHALL be valid, because the service answers 422 otherwise and keeps the stored draft. So Save as draft SHALL be disabled while the column-by-column surface declares something the surface can already tell is refused: a named column row with a validation error (identifier grammar, uniqueness, tag, display-name or description length), an Array row with no element type, an Enum row whose value list is empty or invalid, a partition column with no granularity, or exactly one of the identity and version columns. It SHALL NOT be disabled by what is merely missing: no column, no ordering key and no grain key leave it enabled. A key selection naming a column the form no longer declares cannot be reached, as "Publish a table schema from the column-by-column surface" states.

On success the view SHALL raise a success notification, refresh from the service so that the table is as stored, and show the header of an unchanged draft: Delete table, Publish and the JSON-editor toggle. The surface SHALL keep the author's rows in the saved order, SHALL say why Publish is disabled while the saved draft is incomplete ("An incomplete draft says why it cannot be published"), and a later visit to the table SHALL show the saved columns and keys, the stored definition seeding the form. On a failure the service's error SHALL be surfaced as-is, with its message and request id under this app's own title for the failed action, and the view SHALL stay on the changed draft with the author's edits intact so the save can be sent again.

While the JSON editor is the active surface, **Save as draft** SHALL send two requests in this order: `updateTable` (`PUT /v1/tables/{name}`, `description` and `tag_order`, merge-patch), then the draft save of the document's schema body (derived from the parsed document exactly as "Pasting another environment's table response into a draft document" states). The second request SHALL be sent only if the first succeeded; a failure of either SHALL be surfaced as-is and SHALL leave the draft changed with the document intact. The editor's only client-side gate is that the document parses, as "A table draft can be authored as a JSON document" states.

#### Scenario: Saving from the column form sends only the draft-save request

- **WHEN** the column-by-column surface is the active one and the author edits it and saves as a draft
- **THEN** the draft-save request is sent with the form's schema body, and neither `updateTable` nor `defineTableSchema` is sent
- **AND** no table is created and the table's status is unchanged

#### Scenario: An incomplete draft can be saved

- **WHEN** the author has declared two valid columns and no ordering key and saves as a draft
- **THEN** Save as draft is enabled, the request is sent, and the saved draft keeps the two columns and no ordering key
- **AND** the header then offers Delete table, Publish (disabled) and the JSON-editor toggle, with the banner explaining the disabled Publish

#### Scenario: A declared column that would be refused blocks Save as draft

- **WHEN** a named column row is typed Array and has no element type, or typed Enum with no values, or has a name that breaks the identifier grammar
- **THEN** Save as draft is disabled
- **AND** correcting the row enables it

#### Scenario: A blank row is not sent

- **WHEN** the author saves a draft that holds one named column and one row with no name
- **THEN** the saved body declares the one column only, and Save as draft was enabled

#### Scenario: A saved draft is there on the next visit

- **WHEN** the author saves a draft with columns and an ordering key, leaves the page and opens the table again
- **THEN** the column rows show the saved columns, the Ordering key shows the saved key, and the header offers Delete table, Publish and the JSON-editor toggle

#### Scenario: Saving a FAILED table keeps its status

- **WHEN** the author edits a `FAILED` table's schema and saves as a draft
- **THEN** the table is still `FAILED` and the saved schema is what the form shows

#### Scenario: A failed save keeps the edits

- **WHEN** the service refuses the draft save
- **THEN** its message is shown as-is, the header is still Discard and Save as draft, and the edits are intact

#### Scenario: The JSON editor saves metadata before the schema draft

- **WHEN** the JSON editor is the active surface and the author edits the document and saves as a draft
- **THEN** `updateTable` is sent before the draft save, and the draft save is not sent if `updateTable` failed

### Requirement: Publishing a draft is confirmed by name

Activating an enabled **Publish** on a draft's header, from either authoring surface, SHALL open a confirmation before any request is sent. The confirmation SHALL be titled "Publish table", SHALL ask whether the user is sure they want to publish the table, naming it with its name emphasised, and SHALL offer **Cancel** and **Publish**. Only **Publish** in the confirmation SHALL send the requests; **Cancel**, the close control and Escape SHALL close it and send nothing, leaving the draft, the active surface and the header as they were. A failure of the request SHALL be reported as "Publish a table schema from the column-by-column surface" and "Publishing a table draft as metadata then schema" state, the confirmation having closed.

#### Scenario: Publish asks before it sends

- **WHEN** the author activates the enabled Publish on a draft
- **THEN** a confirmation titled "Publish table" opens, naming the table, with Cancel and Publish
- **AND** no `updateTable` or `defineTableSchema` request has been sent

#### Scenario: Confirming sends the requests

- **WHEN** the author confirms the publish of a complete draft from the column-by-column surface
- **THEN** `defineTableSchema` is sent, and `updateTable` is not

#### Scenario: Cancelling leaves the draft as it was

- **WHEN** the author cancels the confirmation, or dismisses it with Escape or its close control
- **THEN** no request is sent, the confirmation is gone, and the draft's edits, active surface and header are unchanged

#### Scenario: The JSON editor publishes through the same confirmation

- **WHEN** the JSON editor is the active surface and the author activates Publish
- **THEN** the same confirmation opens, and confirming sends the metadata request followed by the schema request

### Requirement: An incomplete draft says why it cannot be published

While the column-by-column surface is shown and its own rules keep **Publish** disabled, the surface SHALL show an information banner above the Columns section reading "Publishing is unavailable. Some required fields are empty." The banner SHALL be a status message, not an error: it SHALL NOT interrupt assistive technology, and it SHALL be removed as soon as Publish is enabled. It SHALL be shown on an untouched draft as on an edited one, because a disabled action needs a cause the reader can see. It SHALL NOT be shown while the JSON editor is the active surface, where completeness does not gate Publish, nor on an `ACTIVE` table. The banner states that something is missing and does not replace a field's own message: the fields that are required or invalid still mark themselves, as "Publish a table schema from the column-by-column surface" states.

#### Scenario: An empty draft explains the disabled Publish

- **WHEN** a `PENDING` table with no columns renders on the column-by-column surface
- **THEN** Publish is disabled and the banner is shown above the Columns section

#### Scenario: The banner goes when the draft is complete

- **WHEN** the author completes the schema so that Publish is enabled
- **THEN** the banner is no longer shown

#### Scenario: The JSON editor shows no banner

- **WHEN** the JSON editor is the active surface on a draft whose column form is incomplete
- **THEN** no banner is shown and Publish is enabled

### Requirement: A draft's column rows carry one Value column

Every column row of the schema-definition surface SHALL carry a **Value** cell, in a column that is always present between **Type** and **Tag**, whatever the rows' types. Its header SHALL be marked required. The surface SHALL NOT show a separate element-type column or a separate enum-values column. The cell's content SHALL follow the row's type:

- **Array** — the element-type selector of "Publish a table schema from the column-by-column surface", required;
- **Enum** — a required control that opens the values panel of "An enum column's values are authored in a side panel on the draft surface". It SHALL read as a call to set values while the list is empty, and once values are set SHALL show the first value followed by the number of the others, so the list's size is visible without opening it;
- **every other type** — a disabled field reading "Not applicable".

Changing a row's type SHALL reset the cell exactly as retyping does today: the element type and the enum values do not survive a retype away from the type that uses them. A validation message for the cell (an Array without an element type, an enum list that is empty or invalid) SHALL be shown with it. The header's label SHALL be shown on the first row only, as the other column labels are, and every cell SHALL have an accessible name that includes the column's label.

#### Scenario: Every row reserves the Value cell

- **WHEN** the schema-definition surface renders rows typed String, Array and Enum
- **THEN** each row shows a Value cell between Type and Tag
- **AND** the column's header is shown once, marked required

#### Scenario: A type without a value shows Not applicable

- **WHEN** a row is typed String
- **THEN** its Value cell is disabled and reads "Not applicable"

#### Scenario: An Array row offers its element type

- **WHEN** a row is typed Array
- **THEN** its Value cell is a required element-type selector offering only the scalar types

#### Scenario: An Enum row summarises its values

- **WHEN** a row is typed Enum and its values are `gpt-4o`, `dall-e-3`, `claude-3-5-sonnet` and `gemini-1.5-pro`
- **THEN** its Value cell shows `gpt-4o (+3)` and opens the values panel when activated
- **AND** while the row has no values the cell reads as a call to set them

#### Scenario: Retyping resets the cell

- **WHEN** a row typed Enum with values is retyped to String
- **THEN** its Value cell reads "Not applicable" and the values are dropped
- **AND** retyping it back to Enum finds the list empty

### Requirement: An enum column's values are authored in a side panel on the draft surface

Activating an Enum row's Value cell SHALL open the **values panel**, a modal side drawer titled "Enum values", closed by default and mounted only while open so that every opening starts from the row's current values. The panel SHALL list the row's values as an **ordered** list, each entry with a drag handle and a remove control, with an **Add value** action beneath the list, and — beneath the list as well — the note that the column sorts in the declared order, not alphabetically. A row with no values SHALL open the panel with one empty entry ready. The last remaining entry's remove control SHALL be disabled. Entries SHALL be reorderable from the keyboard as well as by dragging.

The panel's footer SHALL offer **Cancel** and **Apply**. Edits made in the panel SHALL be held until **Apply**, which writes the list to the row and closes the panel; **Cancel**, the close control and Escape SHALL close the panel and leave the row's values as they were. **Apply** SHALL be disabled while any entry is blank or longer than 64 characters, each marked with the message the column row uses; the list-wide rules (at least one value, at most 512, distinct after trimming) stay on the row as "An enum column declares a closed, ordered value list" states. While the panel is open, focus SHALL stay inside it and SHALL return to the Value cell that opened it on close.

#### Scenario: A new enum row opens an empty entry

- **WHEN** the author activates the Value cell of an Enum row that has no values
- **THEN** the values panel opens with one empty entry and the ordering note, and Apply is disabled

#### Scenario: Apply writes the list to the row

- **WHEN** the author enters `low`, `medium`, `high` in the panel and applies
- **THEN** the panel closes and the row's Value cell summarises `low (+2)`
- **AND** the row's values are `low`, `medium`, `high` in that order

#### Scenario: Cancel keeps the row's values

- **WHEN** the author edits the panel's list and cancels, or closes it with Escape
- **THEN** the row's values are what they were before the panel opened

#### Scenario: A blank entry blocks Apply

- **WHEN** the panel holds an entry that is blank
- **THEN** Apply is disabled and the entry carries the row's blank-value message

#### Scenario: Reordering the panel's list changes the row's order

- **WHEN** the author moves `high` above `low` in the panel and applies
- **THEN** the row's values list `high` before `low`
- **AND** the same move is possible from the keyboard

#### Scenario: Focus returns to the cell

- **WHEN** the panel closes, by Apply or by Cancel
- **THEN** focus is on the Value cell that opened it

### Requirement: A draft's column rows can be reordered, and the last one stays

Every column row of the schema-definition surface SHALL carry a drag handle. Moving a row SHALL move it among the others, and the columns SHALL be submitted in the order the rows are shown, so the order the author sees is the physical order of the table's columns. Reordering SHALL be possible from the keyboard as well as by dragging. Reordering SHALL NOT change any key selection, which refers to columns by name. The only row left on the surface SHALL NOT be removable: its remove control SHALL be present and disabled. Removing any other row SHALL behave as it does today, including the clearing of a key selection that referred to it.

#### Scenario: Dragging a row changes the submitted order

- **WHEN** the author moves the third row above the first and publishes a complete draft
- **THEN** the submitted columns list the moved column first

#### Scenario: Reordering keeps the key selections

- **WHEN** a column chosen as the Ordering key is moved to another position
- **THEN** the Ordering key still shows that column

#### Scenario: The last row cannot be removed

- **WHEN** the surface holds one column row
- **THEN** its remove control is disabled
- **AND** adding a second row enables both

### Requirement: A draft's Ordering key and Grain key choose from columns grouped by tag

The **Ordering key** select and an enrichment's **Grain key** select SHALL open a panel that lists the columns they offer as a tree grouped by tag: one collapsible group per tag, open at first, in the order the tags first appear among the offered columns, with the columns that have no tag listed after the groups. Each column SHALL show its name, its type at the trailing edge and, when it is sensitive, the sensitive marker. The panel is the column picker the query builder's Show columns popup uses (see "The Show columns chip picks the columns of a row query"), here in two selection modes. The offered columns, the selection rules and the stored values SHALL NOT change: the value of a choice remains the column's name.

The **Ordering key** is a list of columns, so its panel SHALL show a checkbox on every column. It SHALL offer neither a checkbox on a group nor an entry that selects every column, because the key is an ordered list chosen one column at a time. The key SHALL be the chosen columns in the order they were chosen, and the field SHALL show them as tags in that order. The **Grain key** is one column, so its panel SHALL show no checkboxes: it SHALL mark the chosen column with a trailing check, choose a column on activation and close, and the field SHALL show the column's name. The Grain key panel SHALL offer a search field that narrows the columns by name; the search SHALL NOT remove a group's heading while one of its columns still matches. The Partition column, Identity column and Version column selects SHALL keep their flat lists.

#### Scenario: Columns are grouped under their tag

- **WHEN** a source draft declares `chat_id` and `traces` tagged `identity` and `deployments` tagged `deployment`, and the Ordering key panel opens
- **THEN** the columns appear under the groups `identity` and `deployment`, each column with its type at the trailing edge

#### Scenario: Untagged columns form the last group

- **WHEN** a draft declares a column with no tag
- **THEN** it is listed after every tagged group

#### Scenario: A sensitive column carries its marker

- **WHEN** an offered column is sensitive
- **THEN** its row shows the sensitive marker

#### Scenario: The Ordering key is chosen with checkboxes, one column at a time

- **WHEN** the Ordering key panel opens
- **THEN** every column has a checkbox, and no group has one and no entry selects every column

#### Scenario: The Ordering key keeps the order in which columns were chosen

- **WHEN** the author chooses `request_time` and then `event_id`
- **THEN** the Ordering key is `request_time`, `event_id`, shown as tags in that order

#### Scenario: The Grain key is chosen by activating a column

- **WHEN** the author activates a column in the Grain key panel
- **THEN** that column is the Grain key, the panel closes, and no checkbox was shown

#### Scenario: The Grain key search narrows the list

- **WHEN** the author types part of a column name into the Grain key panel's search field
- **THEN** only the matching columns remain, each still under its tag's group

#### Scenario: The other key selects stay flat

- **WHEN** the Partition column, Identity column or Version column select opens
- **THEN** its options are listed without tag groups

### Requirement: A published table's detail page shows its schema summary, description and columns grid

The Table detail page SHALL branch on the table's lifecycle `status`. The surface described here SHALL be offered only when the table is `ACTIVE`; for a `PENDING`/`FAILED` table the detail view SHALL instead offer the schema-definition surface (see "Publish a table schema from the column-by-column surface"). The detail header SHALL show the table's name, status badge and kind (source or enrichment) regardless of status; the kind SHALL be presented as a neutral tag rather than a second status-colored badge, since it is fixed for the table's lifetime. The header actions SHALL NOT be compressed to make room for anything else on the page: whatever the description contains, every action control SHALL keep its label on one line.

The **Properties** content of an `ACTIVE` table SHALL read, from the top: the read-only schema-metadata summary, the table's **Description**, the **Columns** heading with its **Add column** button, and the columns grid. The description SHALL appear only there, not above the tab strip and not on the Access or Audit tabs. It SHALL be **readable without hovering**: for a viewer who can modify the table it is a bordered, vertically resizable, **read-only text area** labelled Description, so a long value is read in full by scrolling or resizing it; for a viewer who cannot modify the table it is plain text held to **one line** with a **Show more** control on that same line, appearing only when the line cannot hold it. It is read-only either way (see "An active table's catalog metadata has no editing surface"). A table with no description SHALL show no Description in its place. For a `PENDING`/`FAILED` table the description SHALL stay where it is, above the schema-definition surface, held to the one-line form.

The schema-metadata summary SHALL carry, for a **source** table, its ordering key when set, its partition column and granularity together when a partition is set, and its `identity_column` and `version_column` each when the definition declares it; for an **enrichment** table, the source table it enriches — labelled **Source**, as the pipeline pages label the same relation — and its grain key when set. Each key's label SHALL carry its explanation (see "Table schema keys are explained where they are chosen and where they are read"). A scan-metadata value the definition does not declare SHALL be omitted. When an `ACTIVE` **source** declares neither, the summary SHALL instead state that the table is not scannable — it cannot be read incrementally. An enrichment carries no such statement. A `_`-prefixed scan-metadata value (e.g. `_ingested_at`) is a system column and legitimately matches no row in the columns grid; this SHALL NOT be treated as an error. For a `PENDING`/`FAILED` table the summary SHALL carry an **enrichment**'s source table and nothing else: that value is fixed at create time and so is absent from the schema-definition surface, while a source table's own key, partition, and scan-metadata fields are exposed there as editable inputs instead.

The columns grid SHALL show, in order, **Name**, **Display name**, **Description**, **Type**, **Tag**, **Nullable** and **Sensitive**; the physical source name SHALL NOT be shown as its own grid column — it is an internal identifier surfaced only where an operation requires it (see "Table detail row writes", whose insert template must key by source name). The grid SHALL show the working copy of the columns (see "A published table's column edits are staged until Save"). **Type** SHALL render as the type badge. **Nullable** SHALL render as a check mark for a nullable column and nothing for the others. **Sensitive** SHALL render as a shield mark for a sensitive column and nothing for the others. Both marks SHALL have an accessible name, so that a screen reader states the column's value; the shield's name SHALL be "Sensitive". A long **display name** or **description** SHALL be truncated in its cell with the full value reachable through the grid's ellipsis tooltip, which is how every other grid in the console presents a value too long for its column. The grid SHALL carry the filters the console's other grids carry on their text columns.

For an **enrichment** table, the columns grid SHALL additionally show the table's grain key as a pinned, non-interactive row at the top of the grid — it opens no panel and offers no trash button. Because the grain key is never included in the table's declared `columns` (the backend derives its physical type from the matching column on the enrichment's source table and never exposes it as an ordinary column), the pinned row's type/tag/display-name metadata SHALL be backfilled by looking up the source table's column of the same name; when no matching source column is found, the row SHALL still render (name only, blank type/tag/display name) rather than being omitted.

#### Scenario: Live column surface only for materialized tables

- **WHEN** the detail view renders a `PENDING` or `FAILED` table
- **THEN** the columns grid, the Add column button and the column panels are not offered (the schema-definition surface is shown instead)
- **AND** when the table is `ACTIVE` the live columns grid is offered

#### Scenario: The description sits between the summary and the columns

- **WHEN** an `ACTIVE` table with a description renders its Properties tab
- **THEN** the description is shown below the schema summary and above the Columns heading, in a read-only text area for a viewer who can modify the table
- **AND** for a viewer who cannot modify it, a description too long for one line offers Show more beside it, which reveals the rest in place
- **AND** the Access and Audit tabs show no description

#### Scenario: A table with no description shows none

- **WHEN** an `ACTIVE` table with no description renders its Properties tab
- **THEN** no Description is shown and nothing takes its place

#### Scenario: A draft keeps its description above the editor

- **WHEN** a `PENDING` or `FAILED` table with a description renders
- **THEN** the description is shown above the schema-definition surface, held to one line

#### Scenario: Table detail header states the table's kind

- **WHEN** a table (of any status) renders its detail page
- **THEN** the header states whether it is a source table or an enrichment, beside the status badge

#### Scenario: A long description does not reflow the header actions

- **WHEN** a table whose description is long enough to overflow its line renders with its header actions
- **THEN** each action control keeps its label on a single line

#### Scenario: Source table shows its schema metadata summary

- **WHEN** an `ACTIVE` **source** table with an ordering key and a partition set renders
- **THEN** its ordering key, partition column, and granularity are all shown
- **AND** an `ACTIVE` source table with no partition shows only its ordering key

#### Scenario: Source table shows its declared scan-metadata pair

- **WHEN** an `ACTIVE` **source** table whose definition declares `identity_column` and `version_column` renders
- **THEN** both values are shown in the summary alongside the ordering key
- **AND** a source declaring neither shows neither label and states that the table is not scannable
- **AND** a source declaring only one shows that one and omits the other

#### Scenario: A system scan-metadata column is not an error

- **WHEN** an `ACTIVE` source's `version_column` is a `_`-prefixed system column such as `_ingested_at`, which the columns grid therefore does not list
- **THEN** the summary shows that value and the view renders normally, with no error state

#### Scenario: Enrichment table shows its grain key summary

- **WHEN** an `ACTIVE` **enrichment** table renders
- **THEN** its grain key is shown in the summary

#### Scenario: Enrichment summary names the source table it enriches

- **WHEN** an `ACTIVE` **enrichment** table renders
- **THEN** the source table it enriches is shown in the summary alongside the grain key
- **AND** a `PENDING` or `FAILED` enrichment shows that source table too, with no grain key beside it
- **AND** a source table shows no such value, because it enriches nothing

#### Scenario: A source declaring neither scan-metadata member states it is not scannable

- **WHEN** an `ACTIVE` **source** table whose definition declares neither `identity_column` nor `version_column` renders
- **THEN** the summary states that the table is not scannable
- **AND** an `ACTIVE` source declaring the pair, and an enrichment, carry no such statement

#### Scenario: The grid lists the columns in the documented order

- **WHEN** the columns grid renders an `ACTIVE` table
- **THEN** its headers read Name, Display name, Description, Type, Tag, Nullable and Sensitive, in that order
- **AND** no header shows the physical source name

#### Scenario: Nullable and Sensitive read as marks with names

- **WHEN** the grid renders a nullable, non-sensitive column and a sensitive, non-nullable one
- **THEN** the first shows a check mark under Nullable and nothing under Sensitive
- **AND** the second shows the shield, named "Sensitive", and nothing under Nullable

#### Scenario: A column's description is truncated into the grid's tooltip

- **WHEN** the columns grid renders a column whose description exceeds its cell
- **THEN** the description is truncated in the cell, with the full value reachable through the grid's tooltip, and stays within its column

#### Scenario: Enrichment grid pins the grain key with backfilled metadata

- **WHEN** an `ACTIVE` enrichment table's columns grid renders and its source table has a column matching the grain key's name
- **THEN** the grid shows the grain key as a pinned row at the top, with that source column's type, tag, and display name
- **AND** the pinned row opens no panel and offers no trash button

#### Scenario: Enrichment grid pins the grain key even without a source-column match

- **WHEN** the enrichment's source table has no column matching the grain key's name
- **THEN** the pinned row still renders, showing the grain key name with blank type, tag, and display name

### Requirement: A published table's column edits are staged until Save

On an `ACTIVE` table, adding, editing and deleting a column SHALL change a **working copy** of the table's columns and SHALL NOT send a request. The grid SHALL show the working copy: a column added in it appears after the last column, in the order added; a column deleted in it is absent; a renamed column shows its new name. Nothing about the stored table changes until **Save**.

The working copy SHALL be **changed** when the schema patch it would produce (see "Staged column changes are saved as one patch") is not empty; an edit that restores a column to its stored values, or an added column that was deleted again, leaves it unchanged. While it is changed, the header SHALL show **Discard** and **Save** and no other action — not Delete table, Connect, nor the JSON-editor toggle — in the place and with the behavior of the console's changed-entity header. **Save** SHALL send the patch; **Discard** SHALL, after the console's discard confirmation, restore the stored columns and close any open panel. Both SHALL be offered only to a viewer who can modify the table. When the working copy is unchanged the header SHALL be the one "Table detail gates its actions and column edits by per-table permissions" specifies.

A column name SHALL be unique across the working copy and across the names of columns deleted in it, because the service validates one patch as a whole and a name freed and reused in the same patch is refused. The working copy belongs to the open detail page: it SHALL survive a change of tab and SHALL be dropped when the page is left or after a successful Save.

#### Scenario: Adding a column sends nothing

- **WHEN** the user adds a column in the add-column panel
- **THEN** the column appears after the last one in the grid
- **AND** no schema request is issued
- **AND** the header shows Discard and Save and no other action

#### Scenario: Applying an edit sends nothing

- **WHEN** the user changes a column's display name in its details panel and applies
- **THEN** the grid shows the new display name and no schema request is issued
- **AND** the header shows Discard and Save

#### Scenario: Deleting a column sends nothing

- **WHEN** the user deletes a column from the working copy
- **THEN** the column is absent from the grid and no schema request is issued

#### Scenario: Restoring a value leaves the table unchanged

- **WHEN** the user applies a new description to a column and then applies the original description back
- **THEN** the header returns to its usual actions

#### Scenario: An added column that is deleted again leaves no change

- **WHEN** the user adds a column and then deletes it before saving
- **THEN** the header returns to its usual actions and Save would send nothing

#### Scenario: Discard restores the stored columns

- **WHEN** the working copy is changed and the user discards and confirms
- **THEN** the grid shows the stored columns again, any open panel is closed, and the header shows its usual actions

#### Scenario: A deleted column's name is not free

- **WHEN** the user deletes a column `a` in the working copy and then adds a column named `a`
- **THEN** the add-column panel reports the name as already used and Add stays disabled

#### Scenario: The working copy survives a tab change

- **WHEN** the working copy is changed and the user opens the Access tab and returns to Properties
- **THEN** the grid still shows the working copy and the header still shows Discard and Save

#### Scenario: A viewer who cannot modify is offered no staging

- **WHEN** a table reports `permissions.modify = false`
- **THEN** no panel, trash button, Add column button, Discard or Save is offered

### Requirement: A published column is edited in a details panel

Activating a row of the columns grid — by pointer or by keyboard — SHALL open a **Column details** panel docked beside the grid, for a viewer who can modify the table. The panel SHALL be its own card, level with the top of the page card, flush to the right and bottom edges and separated from the page card by a gap, rather than a bordered box inside it. The grid SHALL stay visible and narrow to make room, and the row whose panel is open SHALL be marked as selected, visibly and programmatically. The panel SHALL NOT be offered for the pinned grain-key row, and SHALL NOT be offered on a system table or to a viewer who cannot modify. Opening it SHALL move focus into it, and closing it SHALL return focus to the row.

The panel SHALL show, in order: **Name** (required), **Display name**, **Description** (multi-line), **Type**, **Element type** when the column is an Array, **Values** when it is an Enum, **Tag**, **Nullable** and **Sensitive**. Type, Element type, Values and Nullable SHALL be shown and SHALL NOT be changeable, because the service refuses to change them once the column exists; Nullable SHALL be a switch that shows the column's value, and is disabled, with no explanatory note beside it. Name, Display name, Description, Tag and Sensitive SHALL be editable under the rules below.

**Name** SHALL be validated as an identifier and as unique among the working copy's other columns, only when it changed. It SHALL be disabled for a column the service does not allow to be renamed — a grain-key, ordering-key, partition or `_`-prefixed system column, and a column that keys an enrichment (see "A source column that keys an enrichment is locked against rename and drop"); a scan-metadata column SHALL NOT be added to that set, since renaming one is allowed and the service repoints the stored pair. **Display name**, **Tag** and **Description** SHALL carry the length limits the schema-definition surface applies, and a blank value SHALL be valid and mean "clear the value". **Sensitive** SHALL be disabled for a column the table's `identity_column` or `version_column` names, because the service rejects setting `sensitive: true` on one (422), with that stated beside the switch; it SHALL also be locked, with a lock icon and a tooltip, when the viewer does not hold the sensitive clearance on the table (see "Changing a column's sensitivity is locked without the clearance"). A column's other fields SHALL stay editable in both cases.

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

#### Scenario: Sensitivity is locked without the clearance

- **WHEN** a viewer with `permissions.modify = true` and `permissions.sensitive = false` opens the panel
- **THEN** the Sensitive switch shows the column's value, cannot be toggled, and shows the lock with its reason
- **AND** every other editable field stays editable

#### Scenario: Cancel discards what was typed

- **WHEN** the user edits a field and chooses Cancel
- **THEN** the panel closes and the working copy is unchanged

#### Scenario: Activating another row replaces the panel

- **WHEN** the panel holds unapplied edits and the user activates a different row
- **THEN** the panel shows the new column's values and the earlier edits are not applied

#### Scenario: The grain-key row and system tables open no panel

- **WHEN** the user activates the pinned grain-key row, or any row of a system table
- **THEN** no panel opens

### Requirement: A published table's columns are added in a side panel

Above the columns grid, at the trailing edge of the **Columns** heading, an **Add column** button SHALL open the same docked panel empty, titled **Add column**, for a viewer who can modify the table; it SHALL NOT be offered on a system table or to a viewer who cannot. It adds **one** column per opening. The panel SHALL show **Name** (required), **Display name**, **Description**, **Type**, **Element type** when the type is Array (required), **Values** when it is Enum (required), **Tag**, **Nullable** and **Sensitive**, in that order. Type SHALL default to String and SHALL offer every column type the schema-definition surface offers, Map last. Choosing a type SHALL reset an element type or values the previous type used.

An **Enum** column's **Values** SHALL be a list in the panel, one entry per value, which can be reordered by dragging and by keyboard, with an **Add value** action and the note that the column sorts in the declared order, not alphabetically. The list SHALL start with one empty entry and SHALL always keep at least one. Each value SHALL satisfy the rules the schema-definition surface applies to an enum value: not blank, and within the length and character limits. **Nullable** SHALL be forced off and disabled for a type that cannot be nullable, and SHALL state "Cannot be changed later". The field rules for Name, Display name, Description and Tag are those of the details panel, with Name additionally unique against the working copy's physical and exposed names.

The footer SHALL offer **Cancel** and **Add**. **Add** SHALL be disabled until the Name is valid and the type's required members are set and valid. It SHALL append the column to the working copy, close the panel, and show a notification that a column was added and appears at the end of the table. **Cancel** and the close control SHALL close the panel without adding. A published column added here is later subject to "A published column is edited in a details panel".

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

### Requirement: A published column is deleted from the working copy

Each grid row of a viewer who can modify the table SHALL end in a **trash** button, named **Delete** as the console's other grids name theirs, except a row whose column cannot be dropped. Activating it SHALL NOT also open the row's details panel. The details panel's **Delete** SHALL do the same. Either SHALL remove the column from the working copy at once, with no confirmation, because **Discard** brings it back and the service has not been asked anything. Deleting a column that was added in the working copy SHALL remove it as if it had never been added. Deleting a stored column SHALL leave its name unavailable for a new column until the change is saved or discarded.

A column SHALL NOT be droppable — it SHALL show no trash button and its panel SHALL offer no Delete — when the table's ordering key, its partition column, its `identity_column`, its `version_column` or an enrichment's grain key names it, or when it keys an enrichment, because the service rejects dropping any of them (422). Scan-metadata membership SHALL be matched on the column's physical source name, which a rename may have made different from its exposed name. The enrichment's pinned grain-key row is not a column and SHALL show no trash button. Every other column's delete is unaffected.

#### Scenario: The trash button removes the row

- **WHEN** the user activates the trash button of the `turn_count` row
- **THEN** the row is absent from the grid, no request is issued, and the header shows Discard and Save

#### Scenario: The panel's Delete removes the open column

- **WHEN** the user chooses Delete in a column's details panel
- **THEN** the panel closes and the column is absent from the grid

#### Scenario: Discard brings a deleted column back

- **WHEN** a column was deleted in the working copy and the user discards
- **THEN** the column is in the grid again with its stored values

#### Scenario: An ordering-key or partition column cannot be dropped

- **WHEN** the grid renders a column named by the table's ordering key, or the table's partition column
- **THEN** that row has no trash button and its panel offers no Delete
- **AND** every other column's delete is unaffected

#### Scenario: A scan-metadata column cannot be dropped

- **WHEN** the grid renders a column whose physical source name is the table's `identity_column` or `version_column`
- **THEN** that row has no trash button and its panel offers no Delete

#### Scenario: The trash button does not open the panel

- **WHEN** the user activates a row's trash button
- **THEN** the column is deleted from the working copy and no panel opens

### Requirement: Staged column changes are saved as one patch

**Save** SHALL send **one** schema patch to `updateTableSchema` (`PATCH /v1/tables/{name}/schema`) built from the difference between the stored columns and the working copy: an `add` entry for each column added in it, in the order added, carrying the column as the add-column panel defined it; a `drop` entry for each stored column deleted in it, by its stored name; a structural `rename` for each stored column whose name changed; and **one** `update` entry per stored column whose tag, display name, description or sensitive flag changed. An `update` entry SHALL carry the column's name — its **new** name when the same patch renames it — and only the fields that changed: an omitted field leaves that attribute unchanged, a blank string clears it, a non-blank string sets it, and `sensitive` is sent as `true` or `false` when it changed. The patch SHALL carry nothing for a stored column's type, element type, enum values or nullable flag, and nothing for a column added and then deleted. A column renamed and then deleted SHALL be sent as a `drop` of its stored name only. A column added and then edited SHALL be sent as one `add` with its final values and no `update`.

The service applies the patch in full or refuses it in full. On success the view SHALL show a success notification, reload the table from the server, drop the working copy and close any panel, so the grid and the summary show the stored state. On failure the view SHALL show an error notification carrying the service's message and request id, and SHALL keep the working copy and the open panel so that nothing typed is lost; the stored table is unchanged.

#### Scenario: One patch carries every change

- **WHEN** the working copy has one added column, one deleted column, one renamed column and one column with a new tag, and the user saves
- **THEN** exactly one `PATCH` is sent, carrying one `add`, one `drop`, one `rename` and one `update`
- **AND** the grid then shows the stored state returned by the server

#### Scenario: A rename and a metadata edit on one column

- **WHEN** the user renames `total_money` to `total_cost` and sets its display name, applies, and saves
- **THEN** the patch holds a `rename` from `total_money` to `total_cost` and an `update` whose name is `total_cost` and whose display name is the new value

#### Scenario: Only changed fields become update fields

- **WHEN** the user changes only a column's display name and saves
- **THEN** the patch holds a single `update` carrying only the column's name and `display_name`, with no `tag` or `description`

#### Scenario: Blank metadata clears the value

- **WHEN** the user clears a column's display name, applies and saves
- **THEN** the `update` sends `display_name` as an empty string

#### Scenario: A column added then edited is one add

- **WHEN** the user adds a column, reopens it, changes its tag, applies and saves
- **THEN** the patch holds one `add` carrying the final tag and no `update`

#### Scenario: A column renamed then deleted is a drop of its stored name

- **WHEN** the user renames a stored column, then deletes it, and saves
- **THEN** the patch holds a `drop` of the stored name and no `rename` or `update` for it

#### Scenario: The patch never changes a stored column's type or values

- **WHEN** the user edits an enum column's description and saves
- **THEN** the patch's `update` for it carries no `enum_values`, `type` or `nullable`

#### Scenario: A failed save keeps the working copy

- **WHEN** the service refuses the patch
- **THEN** an error notification shows the service's message
- **AND** the grid still shows the working copy, the header still shows Discard and Save, and any open panel stays open

#### Scenario: A successful save refreshes from the server

- **WHEN** the patch succeeds
- **THEN** a success notification is shown, the table is reloaded, the header returns to its usual actions and no panel is open

### Requirement: A published enum column's declared values are shown read-only

The service refuses to change a column's `enum_values` after the column exists: a schema-patch `update` entry carrying the key is rejected with 422 rather than ignored, because widening a ClickHouse enum rewrites the column and fails outright on any stored row holding a value the new domain drops.

The details panel of an enum column SHALL therefore show its declared values **read-only**, in their declared order, and the patch the view sends SHALL NOT carry `enum_values` under any circumstance. Presenting the domain rather than omitting it is the point: an operator who cannot find the values at all has no way to learn that the column has a closed domain. The panel SHALL say that the domain cannot be changed and that changing it means dropping the column and adding it again — the only path the service supports — so the restriction does not read as a gap in the console. A **rename** SHALL remain available on an enum column on the same terms as any other column; the service keeps the domain and the type intact across one.

The columns grid SHALL make an enum column's declared values reachable without opening the panel, through the Type cell's tooltip, which carries the values and no text the cell already shows, so the domain is discoverable from the schema at a glance and by keyboard navigation.

#### Scenario: The panel shows the domain read-only

- **WHEN** the panel opens on an enum column
- **THEN** its declared values are shown in order and cannot be edited
- **AND** the panel states that the domain cannot be changed and that a change means dropping and re-adding the column

#### Scenario: An edit patch never carries the domain

- **WHEN** the user changes an enum column's display name, applies and saves
- **THEN** the schema patch carries the metadata `update` entry and no `enum_values`

#### Scenario: An enum column can still be renamed

- **WHEN** the user renames an enum column, applies and saves
- **THEN** the rename is sent and the refreshed column keeps its type and its declared values

#### Scenario: The declared domain is reachable from the grid

- **WHEN** the columns grid renders an enum column
- **THEN** its declared values are reachable from the grid without opening the panel

### Requirement: A source column that keys an enrichment is locked against rename and drop

The detail page of an `ACTIVE` **source** table SHALL determine which of its columns are the grain key of an enrichment, from the enrichments the service lists as built on this table: an enrichment's own definition names its grain key, and a column whose source name equals it is locked. For each such column the page SHALL lock the two changes the service refuses — renaming and dropping — and SHALL leave every other edit available. The details panel's Name field SHALL be disabled and SHALL state, next to the field, that the column is the grain key of the named enrichment and that the enrichment has to be dropped first if the column has to change. The column SHALL show no trash button and its panel no Delete. The column's display name, tag, description and sensitive fields SHALL remain editable. When the listing or an enrichment's definition cannot be read, the page SHALL apply no lock on that account and SHALL leave the service's own rejection to explain the refusal.

#### Scenario: The name of a column that keys an enrichment is locked

- **WHEN** the user opens the panel for a column of an `ACTIVE` source table that is the grain key of an enrichment
- **THEN** the Name field is disabled
- **AND** a note beside it names the enrichment and says it has to be dropped first for the column to change
- **AND** the display name, tag, description and sensitive fields remain editable

#### Scenario: A column that keys an enrichment cannot be dropped

- **WHEN** the columns grid of an `ACTIVE` source table shows a column that is the grain key of an enrichment
- **THEN** that row has no trash button and its panel offers no Delete

#### Scenario: A column that keys no enrichment stays editable

- **WHEN** the user opens the panel for a column that no enrichment uses as its grain key
- **THEN** the Name field is enabled and no enrichment note is shown

#### Scenario: An unreadable table listing leaves the columns unlocked

- **WHEN** the tables listing, or the definition of an enrichment it names, cannot be read while the detail page of an `ACTIVE` source table renders
- **THEN** no column is locked on account of an enrichment
- **AND** the page still renders and the other restrictions apply as before

### Requirement: Table detail gates its actions and column edits by per-table permissions

The table detail view (`components/Analytics/Tables/TableDetailView.tsx`) SHALL gate its mutating affordances independently:

- **Delete table** SHALL be shown only when `canDelete` (`FULL_ADMIN` and non-system).
- **Connect** SHALL be shown regardless of permission, as the header's primary action, for every `ACTIVE` **source** table and for every `ACTIVE` **enrichment** table whose payload names a source table (see "Table detail Connect panel").
- The **JSON-editor toggle** SHALL be shown on every `ACTIVE` table regardless of permission, because there it opens a read-only view of the stored definition and writes nothing (see "An ACTIVE table's definition can be read as a JSON document"); on a `PENDING`/`FAILED` table it SHALL be shown only when `canModify`, because there it authors the schema (see "A table draft can be authored as a JSON document"). It follows that an `ACTIVE` table always presents at least one header action, whatever the viewer's permissions are and whether or not Connect can be offered for it.
- The detail view SHALL offer **no** way to insert rows by hand. Rows reach a table through its row endpoint, and the **Write data** tab of the Connect panel is where a reader learns how to call it (see "Table detail Connect panel"); the `write` permission therefore gates nothing in the detail header.
- **Add column**, the column details panel, the per-row trash button, **Discard** and **Save** of staged column edits SHALL be shown only when `canModify`. **Add column** belongs to the Columns section above the grid, not to the header (see "A published table's columns are added in a side panel").
- **Publish**, **Save as draft** and **Discard** SHALL be shown on a `PENDING`/`FAILED` table only when `canModify`, as the JSON-editor toggle is there: they author the schema.
- Managing who can do what on the table is **not** a header action: it lives in the **Access** tab, whose offer is decided by `canManageRoles` (see "Access tab lists a table's roles").
- Header controls SHALL be ordered **Delete table, Connect, copy JSON definition, JSON-editor toggle** — the **JSON-editor toggle last**, after the primary **Connect**, with the copy-definition control immediately before the toggle and present only while the JSON view is on (see "The displayed definition is copyable in one action"). **Connect** remains the header's only primary action, and it remains the last **action**; it is not the last control, because the control that follows it acts on the view rather than on the table. The rule is therefore: **actions on the table come before Connect, view controls after it**, so a later header addition has a rule to follow rather than a precedent to guess at. While the JSON view of an `ACTIVE` table is on, only the copy-definition control and the toggle are rendered. While column edits are staged, only **Discard** and **Save** are rendered (see "A published table's column edits are staged until Save"). A not-yet-`ACTIVE` table shows no Connect: while its draft is unchanged its header reads **Delete table, Publish, JSON-editor toggle**, and once the draft is edited **Discard, Save as draft** — see "A table draft's header offers Delete and Publish, and Save as draft and Discard once edited". **Publish** is then the header's only primary action, and the toggle is still the last control of its row.

Because the backend reports `permissions {write:false, modify:false}` for system tables, the modify-gated affordances (Add column, the column panel, the trash button) hide for system tables without a separate check. **Delete table** is gated on `FULL_ADMIN`, which the backend does not scope per-table, so it carries its own explicit `!table.system` check. The JSON-editor toggle is deliberately outside that set on an `ACTIVE` table: it mutates nothing, and a system table is exactly the table whose definition an operator most often needs to read as a document.

#### Scenario: Write-capable, not modify-capable

- **WHEN** a table reports `permissions {write:true, modify:false}`
- **THEN** the header shows no row-insert action, and no Add column button, trash button or column panel is offered

#### Scenario: Modify-capable, not write-capable

- **WHEN** a table reports `permissions {write:false, modify:true}`
- **THEN** the Add column button, the column panel and the trash buttons are present

#### Scenario: Neither capability hides every column and row affordance

- **WHEN** a table reports `permissions {write:false, modify:false}`
- **THEN** no Add column button, trash button or column panel is offered

#### Scenario: Connect is the header's only primary action

- **WHEN** the detail header renders for a user with every permission on an `ACTIVE` table whose columns are unchanged
- **THEN** **Connect** is the only primary action in the header

#### Scenario: Delete stays admin-only

- **WHEN** a non-system table reports edit permissions but the user is not `FULL_ADMIN`
- **THEN** the "Delete table" button is absent

#### Scenario: No header action manages access

- **WHEN** a `FULL_ADMIN` opens a non-system `ACTIVE` table's detail page
- **THEN** the header has no Manage access button, and access is managed from the Access tab

#### Scenario: Manage access is hidden for a system table even for a full admin

- **WHEN** a `FULL_ADMIN` opens a system table's detail page
- **THEN** the header has no Manage access button, as on any table, while the Access tab remains offered for its read-side grants

#### Scenario: A system table still offers Connect

- **WHEN** a user opens an `ACTIVE` system table's detail page
- **THEN** **Connect** is present while **Add column** and **Delete table** are both absent
- **AND** the JSON-editor toggle is present, since it writes nothing

#### Scenario: An enrichment table offers Connect

- **WHEN** a user opens an `ACTIVE` enrichment table's detail page and its payload names a source table
- **THEN** **Connect** is present as the header's primary action

#### Scenario: Header actions follow the fixed order

- **WHEN** the detail header renders for a user with every permission on an `ACTIVE` table whose columns are unchanged
- **THEN** the controls appear in the order Delete table, Connect, JSON-editor toggle — the toggle last, after the primary Connect
- **AND** with the JSON view on, only the copy-definition control and the toggle remain, the toggle last

#### Scenario: Staged column edits replace the header actions

- **WHEN** the working copy of the columns is changed
- **THEN** the header shows Discard and Save and none of Delete table, Connect or the JSON-editor toggle

#### Scenario: A not-yet-active table shows Publish in their place

- **WHEN** the detail header renders for a `PENDING` or `FAILED` table and the user has `canModify`
- **THEN** **Publish** is shown, and neither **Connect** nor **Add column** is

### Requirement: A draft marks what cannot be edited once the table is published

On the schema-definition surface the **Type**, **Value** and **Nullable** column headers SHALL each carry a warning marker, a keyboard-reachable control whose accessible name and tooltip read "The field will become read-only after publishing. Selected values can no longer be edited." The marker's icon SHALL NOT contribute a competing name. The **Sensitive** header SHALL carry no marker, because a column's sensitivity can still be changed once the table is live. The markers SHALL appear on the draft surface only: the live column surface and its add-column panel SHALL NOT carry them.

#### Scenario: The three headers are marked

- **WHEN** the schema-definition surface renders
- **THEN** the Type, Value and Nullable headers each carry a warning marker that can be focused by keyboard
- **AND** the Sensitive header carries none

#### Scenario: The marker explains itself

- **WHEN** the author focuses or hovers a marker
- **THEN** a tooltip reads "The field will become read-only after publishing. Selected values can no longer be edited."

#### Scenario: The live surface carries no markers

- **WHEN** the columns grid and the add-column panel of an `ACTIVE` table render
- **THEN** none of their headers or labels carries the marker
