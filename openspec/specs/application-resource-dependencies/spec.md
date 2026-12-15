# application-resource-dependencies Specification

## Purpose
The `Resource Dependencies` tab on the public-bucket and platform-bucket `Assets ▸ Applications` detail views:
editing an application's declared resource dependencies, the admin-consent block that approves, re-approves
and revokes consent for them through DIAL Core directly, and, on platform-bucket applications, the delegated
links that Core accepts only there. Replaces the deployment-name `Dependencies`
tab on that surface. Created by archiving change `add-application-resource-dependencies`.
## Requirements
### Requirement: Resource Dependencies tab on application detail views
The system SHALL provide a `Resource Dependencies` tab on the public-bucket and the platform-bucket Assets >
Applications detail views, before `App Routes`. It SHALL NOT appear on the admin-backend Applications view or on
toolsets. The tab of a router is specified by `platform-routers`.

#### Scenario: Public application shows the new tab and not Dependencies
- **WHEN** a user opens a public-bucket application's detail view
- **THEN** a `Resource Dependencies` tab is present and no `Dependencies` tab is present

#### Scenario: Platform application shows the new tab and not Dependencies
- **WHEN** a user opens a platform-bucket application's detail view
- **THEN** a `Resource Dependencies` tab is present before `App Routes` and no `Dependencies` tab is present

#### Scenario: Admin-backend Applications view is unchanged
- **WHEN** a user opens an application on the admin-backend Applications view
- **THEN** its `Dependencies` tab is present and no `Resource Dependencies` tab is present

### Requirement: Deployment-name dependencies stay out of Assets applications
The `Dependencies` tab (the deployment-name `dependencies[]` editor) SHALL NOT appear on any Assets > Applications
detail view, public or platform; the admin-backend Applications view SHALL keep it. The `dependencies` property SHALL
remain part of the application model and editable through the JSON editor.

#### Scenario: Deployment dependencies remain editable as JSON
- **WHEN** a user enables the JSON editor on an Assets > Applications detail view
- **THEN** the `dependencies` array is present in the editable document

### Requirement: Declared dependencies grid
The tab SHALL render, below the consent block, a grid that fills all remaining vertical space of the
tab. Its header SHALL show the label `Resource Dependencies: {n}` with the live number of declared
dependencies, and an `Add dependency` button aligned to the opposite edge. The grid SHALL have the
columns `Link ID`, `Target Path`, `Access`, `Required` and an action column offering Edit, Duplicate
and Remove. `Access` SHALL list the granted rights, `Required` SHALL show a yes/no state, and long
paths SHALL stay reachable in full through an ellipsis tooltip. Rows SHALL be shown in declaration
order. When there are no dependencies the grid SHALL show an empty state.

`Add dependency` SHALL be disabled, with an explanation, when the declaration already holds 100
entries.

#### Scenario: Header shows the live count
- **WHEN** an application declares three dependencies
- **THEN** the grid header reads `Resource Dependencies: 3`, and after one is removed it reads
  `Resource Dependencies: 2` without saving

#### Scenario: Grid fills the space below the consent block
- **WHEN** the tab is displayed
- **THEN** the grid occupies the remaining height of the tab and scrolls its own rows

#### Scenario: Rows show all columns
- **WHEN** an application declares `{ link_id: "skills-link", target: { url: "skills/{current-user}/" }, access: ["WRITE","READ"], required: true }`
- **THEN** its row shows `skills-link`, `skills/{current-user}/`, both rights, and a required state of yes

#### Scenario: Empty declaration
- **WHEN** an application has no `resource_dependencies`
- **THEN** the grid shows its empty state and the header reads `Resource Dependencies: 0`

#### Scenario: Add is capped
- **WHEN** the declaration holds 100 entries
- **THEN** `Add dependency` is disabled and conveys why

### Requirement: Add and edit dependency modal
`Add dependency` and a row's Edit action SHALL open a modal with:

