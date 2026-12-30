## ADDED Requirements

### Requirement: Model assets expose web search affinity
The Assets > Models Properties tab SHALL expose a labeled web search affinity switch, backed by the model's optional `webSearchAffinity` boolean. An absent or false value SHALL display as off; a true value SHALL display as on. The switch SHALL respect read-only access and SHALL NOT appear on Entities > Models or Routes.

#### Scenario: Existing model without the field
- **WHEN** an administrator opens a model asset whose `webSearchAffinity` is absent
- **THEN** the switch is off, and viewing the model does not add the field to its saved configuration

#### Scenario: Existing enabled model
- **WHEN** an administrator opens a model asset whose `webSearchAffinity` is true
- **THEN** the switch is on

#### Scenario: Read-only administrator
- **WHEN** a read-only administrator views a model asset
- **THEN** the switch shows the current value and cannot be changed

#### Scenario: Other model and route surfaces
- **WHEN** an administrator opens Entities > Models or an asset or entity Route
- **THEN** no web search affinity switch is added there

### Requirement: Affinity requires upstream IDs
When `webSearchAffinity` is enabled, every configured upstream on the model asset SHALL have a nonempty ID before the model can be saved. The editor SHALL identify missing IDs and prevent saving until they are supplied or affinity is disabled. Existing upstream ID rules on other surfaces SHALL remain unchanged.

#### Scenario: Enable affinity with a missing upstream ID
- **WHEN** an administrator enables affinity on a model asset with a configured upstream lacking an ID
- **THEN** that ID is marked required and the model cannot be saved

#### Scenario: Correct the missing upstream IDs
- **WHEN** affinity is enabled and the administrator provides an ID for each configured upstream
- **THEN** the affinity-specific ID validation permits saving

#### Scenario: Disable affinity after validation fails
- **WHEN** the administrator turns affinity off after an affinity-specific missing-ID error
- **THEN** that error no longer prevents saving, without relaxing other upstream validation rules

#### Scenario: Leave Properties with a missing upstream ID
- **WHEN** an administrator leaves Properties or opens the JSON editor while affinity is enabled and a configured upstream lacks an ID
- **THEN** the model cannot be saved until the configuration is corrected or discarded

#### Scenario: No configured upstreams
- **WHEN** affinity is enabled on a model asset with no configured upstreams
- **THEN** an unconfigured placeholder row does not cause an affinity-specific missing-ID error

### Requirement: Explain web search affinity consequences
The model asset editor SHALL explain that web search affinity is intended for Anthropic upstreams that cannot read one another's encrypted search results, that upstream IDs are visible to clients and must not contain sensitive data, and that Core can remove unreadable search content when routing changes.

#### Scenario: Administrator discovers the setting
- **WHEN** an administrator views the web search affinity control or its help
- **THEN** the control explains its purpose, upstream-ID privacy, and the possible loss of search content
