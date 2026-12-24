## ADDED Requirements

### Requirement: The Connect panel's navigation follows the reading position

The Connect panel SHALL show, beside its content, a named navigation list with one entry per rendered section, the subsections of **Read data** and **Write data** indented under them. The list SHALL stay in place while the content scrolls. Below the layout's tablet breakpoint the list SHALL be hidden and the content SHALL take the full width.

Activating an entry SHALL scroll the content smoothly until that section's heading is flush with the top of the content area, or as far as the content allows, and SHALL move keyboard focus to that heading without a further jump. When the user's system asks for reduced motion the scroll SHALL be immediate.

Exactly one entry SHALL be current at any time, marked visually and exposed to assistive technology:

- on open, the first entry;
- while the user scrolls, the entry of the last section whose heading has reached the top of the content area;
- at the bottom of the content, the last entry;
- after an entry is activated, that entry, during the scroll it causes and until the user next scrolls. This holds even where the content is too short to bring the section to the top, so the entry just chosen is never replaced by another one.

When a subsection is current its parent entry SHALL keep its default look. Entries SHALL be reachable and operable by keyboard.

#### Scenario: The first entry is current on open

- **WHEN** the panel opens
- **THEN** Authentication is the only current entry

#### Scenario: An entry scrolls to its section

- **WHEN** the user activates **Python** under **Write data**
- **THEN** the content scrolls to that section's heading and focus moves to it
- **AND** that entry is the only current one, and neither **Write data** nor the **Python** entry under **Read data** is

#### Scenario: The current entry follows scrolling

- **WHEN** the user scrolls until the heading of **Data formats** passes the top of the content area
- **THEN** **Data formats** becomes the only current entry

#### Scenario: The bottom of the content makes the last entry current

- **WHEN** the user scrolls to the bottom of the content
- **THEN** the last entry of the list is current, even if its heading has not reached the top

#### Scenario: A chosen entry near the bottom stays current

- **WHEN** the user activates an entry whose section cannot reach the top because the content ends first
- **THEN** that entry is current until the user scrolls

#### Scenario: Reduced motion

- **WHEN** the user's system asks for reduced motion and an entry is activated
- **THEN** the content jumps to the section without an animated scroll

#### Scenario: Narrow viewport

- **WHEN** the viewport is below the tablet breakpoint
- **THEN** the navigation list is not shown and every section is reachable by scrolling

### Requirement: Rows are inserted by hand from the Connect panel

The last section of **Write data** SHALL be **Manual insert**, present in the content and the navigation only when the table reports the `write` permission for the viewer. This is the viewer's own console session, not the API key the examples use. The section SHALL be absent wherever **Write data** is.

The section SHALL state that it inserts rows by hand to check that the schema accepts what the user expects, and that ongoing ingestion goes through the table's row endpoint. It SHALL hold an editable text field with an accessible name and an **Insert rows** button.

On open the field SHALL hold a JSON array of one row that names every declared column by its physical source name, without the columns whose name begins with `_`. Each value SHALL be an empty value of the column's type: `0` for `integer`, `long` and `decimal`, `false` for `boolean`, `[]` for `array`, `{}` for `object` and `map`, and an empty string for every other type.

The field is valid when its text parses as a JSON array with at least one entry whose entries are all objects. **Insert rows** SHALL be disabled while the field is invalid, and the field SHALL then show the error "Rows must be a valid JSON array of objects." The panel SHALL NOT check values against column types; the service decides that.

**Insert rows** SHALL send the array to `POST /v1/tables/{name}/rows` of the analytics service as `{"rows": [...]}`, in one request. While the request runs the button SHALL show progress and SHALL NOT accept another activation.

- On success the application SHALL show the success notification "Rows inserted." The panel SHALL stay open.
- On failure it SHALL show an error notification with the service's message. The panel SHALL stay open.

In both cases the field SHALL keep its text, so the user can correct or repeat the insert. Closing the panel SHALL discard the text without a prompt, and the next open SHALL start from the generated row.

#### Scenario: A viewer who can write is offered the section

- **WHEN** the panel opens for a source table reporting `permissions {write:true}`
- **THEN** **Manual insert** is the last entry of the navigation and its section holds the field and the **Insert rows** button

#### Scenario: A viewer who cannot write is not

