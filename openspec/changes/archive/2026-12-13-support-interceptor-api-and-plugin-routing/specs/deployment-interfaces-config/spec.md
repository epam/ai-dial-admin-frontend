## MODIFIED Requirements

### Requirement: Interfaces section rendering
Each of the five supported views SHALL render an "Interfaces" section, consisting of a title and a bordered container, as a sibling of the existing endpoint/source configuration — not nested inside it. The five views are: Entities → Models, Entities → Applications, Assets → Platform Interceptors, Assets → Applications, Assets → Models.

#### Scenario: Section renders on all five supported views
- **WHEN** an admin opens the properties of a Model, an entity Application, a platform Interceptor, an Assets → Application, or an Assets → Model
- **THEN** an "Interfaces" section with title and bordered container is visible alongside the endpoint/source fields

#### Scenario: Section does not render on unsupported views
- **WHEN** an admin opens Assets → Toolsets or Assets → Prompts
- **THEN** no "Interfaces" section is rendered

#### Scenario: Entity interceptor retains its endpoint view
- **WHEN** an admin opens an entity-backed Interceptor's Properties
- **THEN** its existing endpoint/source controls remain and no Interfaces section is added

### Requirement: Adding an interface with a single allowed type
For views where exactly one interface type is allowed (Entities → Applications and Assets → Applications — both restricted to `openaiChatCompletions`), clicking "+ Add" SHALL create that type's input directly, without ever showing a type-selection dropdown.

#### Scenario: Add creates the single allowed input with no dropdown
- **WHEN** an admin on an entity Application or Assets → Application clicks "+ Add" with no interfaces yet configured
- **THEN** a labeled `openaiChatCompletions` input appears immediately, with no dropdown ever shown

#### Scenario: Add button hides once the single allowed type is configured
- **WHEN** the single allowed interface type has already been added
- **THEN** the "+ Add" button is no longer rendered

### Requirement: Interface base_url required only without an entity-level fallback
A passthrough interface row's `base_url` input SHALL be required only while the entity-level `base_url` is empty, on views that render an entity-level `base_url` field — Assets → Models (platform models), Assets → Applications, Assets → Platform Applications, and Assets → Platform Interceptors. The label's required marker SHALL follow the same condition. Views with no entity-level `base_url` (Entities → Models, Entities → Applications) SHALL keep the interface `base_url` unconditionally required.

This mirrors DIAL Core: `passthroughBaseUrl` falls back to the deployment-level base URL, and Core's config validation flags a passthrough interface only when both the interface `base_url` and the deployment base URL are absent.

#### Scenario: Interface base_url optional when entity base_url is set
- **WHEN** an admin opens a platform model whose entity-level `base_url` is populated, adds a passthrough interface with an empty `base_url`, and saves
- **THEN** no required error is shown on the interface row, its label carries no required marker, and the save succeeds

#### Scenario: Interface base_url required when entity base_url is empty
- **WHEN** the entity-level `base_url` is empty and an interface row's `base_url` is empty
- **THEN** the interface `base_url` input shows the required error, its label carries the required marker, and saving is blocked until either the interface `base_url` or the entity-level `base_url` is filled

#### Scenario: Clearing the entity base_url re-flags an existing empty interface row
- **WHEN** an interface row with an empty `base_url` is valid (entity-level `base_url` populated) and the admin clears the entity-level `base_url`
- **THEN** the interface row immediately shows the required error and saving is blocked

#### Scenario: Refilling the entity base_url clears the interface row's required error
- **WHEN** an interface row shows the required error because the entity-level `base_url` was empty, and the admin fills the entity-level `base_url`
- **THEN** the interface row's required error clears and the row is valid with its `base_url` still empty

#### Scenario: Entity-backed views keep the unconditional requirement
- **WHEN** an admin leaves an interface `base_url` empty on Entities → Models or Entities → Applications
- **THEN** the required error is shown regardless of any other field on the form, and saving is blocked

