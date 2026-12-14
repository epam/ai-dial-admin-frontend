# platform-plugins Specification

## Purpose
The Plugins entity of the admin console: a plugin is an admin-managed DIAL Core resource with an instance name, a provider ID and settings. Covers the AI Gateway menu entry, Platform and config.json listings, creation, provider metadata and schema-guided editing, detail views, base-URL selection, deletion and i18n.

## Requirements

### Requirement: AI Gateway > Plugins menu entry
The system SHALL add a `Plugins` item to the AI Gateway group of the admin menu, directly after `Translators` and
before `Aliases`, linking to the `/platform-plugins` route. The label SHALL come from i18n
(`MenuI18nKey.PlatformPlugins`). The item SHALL NOT be offered to a caller in unit mode.

#### Scenario: Plugins sits between Translators and Aliases
- **WHEN** the AI Gateway group of the menu renders for a full admin
- **THEN** `Plugins` appears immediately after `Translators` and immediately before `Aliases`

#### Scenario: Unit mode does not offer Plugins
- **WHEN** the menu renders for a caller in unit mode
- **THEN** no `Plugins` item is shown

#### Scenario: Breadcrumb and title use the menu label
- **WHEN** a user opens `/platform-plugins` or a plugin detail view
- **THEN** the list title and the breadcrumb root show the `Plugins` label, and the detail breadcrumb ends in a non-link segment for the plugin

