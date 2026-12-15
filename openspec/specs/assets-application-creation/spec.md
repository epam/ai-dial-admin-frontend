# assets-application-creation Specification

## Purpose

Guided creation of Core-backed Assets Applications with destination-aware identity fields and source configuration.
## Requirements
### Requirement: Assets Applications use a guided creation modal

When an administrator creates an application from `ApplicationRoute.AssetsApplications`, the system SHALL open a dedicated two-step `CreateApplication` modal instead of the generic one-screen entity creation form. The modal SHALL present its two steps, **Details** and **Source**, through the ui-kit `Steps` indicator inside a single dialog, with the Source step's footer offering Back, Cancel, and Finish labeled **Create**.

The first step SHALL contain the existing Assets Application identity controls for id, display name, version, and description, with destination-aware behavior: version is required for a public-bucket destination and omitted for a platform-bucket destination. Public Version SHALL accept text according to `public-asset-versions`, validate complete destination-path uniqueness rather than name-only uniqueness, and synchronize content `display_version` without a separate input. The first step SHALL NOT display source configuration.

The second step SHALL contain source configuration and SHALL constrain its content to a maximum height of 540px while keeping the content accessible through scrolling.

#### Scenario: Identity fields precede source configuration

- **WHEN** an administrator opens creation from Assets Applications
- **THEN** the modal shows the Details and Source steps with Details current
- **AND** the first step displays id, display name, version when the destination is public, and description
- **AND** source configuration is not displayed until the administrator advances to the second step

#### Scenario: Platform destination omits version

- **WHEN** an administrator creates an Assets Application with the platform bucket selected
- **THEN** the first modal step does not display a version field
- **AND** the administrator can advance without a version value

#### Scenario: Second step bounds long source content

- **WHEN** an administrator advances to source configuration
- **THEN** the second-step content has a maximum height of 540px
- **AND** source controls beyond the visible area remain reachable by scrolling

#### Scenario: Public creation accepts a new text version of an existing name
- **WHEN** the folder contains `assistant__stable` and the administrator enters id `assistant` and Version `release candidate`
- **THEN** the available complete destination is accepted without a semver or name-only uniqueness error
- **AND** no separate Display version input appears and the submitted content display version equals `release candidate`

#### Scenario: Invalid or occupied public version blocks advancement
- **WHEN** an entered public Version violates text/path validation or targets an existing complete path
- **THEN** localized validation feedback is shown and advancing/submitting is blocked

#### Scenario: Source step cannot be selected before the details are valid

- **WHEN** the Details step is invalid
- **THEN** Next is unavailable and the Source step cannot be selected in the indicator

### Requirement: Assets Application creation preserves submit outcomes

The dedicated creation modal SHALL use the existing Assets Application create action and preserve the current validation, protected-request, asset refresh, success notification, error notification, and post-create navigation behavior.

#### Scenario: Successful creation follows existing navigation

- **WHEN** an administrator submits a valid Assets Application from the source step and the create action succeeds
- **THEN** the system refreshes the relevant Assets Application collection
- **AND** displays the existing success notification
- **AND** navigates to the created resource using its destination bucket semantics

#### Scenario: Failed creation preserves the draft

- **WHEN** an administrator submits an Assets Application and the create action fails
- **THEN** the system displays the returned error notification
- **AND** keeps the creation modal open with its entered identity and source configuration intact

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
