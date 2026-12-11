# Spec Delta

## MODIFIED Requirements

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
