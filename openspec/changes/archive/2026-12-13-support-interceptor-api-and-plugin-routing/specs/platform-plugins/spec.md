## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Platform interceptor plugin reference notices
On platform interceptor routing fields, a saved plugin reference absent from a successfully loaded complete option list SHALL show a localized warning that Core accepts the reference but a request may fail. If option discovery is incomplete or unavailable, the system SHALL show an availability warning instead of declaring the plugin missing. Neither warning SHALL discard the reference or block save.

#### Scenario: Plugin is not present
- **WHEN** a saved interceptor plugin name is absent from a complete option list
- **THEN** a missing-reference warning appears and the complete URL remains unchanged

#### Scenario: Plugin discovery is unavailable
- **WHEN** plugin option discovery fails or is partial
- **THEN** an availability warning appears and the saved URL remains visible and unchanged
