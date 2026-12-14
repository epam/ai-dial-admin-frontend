## MODIFIED Requirements

### Requirement: Aliases are created, duplicated and deleted on the stored sources
The system SHALL let a non-read-only admin create an alias on the active stored tab (Platform or Public) through the
Create button, duplicate it, and delete it singly or in bulk from that tab. Create SHALL write
`PUT /v1/aliases/<bucket>/<name>` with `If-None-Match: *`, so an existing alias is never silently replaced, and on
success navigate to the new alias's detail view. Duplicate SHALL use the display name submitted in the popup. Delete SHALL call `DELETE /v1/aliases/<bucket>/<name>` and SHALL NOT
touch the alias's target. A read-only admin SHALL be offered none of these actions. No share, publish, copy, move,
rename-folder or version action SHALL be offered.

#### Scenario: Create is a two-step wizard
- **WHEN** an admin activates Create on the Platform tab
- **THEN** a modal opens with a step indicator; step 1 asks for the ID (with no caption beneath it, only a validation message), display name, display version and description, and step 2 asks for the target type, target and present-as; Next is enabled only when step 1 is valid, and submitting on step 2 writes `aliases/platform/<name>` and opens its detail view

#### Scenario: Create on the Public tab writes the public bucket
- **WHEN** an admin activates Create on the Public tab and submits
- **THEN** the alias is written at `aliases/public/<name>`

#### Scenario: An existing name is refused
- **WHEN** an admin creates an alias whose name already exists in that bucket
- **THEN** Core's refusal is shown in an error notification and nothing is replaced

#### Scenario: Duplicate copies the definition under a new name
- **WHEN** an admin duplicates an alias and enters a new name
- **THEN** a new alias with the same target, present-as, roles and other display fields is created under that name in the same bucket, with the display name submitted in the popup

#### Scenario: Duplicate uses the entered display name
- **WHEN** an admin duplicates a Public or Platform alias and enters a display name different from the original
- **THEN** the new alias retains the entered display name, shows it on Properties and the existing success notification is shown

#### Scenario: Duplicate requires a valid display name
- **WHEN** an admin leaves the duplicate display name empty or enters an invalid value
- **THEN** duplication is blocked and the field follows the existing display-name validation

#### Scenario: A failed duplicate is reported
- **WHEN** Core rejects the duplicate write
- **THEN** an error notification is shown and the new alias is not created

#### Scenario: Delete leaves the target alone
- **WHEN** an admin deletes an alias
- **THEN** only the alias is removed and a success notification is shown

#### Scenario: Read-only admin is offered no mutating action
- **WHEN** a read-only admin opens the Platform tab
- **THEN** no Create, Duplicate or Delete action is offered

#### Scenario: No unsupported action is offered
- **WHEN** an admin opens an alias row's actions or the header actions
- **THEN** no share, publication, copy, move, folder or version action is present

### Requirement: Alias detail view
The system SHALL render an alias detail view with Properties, Target and Roles tabs and a JSON tab. Properties SHALL
show the name (read-only), display name, display version, description, icon URL and intro, in that order, as well as Topics (the create wizard likewise puts the display version straight after the display name, but does not show Topics); it SHALL NOT show a
callable name. Target SHALL show the target type, target and present-as, followed by the alias's
`defaultHeaders` as a key-value grid, the editor the Routers Properties tab uses. The default headers SHALL NOT be
offered on an alias whose present-as (stored, or the target type's default) is Toolset, because Core refuses them
there; a target or present-as change that makes the alias a toolset SHALL clear them. Roles SHALL edit `userRoles` the way the
Models Roles tab does (an "available to specific roles" switch, a grid of roles, add and remove); its tab carries a
warning when `userRoles` is an empty list. Topics SHALL edit `descriptionKeywords`, which remains available in the JSON tab. Save SHALL write only the
fields Core's alias body accepts (`target`, `presentAs`, `userRoles`, `defaultHeaders`, `displayName`, `displayVersion`, `iconUrl`,
`description`, `intro`, `descriptionKeywords`) with the loaded etag as `If-Match`; a 412 SHALL follow the established
etag-conflict handling. A config.json alias SHALL open read-only.

#### Scenario: Properties, Target and Roles are separate tabs
- **WHEN** an admin opens an alias
- **THEN** the tabs are Properties, Target and Roles, and the target fields appear only on Target and the roles only on Roles

#### Scenario: Topics show and edit alias keywords
- **WHEN** an admin opens Properties for an alias with `descriptionKeywords`, adds or removes topics, and saves
- **THEN** the existing topics are shown, the save sends the edited `descriptionKeywords`, a success notification is shown and the JSON tab reflects the saved value

#### Scenario: Invalid topic length
- **WHEN** an admin enters a topic outside the existing allowed length range
- **THEN** the topic editor shows a validation error and blocks applying the invalid value

#### Scenario: Removing the last topic
- **WHEN** an admin removes every alias topic and saves
- **THEN** the alias's keyword override is cleared; Core can show the target's topics in listings

#### Scenario: Discard topic changes
- **WHEN** an admin edits topics and discards the changes
- **THEN** the Topics control returns to the last saved alias keywords without a write

#### Scenario: Failed topic save
- **WHEN** a save of edited topics is rejected
- **THEN** the existing error notification is shown and the edits remain available

#### Scenario: Topics are absent from creation
- **WHEN** an admin opens the Create Alias wizard
- **THEN** no Topics control is shown

#### Scenario: Default headers are edited on Target
- **WHEN** an admin adds the header `X-Team: a` on the Target tab of a model alias and saves
- **THEN** the request body carries `defaultHeaders: {"X-Team": "a"}`

#### Scenario: A toolset alias has no default headers
- **WHEN** an admin opens the Target tab of an alias presented as a toolset
- **THEN** no default headers grid is shown

#### Scenario: Becoming a toolset clears the default headers
- **WHEN** an admin changes the present-as of an alias with default headers to Toolset
- **THEN** its `defaultHeaders` are cleared, so the save is not refused by Core

#### Scenario: Save sends only accepted fields
- **WHEN** an admin edits the description of an alias loaded with extra fields and saves
- **THEN** the request body contains only the accepted alias fields and no `_metadata`

#### Scenario: Unrestricted roles are shown read-only
- **WHEN** the alias has no `userRoles`
- **THEN** the Roles tab shows every role read-only with the "available to specific roles" switch off

#### Scenario: config.json alias is read-only
- **WHEN** an admin opens an alias from the config.json tab
- **THEN** every field, including Topics, is read-only and no Save or Delete action is offered

#### Scenario: Stale etag
- **WHEN** another admin changed the alias and the user saves
- **THEN** Core's 412 is handled as for the other entities and the user's edits are not lost silently