- `Link ID` — text input, required;
- `Target path` — text input, required, with the placeholder
  `e.g. skills/{current-user}/ or files/public/folder/`;
- `Access` — `Read` and `Write` checkboxes;
- `Required` — a switch described by "A required dependency that is declined or unresolvable fails the
  call instead of the app running without it";
- footer buttons `Cancel` and `Add` (`Save` when editing).

Selecting `Write` SHALL also select `Read`, and `Read` SHALL be disabled (and remain selected) while
`Write` is selected. A new dependency starts with `Read` selected. While no right is selected the
modal SHALL show "Select at least one access right" next to `Access`. The confirm button
SHALL be disabled until `Link ID` and `Target path` are non-empty and every validation rule holds.
Confirming SHALL update the entity's draft only; nothing SHALL be persisted until the header Save.

#### Scenario: Write forces Read
- **WHEN** a user selects `Write`
- **THEN** `Read` becomes selected and disabled, and deselecting `Write` re-enables `Read`

#### Scenario: Add is disabled without any access right
- **WHEN** a user deselects `Read` while `Write` is not selected
- **THEN** the message "Select at least one access right" is shown and `Add` is disabled

#### Scenario: Add is disabled until required fields are filled
- **WHEN** the modal opens empty
- **THEN** `Add` is disabled, and it becomes enabled only after both `Link ID` and `Target path` hold
  valid values

#### Scenario: Adding appends a row in the draft
- **WHEN** a user fills the modal with Link ID `docs`, path `files/public/folder/`, Read, Required off and
  presses `Add`
- **THEN** the modal closes, the row appears last in the grid, and the entity is marked as changed

#### Scenario: Editing replaces the row in place
- **WHEN** a user edits a row, changes its path and presses `Save`
- **THEN** the row keeps its position and shows the new path

#### Scenario: Cancel discards the modal input
- **WHEN** a user presses `Cancel`
- **THEN** the modal closes and the declaration is unchanged

### Requirement: Dependency validation mirrors Core
The UI SHALL validate a dependency with the same rules Core applies at write time and SHALL show the
first failing rule next to the offending field:

- `Link ID` is required (after trimming) and unique among the declaration's dependencies
  (case-sensitive; the row being edited is excluded).
- `Target path` is required (after trimming). A path that is exactly `*` is the star and SHALL follow
  "Star dependency entry" instead of the rules in this item. After removing one trailing `/` and decoding each
  segment (an undecodable segment is kept as is), the first segment SHALL be one of `files`, `prompts`,
  `conversations`, `applications`, `toolsets`, `skills`; a first segment of `users` SHALL be rejected
  with a message pointing to the `{current-user}` form; a path with only the type segment SHALL be
  rejected; `{current-user}` SHALL be accepted only as the second segment; no segment after the first
  may be empty, contain `*`, or equal `.` or `..`.
- At least one access right is present, and `SHARE` is never offered.
- `Write` is not a valid right on a target whose decoded first segment is `applications` or `toolsets`.
  The modal SHALL show the error next to `Access`, naming the type, and SHALL keep `Write` selectable
  and selected. The error SHALL appear or clear as either the path or the access changes. This rule does
  not apply to the star.

Core remains authoritative: a validation error returned by Core on Save SHALL be reported through the
normal save error notification.

#### Scenario: Both documented examples are accepted
- **WHEN** a user enters path `skills/{current-user}/` and, separately, `files/public/folder/`
- **THEN** each is accepted as valid

#### Scenario: Unknown root is rejected
- **WHEN** a user enters path `models/public/x`
- **THEN** the modal shows an error naming the allowed type roots and `Add` stays disabled

#### Scenario: Concrete personal path is rejected
- **WHEN** a user enters path `users/abc/files/x`
- **THEN** the modal shows an error telling the user to declare personal targets as
  `{type}/{current-user}/…`

#### Scenario: Bare type root is rejected
- **WHEN** a user enters path `files/` or `files/public` (a bucket with nothing after it)
- **THEN** the modal shows an error that a folder or resource within a bucket is required
- **AND** `files/public/` is accepted

