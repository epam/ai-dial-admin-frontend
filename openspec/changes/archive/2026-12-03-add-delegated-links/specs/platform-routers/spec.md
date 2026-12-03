# Spec Delta

## MODIFIED Requirements

### Requirement: Router detail view tab set
The system SHALL render a router's detail view with the tabs `Properties`, `Features`, `Resource Dependencies`,
`Catalog`, and `Roles`, in that order, and SHALL insert `Parameters` after `Features` only while the router has an
app-type schema selected, or while it has a non-empty `editorUrl` and the `UI` view is offered (see "Embedded router
UI"). The view SHALL NOT render an `Interceptors` or `Audit` tab. A
router opened from the `file` root SHALL be read from DIAL Core's config-file endpoint and rendered read-only,
with the ADMIN|CORE JSON format selector hidden.

#### Scenario: Detail view without a schema
- **WHEN** a user opens a router that has no `applicationTypeSchemaId` and no `editorUrl`
- **THEN** the tab list reads `Properties`, `Features`, `Resource Dependencies`, `Catalog`, `Roles`

#### Scenario: Detail view with a schema
- **WHEN** a user opens a router that has an `applicationTypeSchemaId`
- **THEN** the tab list reads `Properties`, `Features`, `Parameters`, `Resource Dependencies`, `Catalog`, `Roles`

#### Scenario: Detail view with an editor URL and no schema
- **WHEN** a user opens a router that has an `editorUrl` and no `applicationTypeSchemaId`
- **THEN** the tab list reads `Properties`, `Features`, `Parameters`, `Resource Dependencies`, `Catalog`, `Roles`

#### Scenario: Clearing the editor URL removes the tab
- **WHEN** a user clears the `Editor URL` field of a router that has no schema
- **THEN** the `Parameters` tab disappears, and the view stays on or returns to `Properties`

#### Scenario: No Interceptors or Audit tab
- **WHEN** a user opens any router's detail view
- **THEN** no `Interceptors` and no `Audit` tab is shown

#### Scenario: File-defined router opens read-only
- **WHEN** a user opens a router from the `file` root
- **THEN** the system opens `/platform-routers/{id}?configFile=true`, reads it from the config-file
  endpoint, renders every field read-only, and shows no ADMIN|CORE format selector

## ADDED Requirements

### Requirement: Router Resource Dependencies tab holds delegated links
The router's `Resource Dependencies` tab SHALL edit the router's `resourceDependencies` array with the delegated
links grid, modal, target options, validation and persistence shape of `application-resource-dependencies`. It SHALL
show no switcher and no Admin consent block. An empty array SHALL be omitted on save, and the tab SHALL be read-only
for a router opened from the `file` root and for a read-only user.

#### Scenario: Links only
- **WHEN** a user opens the `Resource Dependencies` tab of a router
- **THEN** the delegated links grid and `Add link` are shown, and no switcher and no Admin consent block

#### Scenario: Adding a link to a router
- **WHEN** a user adds a link to model `m` and saves the router
- **THEN** the saved router's `resourceDependencies` contains a link to `models/platform/m` with `delegate` `true`

#### Scenario: Removing the last link
- **WHEN** a user removes the only link and saves
- **THEN** the saved router has no `resourceDependencies` property

#### Scenario: Entries other than links are preserved
- **WHEN** a router read from Core holds an entry without `delegate` (written outside the UI)
- **THEN** the grid does not list it, and saving other changes sends it back unchanged

#### Scenario: Decision-mode hint
- **WHEN** the router is in decision mode and a link targets a router
- **THEN** the row shows a note that Core ignores a link to a router in decision mode, and the link is still saved

#### Scenario: File-defined router
- **WHEN** a user opens a router from the `file` root
- **THEN** the tab shows its links without Add, Edit, Duplicate or Remove controls