- **WHEN** the panel opens for a source table reporting `permissions {write:false}`
- **THEN** neither the content nor the navigation has **Manual insert**, and the rest of **Write data** is present

#### Scenario: The field starts from the table's columns

- **WHEN** the panel opens for a table with a `string` column `name`, a `long` column `total`, an `array` column `tags` and a column `_ingested_at`
- **THEN** the field holds an array of one object with `name` as an empty string, `total` as `0` and `tags` as an empty array, and no `_ingested_at`

#### Scenario: Invalid text blocks the insert

- **WHEN** the field holds text that is not JSON, a JSON object, an empty array, or an array holding something other than objects
- **THEN** **Insert rows** is disabled and the field shows "Rows must be a valid JSON array of objects."

#### Scenario: Rows are inserted

- **WHEN** the user activates **Insert rows** with a valid array and the service accepts it
- **THEN** one request carries the array, the notification "Rows inserted." is shown, and the panel stays open with the text unchanged

#### Scenario: The service refuses the rows

- **WHEN** the service rejects the request
- **THEN** an error notification shows the service's message, and the panel stays open with the text unchanged

#### Scenario: A running insert is not repeated

- **WHEN** an insert is in progress and the user activates **Insert rows** again
- **THEN** no second request is sent

### Requirement: Connect panel is a dialog of sections

The Table detail page SHALL offer a **Connect** header action, shown only while the table is `ACTIVE`, and otherwise regardless of the viewer's per-table `write`/`modify` permissions. It SHALL be offered for a table of type **source**, and for a table of type **enrichment** whose payload names a source table: an enrichment is not queryable under its own name, but its columns are readable as table-qualified fields on its source table, and its detail page is the one place a reader is shown how. An enrichment whose payload names no source table SHALL offer no Connect action, since no runnable query can be generated for it. It SHALL NOT be shown for a `PENDING` or `FAILED` table, which has no materialized table to connect to. **Connect** SHALL be the header's primary action, so an `ACTIVE` table always presents exactly one primary action whatever the viewer's permissions are.

Activating **Connect** SHALL open a centered modal dialog titled **Connect table**, dismissible by its close control, by the `Escape` key, and by activating the backdrop. The dialog SHALL have no footer. Its title SHALL stay in place while the content scrolls, and it SHALL fit the viewport at every width.

The dialog SHALL carry a dialog role and modal state with an accessible name matching its title, SHALL move focus into itself on open, SHALL confine `Tab` cycling to itself while open, and SHALL return focus to the **Connect** button on close.

The body SHALL be one scrollable document beside a navigation list of its sections (see "The Connect panel's navigation follows the reading position"). The sections SHALL be, in this order:

1. **Authentication**
2. **Read data** — **Access**, **Python**, **cURL**, **Flight SQL – into pandas**
3. **Write data** — **Access**, **Python**, **cURL**, **Data formats**, **Troubleshooting**, **Manual insert**

All sections SHALL be rendered together, so a reader can scroll through or search the whole text. **Manual insert** SHALL be present only as "Rows are inserted by hand from the Connect panel" allows.

For a **system** table and for an **enrichment** table the panel SHALL offer the read path only: **Write data** and everything under it SHALL be absent from both the content and the navigation. A system table is fed out of band and its row endpoint refuses every write; an enrichment's rows are produced by the enrichment process. In neither case SHALL the panel request the table's access lists, which cannot authorize anything there.

**Authentication** SHALL carry the API-key instruction once, state that every example the panel shows takes the same key, and carry the key **and nothing else**. An endpoint belongs to the surface that reads it: the REST base URL SHALL be shown as its own setup block above **each** REST example — Python and `curl` alike — and the Flight endpoint above the Flight example, so no example asks the reader to set a variable it never uses, and none asks them to find a variable it does. The Python examples SHALL additionally keep their endpoint default inline, so a copied script still runs when the export is skipped; `curl`, which can carry no default, depends on it.

**Write data** SHALL cover posting rows to this table in Python (standard library only) and as a `curl` command. **Read data** SHALL cover querying this table in Python, as a `curl` command, and over Arrow Flight SQL with pandas and the ADBC driver. Flight SQL SHALL appear only under **Read data**, because that endpoint rejects write statements, and the panel SHALL say so. The panel SHALL state that Flight SQL needs its own Python packages, and the setup block of that example SHALL install them.