#### Scenario: Empty segment is rejected
- **WHEN** a user enters path `files/public//x`, or one ending in `//`
- **THEN** the modal shows an error that the path must not contain empty segments

#### Scenario: Placeholder in the wrong position is rejected
- **WHEN** a user enters path `files/public/{current-user}/`
- **THEN** the modal shows an error that the placeholder is valid only as the second segment

#### Scenario: Wildcards and relative segments are rejected
- **WHEN** a user enters path `files/public/*` or `files/public/../x`
- **THEN** the modal shows the corresponding error and `Add` stays disabled

#### Scenario: Encoded relative segment is rejected
- **WHEN** a user enters path `files/public/%2e%2e/x`
- **THEN** the modal rejects it as a relative segment

#### Scenario: Duplicate Link ID is rejected on create
- **WHEN** a user enters a Link ID that another dependency already uses
- **THEN** the modal shows a uniqueness error and `Add` stays disabled

#### Scenario: Editing a row does not conflict with itself
- **WHEN** a user edits a row without changing its Link ID
- **THEN** no uniqueness error is shown

#### Scenario: Write on an applications or toolsets target is rejected
- **WHEN** a user enters path `applications/public/x/` and, separately, `toolsets/public/x/`, and
  selects `Write`
- **THEN** the modal shows an error next to `Access` saying Write is not allowed on that type, and
  `Add` stays disabled
- **AND** `Write` remains selected and selectable

#### Scenario: Write error follows the path
- **WHEN** a user selects `Write` with path `applications/public/x/`, then changes the path to
  `files/public/x/`
- **THEN** the error disappears and `Add` becomes enabled

#### Scenario: Read on an applications or toolsets target is accepted
- **WHEN** a user enters path `applications/public/x/` with only `Read` selected
- **THEN** the dependency is accepted as valid

#### Scenario: Encoded applications root is rejected for Write
- **WHEN** a user selects `Write` with path `%61pplications/public/x/`
- **THEN** the modal shows the same error as for `applications/public/x/`

### Requirement: Duplicating a dependency
A row's Duplicate action SHALL insert a copy directly after the source row without opening a modal.
The copy's `Link ID` SHALL be the source's followed by `_copy`; when that is taken, `_copy2`, `_copy3`
and so on until unique. All other fields SHALL be copied.

#### Scenario: First duplicate
- **WHEN** a user duplicates the row with Link ID `docs`
- **THEN** a new row `docs_copy` with identical path, access and required state appears right below it

#### Scenario: Repeated duplicate stays unique
- **WHEN** a user duplicates `docs` twice
- **THEN** the rows are `docs`, `docs_copy2`, `docs_copy` in order of insertion after the source,
  and all Link IDs are distinct

### Requirement: Removing a dependency
A row's Remove action SHALL remove the dependency from the draft and mark the entity changed. When the
last dependency is removed, `resource_dependencies` SHALL be omitted from the saved body rather than
saved as an empty array.

#### Scenario: Remove updates draft only
- **WHEN** a user removes a row
- **THEN** the row disappears, the count drops, and nothing is sent to Core until the header Save

#### Scenario: Removing the last row omits the property
- **WHEN** a user removes the only dependency and saves
- **THEN** the request body carries no `resource_dependencies` property

### Requirement: Dependency persistence shape
Dependencies SHALL be stored in the application's `resource_dependencies` array. Each entry SHALL have
the shape `{ "kind": "dial.resourceLink", "link_id": <string>, "target": { "url": <string> },
"access": [<"READ" | "WRITE">...], "required": <boolean> }`. `access` SHALL be emitted in the fixed
order `READ`, `WRITE`. `required` SHALL be written explicitly as a boolean.

#### Scenario: Entry shape
- **WHEN** a user adds a dependency with Read and Write selected and Required on, then saves
- **THEN** the saved array contains `{ "kind": "dial.resourceLink", "link_id": <id>, "target": { "url": <path> }, "access": ["READ","WRITE"], "required": true }`

