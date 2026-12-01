# Spec Delta

## MODIFIED Requirements

### Requirement: Start mode follows the access read
The system SHALL resolve one of three modes. Authentication disabled SHALL resolve to full without calling
Core. A `404` answer (org units off) SHALL resolve to full. `adminAccess` `FULL` SHALL resolve to full.
`adminAccess` `NONE` with a unit that grants `read` on a namespace the panel shows a section for SHALL resolve to
unit mode. `NONE` with no units, with units that grant `read` on no such namespace (ancestor units carry empty
permissions), or any other failure, SHALL resolve to denied, which renders the 403 page with no menu.

#### Scenario: Full admin
- **WHEN** Core answers `adminAccess: FULL`
- **THEN** the full panel renders and `isFullAdmin` is `true`

#### Scenario: Unit user
- **WHEN** Core answers `adminAccess: NONE` with one or more units, one of which grants `read` on a content namespace
- **THEN** the panel renders in unit mode, `isFullAdmin` is `false` and `isUnitMode` is `true`

#### Scenario: Unit user holding only a publications read
- **WHEN** Core answers `adminAccess: NONE` with a unit that grants `publications: [read]` and nothing else
- **THEN** the panel renders in unit mode

#### Scenario: No access
- **WHEN** Core answers `adminAccess: NONE` with no units
- **THEN** the 403 page renders

#### Scenario: Member-only caller
- **WHEN** Core answers `adminAccess: NONE` with a unit whose permissions are `org-units: [read]` only
- **THEN** the 403 page renders, with no menu and no panel
- **AND** `isUnitMode` is `false`

#### Scenario: Caller with only ancestor units
- **WHEN** Core answers `adminAccess: NONE` with units whose `roles` are `[]` and `permissions` are `{}`
- **THEN** the 403 page renders, with no menu and no panel
- **AND** `isUnitMode` is `false`

#### Scenario: Member above a unit with content
- **WHEN** Core answers `adminAccess: NONE` with `public/Acme/` granting no permissions (or `org-units: [read]` only)
  and `public/Acme/Risk/` granting `applications: [read]`
- **THEN** the panel renders in unit mode
- **AND** both units remain in the caller's units

#### Scenario: Org units off
- **WHEN** Core answers `404` for the access read
- **THEN** the caller is treated as a full admin and the full panel renders

#### Scenario: Authentication disabled
- **WHEN** authentication is disabled
- **THEN** the caller is treated as a full admin and Core's access endpoint is not called

#### Scenario: Access read fails
- **WHEN** the access read answers `401`, `403` or `5xx`
- **THEN** the 403 page renders

### Requirement: Unit-mode create, edit and delete follow write at the owning unit
In unit mode, every create, edit and delete control SHALL be offered only when `canWriteAt` holds for the view's
namespace and the folder or entity path: the file manager's Create/Add menu, row and bulk actions, folder actions and
drag-and-drop upload, and the Save, Discard and Delete controls and editable fields of a detail view. Otherwise the
same views SHALL show their read-only form. This applies to Applications, Toolsets, Prompts, Files, Skills, Projects
and Conversations alike.

#### Scenario: Writable folder
- **WHEN** the caller holds `write` on the namespace at the owning unit
- **THEN** the folder's create, edit and delete actions are offered

#### Scenario: Read-only folder
- **WHEN** the owning unit grants only `read`, or no unit owns the folder
- **THEN** those actions are not offered

#### Scenario: Create menu in a read-only folder
- **WHEN** a unit user opens a listing at a folder whose owning unit grants only `read` on the view's namespace
- **THEN** the file manager shows no Create or Add menu and no import or upload entry
- **AND** the Create menu returns when the user opens a folder whose owning unit grants `write`

#### Scenario: Detail view follows the owning unit
- **WHEN** a unit user opens a prompt, skill, application, toolset, project or conversation
- **THEN** its edit controls are enabled only if the unit owning its folder grants `write` on that namespace

#### Scenario: Viewer opens a public application or toolset
- **WHEN** a unit user whose owning unit grants only `read` on `applications` or `toolsets` opens one from the Public tree
- **THEN** its fields are disabled and the header shows no Save, Discard or Delete control

#### Scenario: Folder known only from metadata
- **WHEN** a unit user opens an application, toolset, prompt or conversation that carries its folder only in its
  metadata, in a unit where they hold `write`
- **THEN** the view is editable, because the owning unit is resolved from that folder

#### Scenario: Viewer opens a project
- **WHEN** a unit user whose owning unit grants only `read` on `projects` opens a project
- **THEN** its fields are disabled and the header shows no Save, Discard or Delete control

#### Scenario: Viewer opens a conversation
- **WHEN** a unit user whose owning unit grants only `read` on `conversations` opens a conversation
- **THEN** the header shows no Delete control

#### Scenario: Editor opens a conversation
- **WHEN** a unit user whose owning unit grants `write` on `conversations` opens a conversation
- **THEN** the header shows the Delete control

#### Scenario: Read-only state ends with the view
- **WHEN** a unit user leaves a read-only detail view for a folder where they hold `write`
- **THEN** the controls of the next view are not read-only