Each code block SHALL be labelled with the language it holds: **Shell** for a setup block, **Python (template)** for a Python example, **cURL (template)** for a `curl` example. Each SHALL offer a **Copy** action that places that block's exact text on the clipboard and announces the result to assistive technology. The accessible names of the copy actions SHALL tell the blocks apart.

The panel assumes the deployment has API-key authentication and the Flight endpoint enabled. Both are backend configuration this application cannot read; the panel SHALL neither detect nor caveat either.

#### Scenario: Connect is offered on an active table

- **WHEN** the detail view renders an `ACTIVE` table
- **THEN** a **Connect** header action is present, rendered as the header's primary action

#### Scenario: An enrichment table offers Connect with the read path only

- **WHEN** the panel opens for an `ACTIVE` enrichment table
- **THEN** the navigation lists Authentication and Read data with its four sections, and no Write data entry, write snippet or write-role list is present
- **AND** the Access section of Read data lists the roles that can read it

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
- **THEN** a dialog titled **Connect table** opens at its top, showing Authentication, with Read data above Write data
- **AND** the page behind it is not reflowed

#### Scenario: The panel takes and returns focus

- **WHEN** the panel opens
- **THEN** focus moves into the panel and `Tab` cycles within it
- **AND WHEN** the panel is closed by any of its dismissal routes
- **THEN** focus returns to the **Connect** button

#### Scenario: A system table offers the read path only

- **WHEN** the panel opens for a `system` table
- **THEN** no Write data entry, write snippet or write-role list is present
- **AND** the Access section of Read data lists the roles that can read it

#### Scenario: Each group carries only its own authorization

- **WHEN** the panel renders for a source table a client can write
- **THEN** the Access section of Write data names the roles whose entry holds `write` and states no read rule
- **AND** the Access section of Read data names the roles whose entry holds `read` and states no write rule

#### Scenario: Flight SQL appears only under Read data

- **WHEN** the panel renders
- **THEN** Read data holds a Flight SQL example with a statement that the endpoint rejects write statements, and Write data holds none

#### Scenario: Code blocks name their own language

- **WHEN** a `curl` example renders
- **THEN** its block is labelled **cURL (template)**, not Python

#### Scenario: Dismissing the panel

- **WHEN** the panel is open and the user activates its close control, presses `Escape`, or activates the backdrop
- **THEN** the panel closes and the detail page is unchanged

#### Scenario: Copying a snippet

- **WHEN** the user activates a code block's copy action
- **THEN** that block's exact text is placed on the clipboard and a success notification is shown

### Requirement: Connect panel examples are generated from the table schema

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

For an **enrichment** the **Read data** group SHALL state, before its first example, that the query reads through the table it enriches, that every column of the enrichment is reachable as `"<enrichment>.<column>"`, and that any column of the source table the caller has access to may be selected in the same query. That statement SHALL **name** the source table rather than referring to it by a pronoun: two tables are in play, so "that table" resolves against either.

Snippets SHALL read each endpoint from an environment variable whose default is the corresponding configured public endpoint: `DIAL_ANALYTICS_BASE_URL` for the REST surfaces and `DIAL_ANALYTICS_FLIGHT_SQL_URL` for Flight SQL, with the key in `DIAL_API_KEY`. When an endpoint is not configured its default SHALL be a visible placeholder — `<analytics-base-url>` and `grpc://<analytics-host>:32010` respectively — and the panel SHALL show a note to replace it, positioned with **every** export block that carries it — the REST endpoint's export block is repeated above each REST example, and `curl` cannot carry an inline default the way the Python examples can, so a reader working from any one of them SHALL be told the value is a placeholder.

Every name a snippet asks the reader to set SHALL be one the product uses publicly. The analytics service's internal name SHALL NOT appear in any snippet, placeholder, or panel string — a reader configuring a client has no way to connect it to anything they were given.

A table with no declared columns SHALL still render every section, with the write snippet carrying an empty row rather than failing to render.