#### Scenario: Existing declarations round-trip
- **WHEN** an application already holds `resource_dependencies` and the user changes an unrelated property
- **THEN** the array is sent back unchanged

### Requirement: Admin consent block
Above the grid the tab SHALL render an `Admin consent` block with a header label and, on its opposite
edge, the buttons `Re-Approve`, `Approve` and `Revoke` according to the state matrix below; a
sub-header of labelled values `Status` (`Approved` or `Not approved`), `Last approved by` and
`Last approved at`; and the state-dependent notes. `Last approved by` and `Last approved at` SHALL be
shown whenever Core reports a record exists, including a stale one.

| Saved dependencies | Core status | Status | Buttons |
|---|---|---|---|
| none | any | Not approved | none |
| one or more | no record | Not approved | Approve |
| one or more | `consented` | Approved | Revoke |
| one or more | `stale` | Not approved | Re-Approve, Revoke |

Status SHALL come from Core's `consented` / `stale` flags and SHALL NOT be recomputed in the UI.
`Re-Approve` SHALL NOT be shown unless the record is stale. While the status loads, the block SHALL
show a spinner and the grid SHALL remain usable.

When the draft's declaration differs from the saved one, the approving buttons (`Approve`,
`Re-Approve`) SHALL be disabled and the block SHALL show, in normal text colour, "Approval state
reflects the saved definition - save to update it". Differences in properties other than
`resource_dependencies` SHALL NOT trigger this.

When the record is stale, the block SHALL show, in the error text colour, "Declaration changed since last
approval - re-approve to restore". Whenever a record exists, an `Approved resources` list SHALL show
each approved target with its rights, for example `skills/{current-user}/ (WRITE, READ)`.

The status SHALL be fetched when the tab opens, and re-fetched after a successful Save of the entity,
after Approve and after Revoke.

#### Scenario: Never approved
- **WHEN** an application has saved dependencies and Core reports no record
- **THEN** Status is `Not approved`, only `Approve` is offered, and no approved-resources list is shown

#### Scenario: Approved
- **WHEN** Core reports `consented: true`
- **THEN** Status is `Approved`, the approver and time are shown, the approved resources are listed,
  and only `Revoke` is offered

#### Scenario: Stale after saving a change
- **WHEN** Core reports `stale: true`
- **THEN** Status is `Not approved`, `Re-Approve` and `Revoke` are offered, the red "Declaration changed
  since last approval - re-approve to restore" note is shown, and the previously approved resources are
  listed

#### Scenario: Unsaved edits disable approval
- **WHEN** a user adds a dependency and has not saved
- **THEN** `Approve` / `Re-Approve` are disabled and the "reflects the saved definition" note is shown

#### Scenario: Unrelated unsaved edits do not disable approval
- **WHEN** a user changes the application's description only
- **THEN** `Approve` / `Re-Approve` stay enabled

#### Scenario: Nothing declared
- **WHEN** the saved declaration is empty
- **THEN** no consent button is shown and Status is `Not approved`

#### Scenario: Status refreshes after Save
- **WHEN** a user saves a changed declaration
- **THEN** the consent status is re-read and the block reflects the new state

#### Scenario: Status announced to assistive technology
- **WHEN** the consent state changes
- **THEN** the state text is exposed through a polite live region

### Requirement: Approve and re-approve confirmation
Pressing `Approve` or `Re-Approve` SHALL open a confirmation with the header "Approve declared resources
dependencies?", which SHALL be fully visible without hover, wrapping when needed, the text "The application
will act on the calling user's behalf for the declared
targets, for every user whose own reach covers them. The approval covers exactly the saved declaration
below - any change to it requires re-approval.", the list of the **saved** targets (with rights), and
`Cancel` / `Approve` buttons. When the saved declaration holds the star, the confirmation SHALL also show, in
the error text colour, a warning that the star gives the application the data of every user who calls it, within
the declared access, with that user's rights and an administrator's included, and that the approval covers all
users. The warning SHALL NOT assert a right absent from the saved star declaration. Confirming SHALL call
Core's grant endpoint, then re-fetch status. Cancelling SHALL change nothing. A failure SHALL be reported through
a notification carrying Core's message and SHALL leave the dialog's trigger usable.

