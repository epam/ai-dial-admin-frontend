# Spec Delta

## MODIFIED Requirements

### Requirement: Creating a plugin requires a name and a type
The system SHALL open a two-step create wizard with Properties and Settings. Properties SHALL contain a validated instance name and required PluginId selected from loaded Core providers. The name SHALL use the shared entity-name validation and SHALL be rejected when it contains `/`. Settings SHALL default to `{}`. Submitting SHALL create the resource and navigate to its detail view.

#### Scenario: Submit is blocked without a type
- **WHEN** a user fills the name without selecting a PluginId
- **THEN** the wizard reports PluginId as required and nothing is sent to Core

#### Scenario: Create type placeholder
- **WHEN** a user opens the plugin create wizard without selecting a provider
- **THEN** the PluginId selector shows a localized selection placeholder

#### Scenario: A name containing a slash is rejected
- **WHEN** a user enters a name containing `/`
- **THEN** the name field shows a validation error and nothing is sent to Core

#### Scenario: A taken name is refused
- **WHEN** a user submits a name that already exists on the Platform tab
- **THEN** the unique-name error is shown and no write is made

#### Scenario: Settings default to an empty object
- **WHEN** a user creates a plugin without touching `settings` and `{}` satisfies the provider schema
- **THEN** the write carries `settings: {}`

#### Scenario: Create navigates to the detail view
- **WHEN** Core accepts the create
- **THEN** a success notification is shown and the user lands on the new plugin's detail view

#### Scenario: Failed creation preserves the draft
- **WHEN** Core rejects creation
- **THEN** an error notification shows Core's message and the wizard retains the entered values

### Requirement: Plugin writes carry only type and settings
The system SHALL build every plugin write body from `pluginId` and `settings` alone, with no `type`, `name`, timestamp, `_metadata` or provider metadata. Creates SHALL send `If-None-Match: *`; updates SHALL send the entity's ETag.

#### Scenario: Body has no extra fields
- **WHEN** a plugin is created or saved
- **THEN** the request body contains exactly `pluginId` and `settings`

#### Scenario: Update uses the fetched ETag
- **WHEN** a user saves an edited plugin
- **THEN** the write carries the ETag read with the entity

#### Scenario: Create uses a nonexistence precondition
- **WHEN** a user creates a plugin
- **THEN** the write carries `If-None-Match: *`

### Requirement: Plugin detail view edits type and settings
The system SHALL render `/platform-plugins/<name>` with Properties and Settings tabs and the whole-entry JSON toggle. Properties SHALL show the resource info header, PluginId and read-only Targets, followed by the nonblank provider Description and read-only provider schema when provided. Settings SHALL edit `settings`. Save, discard and delete SHALL retain existing change tracking. No Roles tab, editable instance description, display name or catalog fields SHALL be shown; the name SHALL NOT be editable.

#### Scenario: Properties tab shows the two fields
- **WHEN** a user opens a plugin
- **THEN** Properties shows the info header, PluginId and Targets, followed by Description and the read-only schema when provided; there is no Roles tab

#### Scenario: Save and discard follow edits
- **WHEN** a user changes PluginId or settings
- **THEN** save and discard become enabled, discard restores the loaded values, and a successful save shows a success notification and refreshes the view

#### Scenario: Core rejection is shown
- **WHEN** Core answers a save with `422`, for example a warning on `pluginId` or `settings.<path>`
- **THEN** an error notification shows Core's message and the form keeps the user's edits

#### Scenario: JSON toggle edits the whole entry
- **WHEN** a user turns the whole-entry JSON editor on
- **THEN** the entry is shown and editable as JSON, with no format selector for a config-file entry

#### Scenario: A config-file plugin opens read-only
- **WHEN** a user opens a plugin from the config.json tab
- **THEN** every field is read-only and save and delete are not offered

### Requirement: Plugin entries are not connected to other entities in this version
The system SHALL provide plugin base-URL selection for platform models, routers and platform-bucket applications, their supported passthrough interfaces and custom inline translators, and standalone Translator create and detail forms. Other entity and interface URL fields, including non-platform applications, interceptors and upstreams, SHALL retain their existing controls and validation. The system SHALL NOT require an existing plugin entry to retain a previously saved reference or block plugin deletion because of a reference.