**The panel's format guidance SHALL be generated from the schema, exactly as its snippets are, and SHALL name this table's own columns rather than the types they happen to have.** For each declared column whose type carries a value-format rule — a timestamp's representation, a decimal's quoting, an array's element shape, a map's string-to-string entries — the panel SHALL state the rule against the column's name, listing the columns of that type when there is more than one. A rule no declared column's type uses SHALL be omitted entirely, so a table of strings and integers shows no format guidance.

The timestamp entry SHALL state the write format — ISO-8601 with `Z` or an explicit offset — **and** that it is the same form queries return, so a value read back can be written unchanged.

Rules that are not per-column SHALL be stated separately from the per-column list. These are the write batch maximum (10 000 rows per request), which closes **Data formats**, and the row limits of **Read data** below. **Data formats** SHALL therefore be present even when no declared column carries a format rule.

**Read data** SHALL state the row limits per surface, under the example they apply to, because they differ in kind and not only in value. The REST limit SHALL follow the Python and the `curl` read example and SHALL NOT appear under **Write data**, where no query runs:

- **REST** (`/v1/queries/execute-sql`) — a query with no `LIMIT` runs with a default of 100; an explicit `LIMIT` above 1 000 is **rejected**, not reduced.
- **Flight SQL** — an oversized `LIMIT` is **clamped** to the endpoint's cap, never rejected; a query whose result exceeds that cap fails outright and returns no partial page. The cap is deployment-configured, so the panel SHALL describe it rather than printing a number.

**Troubleshooting**, placed after the write snippets because the generated snippet already satisfies the rules above, SHALL surface the likeliest rejections as a list, each opening with the message the caller sees, emphasized, followed by what to change: an unknown column, a missing or null value in a non-nullable column, and an authorization failure. The authorization failure SHALL be stated as the `403 forbidden` the backend actually returns, never as "not authorized", with the reason that the key has no write access to this table; it SHALL NOT refer to the role list, which may be empty or absent. The non-nullable rejection (`422`, "column '<col>' is not nullable and must be present with a non-null value") SHALL name this table's non-nullable, non-platform columns, and SHALL be omitted when the table has none. The unknown-column rejection SHALL be presented as one message covering both a mistaken display name and a `_`-prefixed platform column, because the backend does not distinguish them.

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

#### Scenario: The enrichment read path states the qualified form

- **WHEN** the panel opens for an enrichment
- **THEN** it names the source table the query reads through, states that every column of the enrichment is reachable there as `"<enrichment>.<column>"` quoted as one name, and states that any column of the source table may be selected in the same query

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
- **THEN** Data formats shows no per-column guidance and still states the batch maximum

#### Scenario: Row limits are stated per surface

- **WHEN** the panel renders for a source table a client can write
- **THEN** the Python and cURL sections of Read data each state that a query without a limit runs with a default of 100 and that an explicit limit above 1 000 is rejected
- **AND** no section of Write data states a query limit
- **AND** the Flight SQL section states that Flight SQL clamps an oversized limit rather than rejecting it, and fails without a partial page when a result exceeds its cap

#### Scenario: Platform columns are omitted

- **WHEN** a table has a column whose physical name begins with `_`
- **THEN** that column appears in no snippet

#### Scenario: Endpoint defaults to the configured public URL

- **WHEN** a public Analytics endpoint is configured and the user opens the panel
- **THEN** the snippets default `DIAL_ANALYTICS_BASE_URL` to that endpoint

#### Scenario: Flight endpoint falls back to its own placeholder

- **WHEN** no public Flight endpoint is configured
- **THEN** the Flight snippets default `DIAL_ANALYTICS_FLIGHT_SQL_URL` to a `grpc://` placeholder, never to the REST endpoint, and the Flight SQL section shows a note to replace it

#### Scenario: Endpoint falls back to a placeholder

- **WHEN** no public Analytics endpoint is configured
- **THEN** the snippets default `DIAL_ANALYTICS_BASE_URL` to `<analytics-base-url>` and the panel shows a note to replace it with every REST example, under Read data and Write data alike — each `DIAL_ANALYTICS_BASE_URL` export block carries its own copy of the note

#### Scenario: The ordering key is projected by exposed name

- **WHEN** a source table's `ordering_key` names a column whose physical source name differs from its exposed name
- **THEN** the read snippets project that column's exposed name, which is the spelling the query surface binds

#### Scenario: The shared block carries only the key

