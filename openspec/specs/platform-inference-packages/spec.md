# platform-inference-packages Specification

## Purpose

The `Governance > Inference Packages` admin surface over DIAL Core's package records (`/v1/packages/platform/<name>`): named sets of models and aliases, such as the `weak`, `medium` and `strong` tiers, that a policy can name as `@<name>` instead of listing deployments. Read and written directly through Core, never through the admin backend. Added by archiving change `inference-packages`.

## Requirements

### Requirement: Governance > Inference Packages menu entry
The system SHALL add an `Inference Packages` item to the Governance group, after `Policy Assignments`, linking to `/platform-inference-packages`. The item SHALL always be present in the configuration and SHALL be hidden through `DISABLE_MENU_ITEMS` like any other menu item; no dedicated feature flag exists.

#### Scenario: Packages follow Policy Assignments
- **WHEN** the Governance group of the menu renders
- **THEN** `Inference Packages` appears directly after `Policy Assignments`

#### Scenario: Flag off hides the entry
- **WHEN** `DISABLE_MENU_ITEMS` lists the item
- **THEN** `Inference Packages` is absent from the Governance group

### Requirement: Packages are read and written directly through Core
The system SHALL list packages with `GET /v1/metadata/packages/platform/`, read one with `GET /v1/packages/platform/<name>`, write one with `PUT` carrying the ETag it was loaded with, and delete one with `DELETE`. A write body SHALL contain only `deployments` and, when set, `description`. The system SHALL NOT call the admin backend for packages.

#### Scenario: Body carries only Core's fields
- **WHEN** a user saves a package
- **THEN** the body holds `deployments` and, if filled, `description`, and no `name`, `status` or other field

#### Scenario: Empty description is omitted
- **WHEN** a user saves a package with an empty Description
- **THEN** the body has no `description`

#### Scenario: No admin-backend request
- **WHEN** a user lists, opens, saves or deletes a package
- **THEN** no request is made to the admin backend

### Requirement: Package list is a flat grid
The system SHALL render the package list as the Platform tab's flat grid: one row per package, with name, author, created-at and updated-at columns taken from Core's resource metadata, and SHALL NOT fetch each row's content to fill the list. The list SHALL NOT offer folders: create-folder, rename-folder, move-to-folder or delete-folder.

#### Scenario: Listing issues no per-row content request
- **WHEN** the package list loads
- **THEN** only metadata requests are issued

#### Scenario: Read-only admin sees no mutating actions
- **WHEN** a read-only admin opens the list
- **THEN** no create, delete or duplicate action is offered

### Requirement: Package names follow Core's rule
The system SHALL require a package name on create and SHALL reject, with an inline error, a name that is empty or contains `/`, `@` or `%`. The name SHALL NOT be editable after create.

#### Scenario: Reserved characters
- **WHEN** a user enters `team/a`, `@a` or `a%b` as the name
- **THEN** an inline error is shown and Next is unavailable

#### Scenario: Name is fixed after create
- **WHEN** a user opens an existing package
- **THEN** the name is shown in the header and no name input is offered

### Requirement: Create modal collects properties and deployments as steps
The system SHALL open a create modal with two steps shown through `Steps`: **Properties** and **Deployments**. Properties SHALL hold **Name** (required) and **Description**. Deployments SHALL hold the picker. The Properties footer SHALL offer Cancel and Next, with Next unavailable while the step is invalid. The Deployments footer SHALL offer Back, Cancel and **Create**, with Create unavailable while nothing is selected. On success the system SHALL show the standard success notification and open the created package.

#### Scenario: Both steps are visible
- **WHEN** a user opens the create modal
- **THEN** Properties and Deployments are shown with Properties current

#### Scenario: Edits survive a step change
- **WHEN** a user fills Properties, selects Next, then Back
- **THEN** the entered values are retained

#### Scenario: Selection required
- **WHEN** nothing is checked on the Deployments step
- **THEN** Create is unavailable

#### Scenario: Failed create keeps the form
- **WHEN** Core rejects the write
- **THEN** one error notification shows Core's message unchanged and the modal stays open with the entered values

### Requirement: Deployments picker offers models and aliases
The picker SHALL be a multi-select grid of rows, each with an avatar, a checkbox, the deployment name and a type marker (**Model** or **Alias**). It SHALL list the platform models and config-file models, and the aliases of the config file, of the platform bucket and of the public bucket. A source that fails to load or is empty SHALL only shorten the list. The picker SHALL NOT offer applications, toolsets or routers.