#### Scenario: URL fields are unchanged
- **WHEN** a user edits a non-platform application or interceptor entity or passthrough base URL, its custom inline translator base URL, or an upstream URL
- **THEN** no plugin-specific control is added to that field

#### Scenario: Supported fields offer plugin selection
- **WHEN** an admin edits a supported model, router or platform-bucket application base URL, its passthrough interface or custom inline translator base URL, or a standalone Translator base URL
- **THEN** the field offers Url and Plugin choices

#### Scenario: Other URL fields remain unchanged
- **WHEN** an admin edits a non-platform application or interceptor base URL, its custom inline translator base URL, or an upstream URL
- **THEN** no plugin-specific control is added to that field

#### Scenario: Router base URLs use the router target
- **WHEN** an admin selects a plugin for a platform router base URL
- **THEN** known providers without the `router` target are excluded from new choices

#### Scenario: Standalone translators use the translator target
- **WHEN** an admin selects a plugin for a standalone Translator base URL in create or detail
- **THEN** known providers without the `translator` target are excluded from new choices

### Requirement: Plugin options use both Core configuration sources
The system SHALL obtain plugin names with the caller's credentials from Core's Platform metadata (`GET /v1/metadata/plugins/platform/`, including all pages) and config-file names (`GET /v1/admin/config/file/plugins`). It SHALL combine successful results and deduplicate names with Platform precedence, then resolve each winning instance's `pluginId` from its source and join it to the caller-authorized provider list. For each supported field, it SHALL offer known-compatible instances and instances whose compatibility is unknown, but exclude known-incompatible instances from new choices. A provider's empty targets list SHALL match no target. Missing or failed instance or provider data SHALL make compatibility unknown, not incompatible, and SHALL produce an accessible localized warning while leaving the instance selectable. A partial or total source-list failure SHALL be reported through an accessible localized warning; successfully read names SHALL remain selectable subject to compatibility. A failed read SHALL NOT be presented as a successful empty population or clear an existing reference.

#### Scenario: Both sources contribute options
- **WHEN** Platform contains `one` and config.json contains `two`
- **THEN** the selector offers `dial-plugin://one` and `dial-plugin://two`

#### Scenario: Duplicate names yield one option
- **WHEN** both sources contain a plugin named `one` with different providers
- **THEN** compatibility is determined from the Platform instance, and the selector offers at most one `dial-plugin://one` option

#### Scenario: One source fails
- **WHEN** one plugin source fails and the other succeeds
- **THEN** a warning identifies unavailable options, compatible and unknown options from the successful source remain selectable, and the current base URL is unchanged

#### Scenario: Neither source can be read
- **WHEN** both plugin sources fail to load
- **THEN** a warning is shown and the existing base URL remains unchanged

#### Scenario: Known provider targets filter new choices
- **WHEN** configured plugins have providers with matching, non-matching and empty target lists for the current field
- **THEN** the selector offers the matching instance and excludes the non-matching and empty-target instances from new choices

#### Scenario: Compatibility cannot be determined
- **WHEN** an instance cannot be read, its provider is missing, or provider discovery fails or is unusable
- **THEN** its name remains selectable and an accessible localized warning indicates that compatibility is unknown

#### Scenario: Saved reference is incompatible or unavailable
- **WHEN** a saved plugin reference is known-incompatible, missing, or has a path suffix
- **THEN** the field displays the reference and retains the complete stored value until the user explicitly changes it

## ADDED Requirements

### Requirement: Plugin providers are discovered from Core
The system SHALL load provider options using the caller's credentials from Core's admin-only preview `GET /v1/admin/plugin-providers`. The PluginId field SHALL retain its label and show an accessible loader while providers load and the selector otherwise. Creation SHALL require an available provider selection.

#### Scenario: Providers populate PluginId
- **WHEN** Core returns providers with IDs `alpha` and `beta`
- **THEN** the PluginId selector offers `alpha` and `beta`

#### Scenario: Providers are loading
- **WHEN** provider discovery is in progress
- **THEN** the PluginId label remains visible with an accessible loader instead of the selector, and Targets remains visible

#### Scenario: Provider list is empty
- **WHEN** Core successfully returns no providers
- **THEN** the PluginId selector is empty and disabled and creation cannot proceed

