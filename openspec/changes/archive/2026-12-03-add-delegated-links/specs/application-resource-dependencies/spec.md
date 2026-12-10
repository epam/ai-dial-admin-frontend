# Spec Delta

## REMOVED Requirements

### Requirement: Resource Dependencies tab on public-bucket application detail view
**Reason**: The tab is no longer public-bucket only. Core (ai-dial-core#2421) accepts delegated links on
platform-bucket applications, so the platform detail view gains the tab; the replacement requirement below keeps the
rest of this requirement (no `Dependencies` tab on Assets > Applications, unchanged admin-backend view, JSON-editable
`dependencies`).
**Migration**: See "Resource Dependencies tab on application detail views".

## ADDED Requirements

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