#### Scenario: Models and aliases are listed together
- **WHEN** Core holds the model `m1` and the alias `strong`
- **THEN** both rows are listed, `m1` marked Model and `strong` marked Alias

#### Scenario: One source failing
- **WHEN** reading public-bucket aliases fails
- **THEN** the other sources' rows are still listed

#### Scenario: Multi-select
- **WHEN** a user checks two rows
- **THEN** both stay checked

### Requirement: Members are stored by the name Core matches budgets against
The system SHALL store a config-file alias or a platform-bucket alias by its bare name, a model by its name, and a public-bucket alias by its url `aliases/public/<name>`. The grid SHALL show the bare name of an alias in every case.

#### Scenario: Public alias stored as url
- **WHEN** a user selects the public alias `strong`
- **THEN** the package `deployments` holds `aliases/public/strong` and the row shows `strong`

#### Scenario: Config alias stored by name
- **WHEN** a user selects the config-file alias `medium`
- **THEN** the package `deployments` holds `medium`

#### Scenario: Stored url is shown by name
- **WHEN** a package holds `aliases/public/strong`
- **THEN** the details page lists `strong` marked Alias and the picker has that row checked

### Requirement: Detail view shows description and deployments
The detail view SHALL show the package name in the header, with the shared header's save, discard and delete, and below it **Description** (editable) and **Deployments**. It SHALL have no tabs, and the header SHALL offer the JSON editor toggle like the other platform entities: the editor shows the package record, edits to `name` and `_metadata` are ignored, and saving sends the edited record with the loaded ETag. Deployments SHALL list the members with avatars and type markers, and a **+ Add deployments** action SHALL open a popup with the picker pre-checked with the current members and **Cancel** and **Save**. Save SHALL replace the members and raise the pending-changes state; Cancel SHALL leave them unchanged. Saving SHALL send the ETag the package was loaded with.

#### Scenario: Section content
- **WHEN** a user opens the package `engineering`
- **THEN** `engineering` is in the header and Description and Deployments are shown, with no name input

#### Scenario: Popup is pre-checked
- **WHEN** a user selects + Add deployments
- **THEN** the current members are checked

#### Scenario: Cancel discards popup changes
- **WHEN** a user changes the checks and selects Cancel
- **THEN** the list is unchanged

#### Scenario: A member that is no longer a deployment
- **WHEN** a package holds a name that no listed model or alias has
- **THEN** it is still listed, without a type marker, and is kept on save

#### Scenario: Save needs a member
- **WHEN** the last member is removed
- **THEN** Save is unavailable

#### Scenario: JSON editor
- **WHEN** a user turns on the JSON editor, changes the description and saves
- **THEN** the package is written with the new description, and a changed `name` is ignored

### Requirement: Duplicate and bulk delete
The system SHALL offer duplicate from the list under a new name, creating a package with the same description and deployments, and SHALL offer bulk delete over the selected rows.

#### Scenario: Duplicate
- **WHEN** a user duplicates `engineering` as `engineering-2`
- **THEN** `engineering-2` exists with the same description and deployments

### Requirement: Delete shows the policies that name the package
Before a package is deleted, from the details page or the list, the system SHALL look up the stored policies whose `object` is `@<name>` or a list containing it, and the confirm popup SHALL list them with a warning that they will stop being valid. With no referencing policy the popup SHALL be the plain delete confirm. If Core still refuses the delete with `409`, the system SHALL show Core's message in one error notification and keep the package.

#### Scenario: Referenced package
- **WHEN** the policy `IMF/imf-eng-1000` has `object` `"@engineering"` and a user deletes `engineering`
- **THEN** the popup lists `imf-eng-1000` and its cost object `IMF`

#### Scenario: Unreferenced package
- **WHEN** no policy names the package
- **THEN** the popup shows no related policies

#### Scenario: Core refuses anyway
- **WHEN** a policy was added after the popup opened and Core answers `409`
- **THEN** one error notification shows Core's message and the package remains

#### Scenario: Bulk delete lists every referencing policy
- **WHEN** a user bulk-deletes two packages named by policies
- **THEN** the popup lists those policies against the package each names

#### Scenario: Lookup failure does not block delete
- **WHEN** the policy lookup fails
- **THEN** the plain confirm is shown and Core's answer decides