#### Scenario: Provider request is forbidden or fails
- **WHEN** the provider request returns `403` or fails
- **THEN** the PluginId selector is shown without a separate error message and creation cannot select a provider

#### Scenario: Existing provider is unavailable
- **WHEN** an existing plugin's provider is missing from the list or the list cannot be loaded
- **THEN** its stored PluginId remains visible and unchanged, and unrelated edits do not replace it

### Requirement: Provider metadata follows PluginId
The system SHALL show PluginId and read-only Targets on creation and detail Properties, followed by Description only when nonblank. Targets SHALL show an unavailable placeholder if no targets are available. Detail Properties SHALL show the read-only schema after those fields only when supplied, including an empty object; creation Properties SHALL NOT show it. Metadata SHALL NOT be editable instance fields.

#### Scenario: Changing the selected provider
- **WHEN** a user changes PluginId from one loaded provider to another
- **THEN** Description, Targets and the displayed schema update to the new provider and the existing settings remain unchanged

#### Scenario: Provider has no description or schema
- **WHEN** the selected provider omits a nonblank description or settings schema
- **THEN** the corresponding Description field or Schema section is absent, while PluginId and Targets remain visible

#### Scenario: Provider has a description and schema
- **WHEN** the selected provider supplies a nonblank description and a schema
- **THEN** detail Properties shows PluginId, Targets, Description and Schema in that order, while creation Properties omits Schema

#### Scenario: Provider has an empty schema object
- **WHEN** the selected provider supplies an empty schema object
- **THEN** detail Properties shows the read-only Schema section

### Requirement: Plugin settings have JSON and Form views
The wizard Settings step and detail Settings tab SHALL offer JSONEditor and Form views over the same settings object, initially selecting JSONEditor. Form SHALL be disabled with an explanation when no provider schema is available or it cannot be faithfully rendered. The system SHALL preserve the settings object and all unknown properties across view changes.

#### Scenario: JSON is the default
- **WHEN** a user first opens a plugin Settings step or tab
- **THEN** JSONEditor is selected and displays the current settings object

#### Scenario: Creation Settings step has a minimum height
- **WHEN** a user opens the Settings step in the plugin creation wizard
- **THEN** the step content has a minimum height of 540 pixels

#### Scenario: Form and JSON share data
- **WHEN** a user changes valid settings in Form and switches to JSONEditor, or changes valid JSON and switches to Form
- **THEN** the other view displays the same settings without losing undeclared properties

#### Scenario: No schema
- **WHEN** the selected provider has no settings schema
- **THEN** Form is disabled with an explanation and JSONEditor remains usable

#### Scenario: Unsupported form schema
- **WHEN** a provider schema cannot be faithfully represented by Form
- **THEN** Form is disabled with an explanation and JSONEditor remains usable

### Requirement: Plugin settings remain valid across navigation
The system SHALL require settings to be a syntactically valid JSON object regardless of the visible step, tab or view. Invalid JSON text or non-object values SHALL be retained and SHALL block save and any transition that would discard them. The client SHALL NOT block create or save based on provider schema validation. Core SHALL remain authoritative for schema and provider-specific validation, and its rejection SHALL retain the draft.

#### Scenario: Provider change preserves settings
- **WHEN** a user selects another provider whose schema would reject the existing settings
- **THEN** the settings remain unchanged and create or save is not blocked by client-side schema validation

#### Scenario: Invalid JSON survives attempted navigation
- **WHEN** a user enters invalid JSON and attempts to switch to Form or a different wizard step
- **THEN** the invalid text remains visible and the transition that would discard it is blocked

#### Scenario: Non-object settings remain invalid on another tab
- **WHEN** the user enters a valid JSON value that is not an object and opens Properties
- **THEN** save remains blocked and the draft remains intact

#### Scenario: Core validation fails
- **WHEN** syntactically valid object settings fail the provider's Core validation
- **THEN** Core's rejection is shown in an error notification and the settings draft remains intact

## REMOVED Requirements

### Requirement: Settings carry a no-secrets hint and a preview notice
**Reason**: The user confirmed the existing staged UI removal of the hint and preview notice.
**Migration**: These two notices are no longer displayed; the settings data and Core behavior do not change.