#### Scenario: Dialog lists the saved declaration
- **WHEN** a user opens the approve dialog
- **THEN** it lists every saved dependency's path, one per line, and not unsaved ones

#### Scenario: Confirming approves
- **WHEN** a user confirms
- **THEN** a grant request is sent for the application, a success notification is shown, and Status
  becomes `Approved`

#### Scenario: Cancelling approves nothing
- **WHEN** a user cancels
- **THEN** no request is sent

#### Scenario: Core rejects the approval
- **WHEN** Core answers the grant with an error
- **THEN** an error notification shows Core's message and the status is re-read

#### Scenario: Star warning is shown
- **WHEN** a user opens the approve dialog for a saved declaration that holds the star
- **THEN** the dialog lists `*` with its rights and shows the warning about every calling user's data

#### Scenario: Read-only star warning
- **WHEN** a user opens the approve or re-approve dialog for a saved star with read access only
- **THEN** the dialog lists `* (READ)` and warns about every caller's data within the declared access, without
  saying the application can write that data

#### Scenario: No star, no warning
- **WHEN** the saved declaration holds no star
- **THEN** the dialog shows no star warning

#### Scenario: Warning follows the saved declaration
- **WHEN** a user has added the star but not saved it
- **THEN** Approve is disabled as for any unsaved change, and no dialog can be opened with the star warning

