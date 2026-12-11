## ADDED Requirements

### Requirement: Created applications declare the star by default
An Assets Application created through the creation modal, in the public bucket or the platform bucket, SHALL be
created with a `resource_dependencies` declaration holding exactly one entry, the star:
`{ "kind": "dial.resourceLink", "link_id": "all", "target": { "url": "*" }, "access": ["READ","WRITE"],
"required": false }`. The modal SHALL offer no control for it and SHALL NOT mention it; the administrator can
edit or remove the entry afterwards on the `Resource Dependencies` tab. The declaration SHALL NOT be approved by
creating the application: Admin consent starts as `Not approved`.

When the modal is seeded with values that already carry a `resource_dependencies` declaration, that declaration
SHALL be kept as given and no star SHALL be added. Duplicating, importing and saving a new version of an existing
application SHALL NOT add or change the star: they keep the source's declaration.

#### Scenario: Public application is created with the star
- **WHEN** an administrator creates an application in the public bucket and submits the modal
- **THEN** the create request body holds `resource_dependencies` with the single star entry, `required` false

#### Scenario: Platform application is created with the star
- **WHEN** an administrator creates an application in the platform bucket and submits the modal
- **THEN** the create request body holds the same single star entry

#### Scenario: No control in the modal
- **WHEN** the creation modal is open on either step
- **THEN** no control or text about resource dependencies or the star is displayed

#### Scenario: Star is editable after creation
- **WHEN** an administrator opens the created application's `Resource Dependencies` tab
- **THEN** the grid lists the star row and Admin consent shows `Not approved` with an `Approve` button

#### Scenario: Seeded declaration is not overridden
- **WHEN** the modal is opened with initial values that include a `resource_dependencies` declaration
- **THEN** the created application carries that declaration and no extra star

#### Scenario: Existing applications are untouched
- **WHEN** this behaviour is deployed
- **THEN** no existing application's declaration is read, written or migrated by it