### Requirement: Plugin listing offers Platform and config.json sources
The system SHALL render `/platform-plugins` with the shared tabbed listing over two sources: **Platform**
(`plugins/platform/`) and **config.json** (Core's config-file plugins). Platform SHALL be a flat grid with no
folder affordance and SHALL retain the Create button and delete actions. The config.json tab SHALL be read-only.
The grid SHALL show name, author, created-at and updated-at from Core's resource metadata and SHALL NOT fetch each
row's content to populate the list. No duplicate, move, rename, share, publish or create-folder action SHALL be
offered.

#### Scenario: List shows entries without a folder tree
- **WHEN** a user opens `/platform-plugins`
- **THEN** all plugin resources are direct grid rows with no folder-expand affordance and no Public source

#### Scenario: Listing issues no per-row content request
- **WHEN** the plugin list loads
- **THEN** only metadata requests are issued, with no content request per row

#### Scenario: config.json tab is read-only
- **WHEN** a user opens the config.json tab
- **THEN** config-file plugin names are listed and no create, delete or other mutating action is offered

#### Scenario: A read-only admin is offered no mutating actions
- **WHEN** a read-only admin opens the plugin list
- **THEN** no create or delete action is offered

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

### Requirement: Plugin deletion
The system SHALL delete one or many plugins from the Platform tab and from the detail view after confirmation, with
entity-specific confirmation text, and SHALL touch no other entity. Removing a plugin that another entity still
names with a `dial-plugin://` URL SHALL NOT be blocked by the console, because Core accepts that state.

#### Scenario: Single and bulk delete
- **WHEN** a user confirms deletion of one or several plugins
- **THEN** only those resources are deleted and the list refreshes

#### Scenario: Deletion is not blocked by references
- **WHEN** a plugin is named by a model's `dial-plugin://` base URL
- **THEN** deleting the plugin still proceeds, and nothing is changed on the model

### Requirement: Plugin entries are not connected to other entities in this version
The system SHALL provide plugin base-URL selection for platform models, routers, platform interceptors and platform-bucket applications, their supported passthrough interfaces and custom inline translators, and standalone Translator create and detail forms. Other entity and interface URL fields, including non-platform applications, entity interceptors and upstreams, SHALL retain their existing controls and validation. The system SHALL NOT require an existing plugin entry to retain a previously saved reference or block plugin deletion because of a reference.

#### Scenario: URL fields are unchanged
- **WHEN** a user edits a non-platform application base URL, its custom inline translator base URL, an entity interceptor endpoint, or an upstream URL
- **THEN** no plugin-specific control is added to that field

#### Scenario: Supported fields offer plugin selection
- **WHEN** an admin edits a supported model, router, platform interceptor or platform-bucket application base URL, its passthrough interface or custom inline translator base URL, or a standalone Translator base URL
- **THEN** the field offers Url and Plugin choices

#### Scenario: Other URL fields remain unchanged
- **WHEN** an admin edits a non-platform application base URL, its custom inline translator base URL, an entity interceptor endpoint, or an upstream URL
- **THEN** no plugin-specific control is added to that field

#### Scenario: Router base URLs use the router target
- **WHEN** an admin selects a plugin for a platform router base URL
- **THEN** known providers without the `router` target are excluded from new choices

#### Scenario: Standalone translators use the translator target
- **WHEN** an admin selects a plugin for a standalone Translator base URL in create or detail
- **THEN** known providers without the `translator` target are excluded from new choices

#### Scenario: Platform interceptor base URLs use the interceptor target
- **WHEN** an admin selects a plugin for a platform interceptor base URL
- **THEN** known providers without the `interceptor` target are excluded from new choices

### Requirement: Plugin base-URL selection
On each supported base-URL field the system SHALL show an accessible group of Url and Plugin radio choices after the field label. Url SHALL be selected for an empty field and SHALL show the existing URL text input. Plugin SHALL show a selector populated with plugin instance names, where each option label and value is `dial-plugin://<name>`. The system SHALL store the selected value in the existing base-URL field, not in a new persisted mode field. A source switch SHALL clear the active base-URL value; existing requiredness rules SHALL then apply. The selected input or selector SHALL have an accessible localized name without a redundant visible Url or Plugin label duplicating the radio caption. The field label, required indication, validation errors and keyboard operation SHALL remain available.

#### Scenario: Select a plugin
- **WHEN** an admin selects Plugin and chooses the instance `example`
- **THEN** the selector displays `dial-plugin://example` and the existing base-URL field contains `dial-plugin://example`

#### Scenario: An empty field starts in Url mode
- **WHEN** an admin opens a supported base-URL field with no value
- **THEN** Url is selected and the URL text input is shown

#### Scenario: Switching away clears the prior source value
- **WHEN** an admin changes from Url to Plugin or from Plugin to Url
- **THEN** the former source value is not retained as the active field value and the field is validated according to its existing requiredness

#### Scenario: Source and active control remain accessible without duplicate labels
- **WHEN** a keyboard or screen-reader user navigates either source choice and its active input or selector
- **THEN** the radio group, both radios and the active control have accessible names, the selected state is exposed, and all controls are keyboard-operable
- **AND** the visible field label and radio captions appear without a second visible Url or Plugin label on the active control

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

### Requirement: Existing plugin references round trip without loss
A value beginning with the exact `dial-plugin://` prefix SHALL open in Plugin mode. The system SHALL interpret the instance name as the characters before the first subsequent slash and preserve the complete stored value, including any suffix, unless the user explicitly changes source or selects a different plugin. A syntactically valid reference absent from the option list SHALL remain visible and SHALL NOT fail existence validation. Platform interceptor and its inline translator fields SHALL offer suffix editing in Plugin mode; other supported fields SHALL NOT offer suffix editing. A blank plugin name SHALL be invalid.

#### Scenario: Preserve an existing suffix
- **WHEN** the stored value is `dial-plugin://example/v2` and the user saves an unrelated edit
- **THEN** the saved base URL remains exactly `dial-plugin://example/v2` and no suffix editor is shown except on platform interceptor and its inline translator fields

#### Scenario: Select a different plugin
- **WHEN** the stored value is `dial-plugin://example/v2` and the user selects `dial-plugin://other`
- **THEN** the base URL becomes `dial-plugin://other`

#### Scenario: Referenced plugin is missing
- **WHEN** the stored value names a plugin absent from the loaded options
- **THEN** the reference remains visible and unchanged and does not fail existence validation

#### Scenario: Empty plugin name is invalid
- **WHEN** a stored plugin URL has no nonblank instance name
- **THEN** the field shows a validation error and save is blocked until corrected or cleared where optional

#### Scenario: Discard restores source and value
- **WHEN** the user changes a URL or plugin reference and then discards the edit
- **THEN** the original value and its corresponding Url or Plugin choice are restored

#### Scenario: Edit an interceptor plugin suffix
- **WHEN** an admin selects `dial-plugin://example` on a platform interceptor base URL and enters `/v2` as its path suffix
- **THEN** the field shows the full reference and saves `dial-plugin://example/v2`

### Requirement: Plugin i18n
The system SHALL source every plugin label, title, empty state, confirmation, validation message, hint and notice
from i18n enums with matching entries in `locales/en.ts`, reusing existing generic keys where one already fits.

#### Scenario: Every plugin key resolves
- **WHEN** the locale spec runs
- **THEN** every new plugin i18n enum key has a non-empty entry in `locales/en.ts`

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
The system SHALL show PluginId and read-only Targets on creation and detail Properties. The selected provider's description SHALL be shown as a caption under the PluginId selector, only when it is nonblank, and SHALL NOT be a separate field. Targets SHALL show an unavailable placeholder if no targets are available. Detail Properties SHALL show the read-only schema after those fields only when supplied, including an empty object; creation Properties SHALL NOT show it. Metadata SHALL NOT be editable instance fields.

#### Scenario: Changing the selected provider
- **WHEN** a user changes PluginId from one loaded provider to another
- **THEN** the caption, Targets and the displayed schema update to the new provider and the existing settings remain unchanged

#### Scenario: Provider has no description or schema
- **WHEN** the selected provider omits a nonblank description or settings schema
- **THEN** the PluginId caption or Schema section is absent, while PluginId and Targets remain visible

#### Scenario: Provider has a description and schema
- **WHEN** the selected provider supplies a nonblank description and a schema
- **THEN** detail Properties shows PluginId with the description as its caption, then Targets and Schema in that order, while creation Properties omits Schema

#### Scenario: Description is not a separate field
- **WHEN** the selected provider supplies a nonblank description
- **THEN** no disabled Description field is rendered and the description text is exposed as the description of the PluginId selector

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

### Requirement: Platform interceptor plugin reference notices
On platform interceptor routing fields, a saved plugin reference absent from a successfully loaded complete option list SHALL show a localized warning that Core accepts the reference but a request may fail. If option discovery is incomplete or unavailable, the system SHALL show an availability warning instead of declaring the plugin missing. Neither warning SHALL discard the reference or block save.

#### Scenario: Plugin is not present
- **WHEN** a saved interceptor plugin name is absent from a complete option list
- **THEN** a missing-reference warning appears and the complete URL remains unchanged

#### Scenario: Plugin discovery is unavailable
- **WHEN** plugin option discovery fails or is partial
- **THEN** an availability warning appears and the saved URL remains visible and unchanged