- **WHEN** the panel renders
- **THEN** the block under Authentication exports `DIAL_API_KEY` and no endpoint variable
- **AND** the Flight SQL example, which needs the key but not the REST endpoint, sets no `DIAL_ANALYTICS_BASE_URL`
- **AND** each REST example is preceded by its own `DIAL_ANALYTICS_BASE_URL` export block

#### Scenario: A table with no columns still renders

- **WHEN** the user opens the Connect panel for an `ACTIVE` table that declares no columns
- **THEN** every section renders and the write snippet carries an empty row

#### Scenario: Rejections are shown after the snippets

- **WHEN** the **Write data** group renders
- **THEN** the unknown-column and authorization rejections appear below the write snippets, each naming the message the caller would see

#### Scenario: An enum column's write snippet uses one of its declared values

- **WHEN** the Connect panel renders the write snippet for a table declaring an enum column whose values are
  `pending`, `running`, `failed`
- **THEN** that column's field in the generated row carries `pending`
- **AND** it does not carry a generic example string

### Requirement: Connect panel states the key and role contract

The panel SHALL instruct the user to supply a DIAL API key through a `DIAL_API_KEY` environment variable rather than pasting it into the script. Every surface the panel shows takes the same key in the same `Api-Key` header; the Flight SQL client sends it as a gRPC call header, which is why its driver option carries the lower-cased name. The panel SHALL NOT render, echo, or offer to generate an actual key; the value in every snippet SHALL be a placeholder.

The panel SHALL read the access lists when it opens: those of the table itself, or, for an enrichment, those of its source table, because the source table's access decides who reads the enrichment. The **Access** section of **Read data** SHALL render the names of the roles whose entry holds `read`, and the **Access** section of **Write data** the names of the roles whose entry holds `write`. These are the only role names the panel SHALL render. The role `*` SHALL be shown as **Everyone (all authenticated users)**.

The panel SHALL NOT name the analytics backend's application roles. Those are derived by that service from a provider-role mapping this application cannot read, they are not names an operator can attach to a key, and the similarly named role this application holds is a different service's notion of the same word. Where the panel must refer to that level of access it SHALL do so descriptively.

For the same reason the panel SHALL NOT present the current viewer's own per-table permissions as a statement about the key the snippets will use: `permissions` describes this console session, while the snippets run under a key the user supplies.

The **Access** section of **Write data** SHALL introduce its list by saying that a key must carry one of these roles or full administrator access. The **Access** section of **Read data** SHALL introduce its list by saying that a key must carry one of these roles, and SHALL follow the list with the note that an administrator key can also read, but a table-scoped role is the better choice for a read-only job. The panel SHALL offer no step or instruction for obtaining an administrator key.

Both sections SHALL close by saying that a full administrator grants roles under the **Access** tab, with the tab's name emphasized; for an enrichment the sentence SHALL name the source table whose tab it is. The panel SHALL offer no access-management control of its own.

When no role holds `write` the panel SHALL say that no roles with write permission are configured for this table and that only a key with full administrator access can. When no role holds `read` it SHALL say that no roles with read permission are configured for this table and that a key with administrator access or general analytics access can still read the table. Neither statement SHALL claim that the table has no roles at all, since roles of the other kind may exist.

While the access request is in flight the panel SHALL show a loading state in place of the role list, and SHALL render every other part of the panel immediately. When the request fails — including the `403` returned to a caller holding neither application role — the panel SHALL replace each role list with the statement that the key must carry a role with read, or write, access to this table, keep every other part rendered, and SHALL NOT surface an error notification. Because that failure hides the role names from exactly the reader who cannot yet write, the panel SHALL NOT be described as guaranteeing that reader an answer.

#### Scenario: Write roles are listed

- **WHEN** the panel opens for a table whose `write` access list contains `analytics-writer`
- **THEN** the Access section of Write data lists `analytics-writer` as a role that lets a key write to this table

#### Scenario: Read roles are listed

- **WHEN** the panel opens for a table on which `analytics-reader` holds `read` and `analytics-writer` holds only `write`
- **THEN** the Access section of Read data lists `analytics-reader` and not `analytics-writer`

#### Scenario: Read roles of an enrichment come from its source table

- **WHEN** the panel opens for an enrichment of `widget_events`
- **THEN** the Access section of Read data lists the roles that hold `read` on `widget_events`
- **AND** it says that a full administrator grants roles under the **Access** tab of `widget_events`

