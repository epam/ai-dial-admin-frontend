## MODIFIED Requirements

### Requirement: Import/Export config menu actions stay while any source is available

The menu SHALL offer Import and Export in its expanded and collapsed actions when any of `adminApiEnabled`, `deploymentsEnabled`, or `analyticsEnabled` is true. Home Admin tools SHALL apply the same source gate and offer those actions only to full administrators outside unit mode. The source gate MUST NOT affect System properties. Each enabled source remains available for configuration transfer.

#### Scenario: No source available hides Import/Export actions

- **WHEN** `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled` and `featureFlags.analyticsEnabled` are all `false`
- **THEN** neither the "Import config" nor "Export config" action is rendered in the menu
- **AND** "System properties" is still rendered

#### Scenario: Any source available shows Import/Export actions

- **WHEN** at least one of `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled`, `featureFlags.analyticsEnabled` is `true`
- **THEN** both "Import config" and "Export config" actions are rendered in the menu

#### Scenario: Without the admin API the Configuration scope is omitted

- **WHEN** `featureFlags.adminApiEnabled` is `false` and Deployments or Analytics is enabled
- **THEN** the Import and Export pages offer only the enabled Deployments / Analytics scopes
- **AND** the first offered scope is selected initially

#### Scenario: No source available hides Import/Export quick actions on the Home page

- **WHEN** `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled` and `featureFlags.analyticsEnabled` are all `false`
- **AND** the user is a full administrator outside unit mode
- **THEN** neither the "Import config" nor "Export config" button is rendered on the Home page
- **AND** "System properties" is still rendered

#### Scenario: Any source available shows Import/Export quick actions on the Home page

- **WHEN** at least one of `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled`, `featureFlags.analyticsEnabled` is `true`
- **AND** the user is a full administrator outside unit mode
- **THEN** both "Import config" and "Export config" buttons are rendered in Home Admin tools

#### Scenario: Restricted administrator tools on the Home page

- **WHEN** the user is not a full administrator or is in unit mode
- **THEN** neither "Import config" nor "Export config" is rendered on the Home page