### Requirement: Revoke confirmation
Pressing `Revoke` SHALL open a confirmation with `Cancel` / `Revoke` buttons, explaining that the
application will immediately stop acting on users' behalf for the listed resources, for every user, and
that required dependencies will fail the call. The dialog SHALL list the currently **approved**
resources (Core's `grantedResources`) with their rights. Confirming SHALL call Core's withdraw
endpoint, then re-fetch status.

#### Scenario: Dialog lists approved resources
- **WHEN** a user opens the revoke dialog on a stale record
- **THEN** it lists the previously approved targets, not the current draft

#### Scenario: Confirming revokes
- **WHEN** a user confirms
- **THEN** a withdraw request is sent, a success notification is shown, and Status becomes
  `Not approved` with no approved-resources list

### Requirement: Consent unavailable renders the no-data state
The tab SHALL render the standard no-data component, instead of its content and including the grid,
when the consent status cannot be read: Core answers 403 (the user is not an administrator), 404 (Core
without the feature, or the application not found), or the request fails. No feature flag SHALL gate the
tab.

#### Scenario: Non-admin
- **WHEN** Core answers the status read with 403
- **THEN** the tab shows the no-data component and neither the grid nor the consent block

#### Scenario: Core without the feature
- **WHEN** Core answers the status read with 404
- **THEN** the tab shows the no-data component

### Requirement: Core-direct consent client
Consent reads and writes SHALL go to DIAL Core directly, not through the admin backend, using
`GET`, `POST` and `DELETE` on `/v1/admin-consent/applications/{application}` with the application's
path encoded as Core paths are elsewhere on this surface. The client SHALL expose Core's approved-resource
entries (`url`, `access`) to the UI as `path` and `access`, so no UI code depends on that field name.

#### Scenario: Status read maps entries
- **WHEN** Core returns `grantedResources: [{ "url": "skills/{current-user}/", "access": ["WRITE","READ"] }]`
- **THEN** the UI model carries `{ path: "skills/{current-user}/", access: ["WRITE","READ"] }`

#### Scenario: Mutations target the consent endpoint
- **WHEN** an admin approves or revokes
- **THEN** a `POST` or `DELETE` is sent to the application's `/v1/admin-consent/applications/{application}` endpoint respectively

#### Scenario: Approval carries the reviewed list
- **WHEN** an admin approves
- **THEN** the `POST` body is `{ "resources": [{ "url", "access" }] }`, one entry per saved dependency in declaration order
- **AND** Core answers `409` and stores nothing if the application's list changed since it was read

### Requirement: Requests and Delegated links switcher
On a platform-bucket application the tab SHALL show a switcher with `Requests` and `Delegated links`, `Requests`
selected on open. Both options SHALL edit one draft `resource_dependencies` array. A public-bucket application SHALL
show no switcher.

#### Scenario: Switcher on a platform application
- **WHEN** a user opens the `Resource Dependencies` tab of a platform-bucket application
- **THEN** the switcher is shown with `Requests` selected, and the Admin consent block and requests grid are visible

#### Scenario: Delegated links hides consent
- **WHEN** the user selects `Delegated links`
- **THEN** the links grid is shown and the Admin consent block is not

#### Scenario: No switcher on a public application
- **WHEN** a user opens the `Resource Dependencies` tab of a public-bucket application
- **THEN** no switcher is shown and the tab looks as it did before this change

#### Scenario: One draft for both options
- **WHEN** a user adds a request, switches to `Delegated links`, adds a link and saves
- **THEN** both entries are sent in one write of the application, and Discard before saving removes both

### Requirement: Entries are split by `delegate`
An entry SHALL be a delegated link when `delegate` is `true`, and a request otherwise. The requests grid and the
consent computations SHALL see requests only and the links grid links only. Changing an entry of one kind SHALL keep
every entry of the other kind, and the order within each kind, unchanged.

#### Scenario: Links do not appear among requests
- **WHEN** a platform application holds two requests and one link
- **THEN** the requests grid lists the two requests and the links grid lists the one link

#### Scenario: Editing a request keeps the links
- **WHEN** a user edits a request of an application that also holds links
- **THEN** the saved array still holds every link, unchanged

### Requirement: Delegated links grid
The `Delegated links` option SHALL render a grid of the links in declaration order with the columns `Link ID`, `Type`
and `Target`, an `Add link` control, and Edit, Duplicate and Remove actions for a user who can edit. `Target` SHALL
show the short name, without the `<type>/platform/` or `aliases/public/` prefix, and the full URL SHALL stay
reachable through a tooltip.

#### Scenario: Short name in the grid
- **WHEN** a link targets `models/platform/hidden-model`
- **THEN** its row shows type `Model` and target `hidden-model`, and the tooltip shows `models/platform/hidden-model`

#### Scenario: Stored alias is marked
- **WHEN** a link targets `aliases/public/team-alias`
- **THEN** its row shows type `Alias` and target `team-alias` marked as public

#### Scenario: Unresolvable URL is shown raw
- **WHEN** a link's URL is `models/other/x`
- **THEN** its row shows `models/other/x` as the target with an empty type, and saving leaves it unchanged

#### Scenario: Empty and read-only states
- **WHEN** the declaration holds no links, or the entity is read-only
- **THEN** the grid shows an empty state, and a read-only grid shows no Add, Edit, Duplicate or Remove control

### Requirement: Add and edit delegated link modal
`Add link` and Edit SHALL open a modal with `Link ID` (required), `Type` (Model, Application, Router, Alias) and
`Target` (required) fields, and no `Access` or `Required` control. Changing `Type` SHALL clear `Target`. Confirm
SHALL be disabled while a field is invalid.

#### Scenario: Adding a link
- **WHEN** a user chooses type `Model`, target `hidden-model`, enters link ID `hidden` and confirms
- **THEN** the draft gains a link to `models/platform/hidden-model` and the links grid lists it

#### Scenario: Type change clears the target
- **WHEN** a user changes `Type` from `Model` to `Router` after picking a target
- **THEN** `Target` is empty and Confirm is disabled

#### Scenario: No access or required controls
- **WHEN** the link modal is open
- **THEN** it contains no `Access` and no `Required` control

#### Scenario: Editing an unresolvable URL
- **WHEN** a user edits a link whose URL is not of Core's link form without picking a target
- **THEN** the `Target` field shows the raw URL and confirming keeps the URL unchanged

### Requirement: Delegated link target options
The `Target` field SHALL offer the entities of the selected type that DIAL Core lists, both those written through its
API and those declared in its configuration files, labelled by short name. `Alias` SHALL offer platform aliases and
stored (public) aliases, each marked.

#### Scenario: Public alias target
- **WHEN** a user picks a stored alias `team-alias`
- **THEN** the saved URL is `aliases/public/team-alias`

#### Scenario: Option list unavailable
- **WHEN** Core's list of one type cannot be read
- **THEN** the view shows a notice that the options are unavailable and the other types stay selectable

### Requirement: Delegated link validation mirrors Core
A link SHALL require a non-blank `link_id` unique among all entries of the declaration, requests included, and a
target. The declaration SHALL NOT exceed 100 entries counted across requests and links; the add controls SHALL be
disabled and Duplicate SHALL NOT be offered at the limit. Core stays authoritative: a `400` is shown through the standard save error
notification with Core's message.

#### Scenario: Duplicate link ID across kinds
- **WHEN** a request with link ID `a` exists and the user enters `a` for a new link
- **THEN** `Link ID` shows the duplicate error and Confirm is disabled

#### Scenario: Limit reached
- **WHEN** the declaration holds 100 entries
- **THEN** `Add link` and the requests `Add` control are disabled and no row offers Duplicate

#### Scenario: Core rejects the save
- **WHEN** Core answers `400` to the save
- **THEN** the standard error notification shows Core's message and the draft is kept

### Requirement: Delegated link persistence shape
A link SHALL be stored in `resource_dependencies` as `{ "kind": "dial.resourceLink", "link_id", "target": { "url" },
"access": ["READ"], "delegate": true }`, without `required`. `target.url` SHALL be Core's full form
(`<models|applications|routers|aliases>/platform/<encoded name>`, or `aliases/public/<name>`). A request SHALL be
written without `delegate`, and an entry the user did not edit SHALL be sent back exactly as read.

#### Scenario: Entry shape
- **WHEN** a user adds a link to the platform application `app` targeting router `r1` and saves
- **THEN** the saved array contains `{ "kind": "dial.resourceLink", "link_id": <id>, "target": { "url": "routers/platform/r1" }, "access": ["READ"], "delegate": true }`

#### Scenario: Name is encoded
- **WHEN** the picked name contains a space
- **THEN** the saved URL holds the percent-encoded name and the grid shows the decoded name

#### Scenario: Untouched entries round-trip
- **WHEN** a user edits an unrelated property and saves
- **THEN** every entry of the array is sent back unchanged

### Requirement: Admin consent is computed from requests only
The Admin consent block, its confirmations, the `Approved resources` list, the draft-versus-saved comparison and the
stale note SHALL use the requests of the declaration and ignore links. Adding, editing or removing a link SHALL NOT
change consent status or disable the approving buttons.

#### Scenario: Links only
- **WHEN** the saved declaration of a platform application holds one link and no requests
- **THEN** the consent block shows `Not approved` and no buttons

#### Scenario: Link edit does not dirty consent
- **WHEN** a user adds a link to an application whose requests are approved
- **THEN** the status stays `Approved`, `Revoke` stays enabled and no "save to update it" note is shown

#### Scenario: Request edit still dirties consent
- **WHEN** a user changes a request of an approved platform application
- **THEN** the approving buttons are disabled and the "save to update it" note is shown, as before

### Requirement: Star dependency entry
A declaration SHALL be able to hold one **star** entry: a dependency whose `Target path` is exactly `*`, which
stands for everything the calling user can reach, with that user's own rights at the moment of each access,
limited to the entry's `Access`. The editor SHALL accept `*` as the whole value of `Target path` in the add and
edit modal, and the star SHALL follow the rules below instead of the path rules:

- A declaration SHALL hold at most one star. While one exists, `*` SHALL be rejected as the path of any other
  entry with a message that a declaration holds one star only, and the row's Duplicate action SHALL NOT be offered
  on the star.
- `Write` SHALL be accepted together with `*`; no "Write is not allowed" error SHALL be shown for it, because
  Core limits the star to read on applications and toolsets itself. `Share` is never offered.
- `*` combined with anything else in the path (`*/x`, `files/*`) SHALL keep the wildcard error of the path rules.
- `Required` SHALL default to off, as for every new entry.
- While the path is `*` the modal SHALL show a note that the entry gives the application the data of every
  calling user, with that user's rights, and that it takes effect for a user only once they consent or an
  administrator approves the list.

The star SHALL be stored in the same shape as any other dependency: `{ "kind": "dial.resourceLink", "link_id":
<string>, "target": { "url": "*" }, "access": [<"READ" | "WRITE">...], "required": <boolean> }`. It SHALL be
counted by the 100-entry cap and shown in the grid like any other row, with `*` in `Target Path`, and it SHALL be
part of every consent computation and of the approval list like any other request.

#### Scenario: Star is accepted
- **WHEN** a user enters Link ID `all`, path `*`, Read and Write, Required off in the modal
- **THEN** no path or access error is shown and `Add` is enabled

#### Scenario: Star row in the grid
- **WHEN** a declaration holds the star
- **THEN** its row shows `all`, `*`, both rights and a required state of no, and the header count includes it

#### Scenario: Second star is rejected
- **WHEN** the declaration already holds a star and a user enters path `*` for another entry
- **THEN** the modal shows that a declaration holds one star only and `Add` stays disabled

#### Scenario: Editing the star does not conflict with itself
- **WHEN** a user edits the existing star and keeps path `*`
- **THEN** no one-star error is shown

#### Scenario: Star cannot be duplicated
- **WHEN** a declaration holds the star
- **THEN** the star's row offers Edit and Remove and no Duplicate

#### Scenario: Wildcard inside a path stays rejected
- **WHEN** a user enters path `files/public/*` or `*/x`
- **THEN** the modal shows the wildcard error and `Add` stays disabled

#### Scenario: Write on the star is accepted
- **WHEN** a user selects `Write` with path `*`
- **THEN** no error is shown next to `Access`

#### Scenario: Star persistence shape
- **WHEN** a user adds the star with Read and Write, Required off, and saves
- **THEN** the saved array contains `{ "kind": "dial.resourceLink", "link_id": <id>, "target": { "url": "*" }, "access": ["READ","WRITE"], "required": false }`

#### Scenario: Star note in the modal
- **WHEN** the path is `*`
- **THEN** the modal shows the note about every calling user's data, and it disappears when the path changes

### Requirement: Request row actions remain usable after saving

The requests grid SHALL keep Edit, Duplicate and Remove actions functional after a declaration is changed and saved without requiring a page refresh. Actions SHALL identify the selected request by its unique link ID and operate on the current declaration, even when a grid renderer retains an earlier row object or callback. Existing read-only, declaration-limit and star restrictions SHALL continue to apply.

#### Scenario: Edit after saving a different request
- **WHEN** a user changes one request, saves, and edits another request without refreshing
- **THEN** the edit modal opens with the second request's current values and its changes can be saved

#### Scenario: Duplicate after saving
- **WHEN** a user saves a changed declaration and duplicates another eligible request without refreshing
- **THEN** a copy of the current request is inserted immediately after it with a unique link ID

#### Scenario: Remove after saving
- **WHEN** a user saves a changed declaration and removes another request without refreshing
- **THEN** that request is removed and all other requests and delegated links remain intact

#### Scenario: Retained callbacks and updated row data
- **WHEN** a grid row action uses a callback or row object retained from before a save
- **THEN** the action targets the current request with the same link ID and does not restore older values

#### Scenario: Existing constraints remain in force
- **WHEN** a declaration is read-only or full, or the selected request is a star
- **THEN** its row actions retain the applicable read-only, limit, and star-duplication restrictions