#### Scenario: The everyone grantee is named

- **WHEN** the `read` list contains `*`
- **THEN** the Access section of Read data shows **Everyone (all authenticated users)**, not `*`

#### Scenario: No internal service name is exposed

- **WHEN** any snippet, placeholder, or panel string renders
- **THEN** none of them contains the analytics service's internal name

#### Scenario: No application-role constant is rendered

- **WHEN** any part of the panel renders
- **THEN** neither `FULL_ADMIN` nor `READ_ONLY_ADMIN` appears in it, and the only role names shown are those returned by the table's access lists

#### Scenario: Administrator access is a caution, not an option

- **WHEN** the Access section of Read data lists its roles
- **THEN** it states that an administrator key can also read, and that a table-scoped role is the better choice for a read-only job
- **AND** it offers no step or instruction for obtaining such a key

#### Scenario: Role management is attributed, not pointed at

- **WHEN** the panel refers to granting a role
- **THEN** it attributes that to a full administrator rather than directing the reader to a control that may not be rendered for them

#### Scenario: Empty read list names its consequence

- **WHEN** the panel opens for a table on which no role holds `read`
- **THEN** the Access section of Read data states that no roles with read permission are configured for this table, and that a key with administrator access or general analytics access can still read the table

#### Scenario: Empty write list names its consequence

- **WHEN** the panel opens for a table whose `write` access list is empty
- **THEN** the Access section of Write data states that no roles with write permission are configured for this table and that only a key with full administrator access can
- **AND** it does not present using such a key as the resolution

#### Scenario: Access is loading

- **WHEN** the access request has not yet resolved
- **THEN** the role list shows a loading state and every other part of the panel is already rendered

#### Scenario: Access is unreadable

- **WHEN** the request for the table's access lists fails
- **THEN** each role list is replaced by the statement that the key must carry a role with read, or write, access, no error notification is shown, and every section and snippet still renders

#### Scenario: No key is ever rendered

- **WHEN** the panel renders
- **THEN** the API key in every snippet is a placeholder, and the panel offers no way to reveal or generate a real key

#### Scenario: The panel offers no access-management control

- **WHEN** the panel renders for a viewer who can manage roles
- **THEN** it contains no control that opens the table's access management surface

## MODIFIED Requirements

### Requirement: Table detail gates its actions and column edits by per-table permissions

The table detail view (`components/Analytics/Tables/TableDetailView.tsx`) SHALL gate its mutating affordances independently:

- **Delete table** SHALL be shown only when `canDelete` (`FULL_ADMIN` and non-system).
- **Connect** SHALL be shown regardless of permission, as the header's primary action, for every `ACTIVE` **source** table and for every `ACTIVE` **enrichment** table whose payload names a source table (see "Connect panel is a dialog of sections").
- The **JSON-editor toggle** SHALL be shown on every `ACTIVE` table regardless of permission, because there it opens a read-only view of the stored definition and writes nothing (see "An ACTIVE table's definition can be read as a JSON document"); on a `PENDING`/`FAILED` table it SHALL be shown only when `canModify`, because there it authors the schema (see "A table draft can be authored as a JSON document"). It follows that an `ACTIVE` table always presents at least one header action, whatever the viewer's permissions are and whether or not Connect can be offered for it.
- The detail header SHALL offer **no** row-insert action. Rows are inserted by hand only from the Connect panel, where the `write` permission gates the **Manual insert** section (see "Rows are inserted by hand from the Connect panel"); that permission therefore gates nothing in the detail header.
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
a table schema" and "Connect panel examples are generated from the table schema".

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

## REMOVED Requirements

### Requirement: Table detail Connect panel

**Reason**: The side panel with two tabs becomes a dialog with one scrollable text.
**Migration**: See "Connect panel is a dialog of sections".

### Requirement: Connect panel snippets are generated from the table schema

**Reason**: The note about the shortened projection is dropped and the limits and rejections move to named sections.
**Migration**: See "Connect panel examples are generated from the table schema".

### Requirement: Connect panel states the authentication and role contract

**Reason**: The write and read tabs that carried the statements no longer exist.
**Migration**: See "Connect panel states the key and role contract".