#### Scenario: Platform interceptor inherits its shared URL
- **WHEN** an interceptor has a shared base URL and an added passthrough interface has no own URL
- **THEN** the row is valid and the saved interface entry remains present without `base_url`

### Requirement: Passthrough mode shows the base_url input
When an interface row's `mode` is `passthrough`, the row SHALL show its base-URL control and hide any translator-selection control. On platform models, routers, platform interceptors and platform-bucket applications, the control SHALL offer Url and Plugin choices filtered by the owning entity's respective `model`, `router`, `interceptor` or `application` provider target; on other entity surfaces, including non-platform applications, it SHALL remain the existing `base_url` text input. Unknown compatibility remains selectable with a warning as specified in `platform-plugins`. The interface's explicit base URL SHALL take precedence over its entity's base URL, and an absent interface value SHALL retain the existing fallback and requiredness behavior.

#### Scenario: Switching back to passthrough restores the base_url input
- **WHEN** an admin switches a `translator`-mode row back to `passthrough`
- **THEN** the row shows its base-URL control and no translator selector

#### Scenario: A platform model or router interface uses a plugin
- **WHEN** an admin selects `dial-plugin://example` on a platform model or router passthrough interface and saves
- **THEN** the interface's existing `base_url` field carries that reference and the interface mode remains `passthrough`

#### Scenario: An empty interface inherits the entity plugin
- **WHEN** a platform model or router has `dial-plugin://example` as its base URL and its passthrough interface has no base URL
- **THEN** the interface remains valid and saves without its own base-URL field

#### Scenario: Other interface passthrough surfaces remain unchanged
- **WHEN** an admin edits a passthrough interface on a non-platform application
- **THEN** the existing URL input is shown without a plugin selector

#### Scenario: An application interface uses a plugin
- **WHEN** an admin selects a listed plugin on a platform-bucket application passthrough interface and saves
- **THEN** the existing interface base-URL field carries that reference and its mode remains `passthrough`

#### Scenario: A platform interceptor interface uses a plugin
- **WHEN** an admin selects a plugin for a platform interceptor passthrough interface and saves
- **THEN** the interface's `base_url` carries the plugin reference

### Requirement: Custom translator reveals inline base_url and out controls
Selecting `Custom` in the translator selector SHALL reveal an additional line with a `base_url` control and an `out` select listing the available interface types excluding `Custom` and excluding the interface type the row itself is configured for — a translator cannot translate an interface into itself. On platform models, routers, platform interceptors and platform-bucket applications, the base-URL control SHALL offer Url and Plugin choices filtered by the `translator` provider target, independently of the owning entity's target. Unknown compatibility remains selectable with a warning as specified in `platform-plugins`. On other surfaces, including non-platform applications, it SHALL retain the existing URL-only control. The translator's existing inline object and `out` value SHALL be retained; the system SHALL NOT introduce a new persisted mode. The existing field validation, read-only behavior, save/discard flow, and success/error notification behavior for the owning entity SHALL apply.

#### Scenario: Custom reveals base_url and out
- **WHEN** an admin selects `Custom` in the translator selector
- **THEN** a base-URL control and an `out` select appear on the next line, with no `in` control shown

#### Scenario: Custom translator is stored inline
- **WHEN** an admin fills in `base_url` and `out` for a `Custom` translator and saves
- **THEN** the interface's `translator` value is saved as an inline object containing `baseUrl` and `out`, not a name reference

#### Scenario: Plugin options reach model and router custom translators
- **WHEN** an admin opens a custom translator on a platform model or router and providers have different targets
- **THEN** its Plugin selector offers known `translator` providers and unknown-compatibility instances, but excludes known providers that support only the parent entity target

#### Scenario: Other custom translators remain URL-only
- **WHEN** an admin opens a custom translator on a non-platform application
- **THEN** the existing URL input is shown without a plugin selector

#### Scenario: Selecting a plugin retains the inline translator
- **WHEN** an admin selects `dial-plugin://example` for a model or router custom translator and saves
- **THEN** the inline translator retains its chosen `out` and its base URL is saved as that reference through the owning entity's existing mapping

#### Scenario: out excludes Custom and the row's own interface type
- **WHEN** an admin opens the `out` select on an interface row of type `X`
- **THEN** the options list the remaining three interface types and include neither a `Custom` entry nor `X` itself

#### Scenario: Application custom translators use the translator target
- **WHEN** an admin opens a custom translator on a platform-bucket application and selects Plugin
- **THEN** known plugin providers without the `translator` target are excluded from new choices, even if they support `application`

#### Scenario: Interceptor custom translators use the translator target
- **WHEN** an admin opens a custom translator on a platform interceptor Chat or Responses row
- **THEN** plugin options use the `translator` target, not the `interceptor` target

### Requirement: Plugin-served passthrough interfaces reject override paths
On a platform model, router, platform interceptor or platform-bucket application, the system SHALL validate each passthrough interface's effective base URL: use its own URL when present, otherwise the entity's URL. If the effective URL is a `dial-plugin://` URL and the interface has nonempty `overridePaths`, the system SHALL show an actionable localized error and prevent save until the conflict is resolved. It SHALL preserve the paths rather than clearing them automatically and SHALL recompute validity when the entity URL, interface URL, interface mode, or paths change.

#### Scenario: An interface plugin conflicts with override paths
- **WHEN** an admin selects a plugin for a passthrough interface with existing override paths
- **THEN** the paths remain present, an error is shown and save is blocked

#### Scenario: An inherited plugin conflicts with override paths
- **WHEN** a passthrough interface with override paths has no own base URL and the admin changes its model, router or application base URL to a plugin
- **THEN** the interface shows an error and save is blocked without removing its paths

#### Scenario: An HTTP override avoids the inherited conflict
- **WHEN** the entity base URL names a plugin but a passthrough interface has its own HTTP base URL and valid override paths
- **THEN** the plugin-specific override-path error is not shown for that interface

#### Scenario: Resolving the conflict clears the error
- **WHEN** the admin removes all conflicting override paths or changes the effective URL to HTTP
- **THEN** the plugin-specific error clears and that validation no longer blocks save

#### Scenario: Platform interceptor inherits a conflicting plugin
- **WHEN** an interceptor interface has override paths and inherits a plugin URL from its interceptor
- **THEN** the paths remain present, an error is shown and save is blocked

## ADDED Requirements

### Requirement: Platform interceptor interface types
Platform interceptors SHALL allow `openaiChatCompletions`, `openaiResponses`, and `anthropicMessages` interface entries, and SHALL NOT offer `openaiEmbeddings` as an interceptor interface. Each entry SHALL be saved under Core's `interfaces` map with `base_url`, per-interface defaults, headers and applicable override paths.

#### Scenario: Add interceptor interfaces
- **WHEN** an admin adds interfaces to a platform interceptor
- **THEN** the selector offers the three unused supported types and no separate embeddings type

#### Scenario: Anthropic token-count override
- **WHEN** an admin adds `postAnthropicMessagesCountTokens` to an Anthropic interceptor interface and saves
- **THEN** the path is retained under that entry's `overridePaths`

### Requirement: Platform interceptor translator modes
Chat and Responses interceptor interfaces SHALL offer passthrough and named or inline translator modes. Anthropic interceptor interfaces SHALL offer only passthrough for new configuration because Core skips translated Anthropic interceptor entries. Existing translated Anthropic entries SHALL remain visible, warn that Core skips them, and remain unchanged until explicitly edited or removed.

#### Scenario: Existing translated Anthropic entry
- **WHEN** an interceptor has a translator-mode Anthropic entry and the admin edits an unrelated field
- **THEN** the warning is shown and the entry survives the save unchanged

#### Scenario: New Anthropic entry
- **WHEN** an admin adds an Anthropic interface to a platform interceptor
- **THEN** translator mode is not offered

#### Scenario: Named translator remains unresolved
- **WHEN** a saved Chat or Responses translator reference is absent from available options
- **THEN** the name remains visible and preserved, with an appropriate warning rather than an automatic replacement
