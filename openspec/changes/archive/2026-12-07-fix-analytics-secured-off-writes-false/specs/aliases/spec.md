# Spec Delta

## MODIFIED Requirements

### Requirement: Alias Properties exposes the Analytics secured switch
The Properties tab of a Platform or Public alias SHALL render an `Analytics secured` switch bound to the alias's `analyticsSecured`, shown only when analytics is enabled. The alias model SHALL carry the field so that a save sends it.

#### Scenario: Info icon scopes the flag to the alias
- **WHEN** a user hovers or keyboard-focuses the info icon beside the label
- **THEN** a tooltip says calls made through the alias are logged without request and response bodies, and that a direct call to its target keeps its bodies

#### Scenario: Switch is shown when analytics is enabled
- **WHEN** a user opens the Properties tab of a platform alias while `isAnalyticsEnabled` is true
- **THEN** the `Analytics secured` switch is shown, off for an alias without the field

#### Scenario: Switch is hidden when analytics is disabled
- **WHEN** a user opens the Properties tab of a platform alias while `isAnalyticsEnabled` is false
- **THEN** no `Analytics secured` switch is rendered, and the stored value is kept untouched on save

#### Scenario: Switch is shown on a Public alias
- **WHEN** a user opens the Properties tab of a Public alias
- **THEN** the switch is shown with the stored value

#### Scenario: Turning the switch on is saved
- **WHEN** a user turns the switch on and saves
- **THEN** the alias write contains `analyticsSecured: true` and Core accepts it

#### Scenario: Turning the switch off removes the field
- **WHEN** a user turns the switch off on an alias that has `analyticsSecured: true` and saves
- **THEN** the write carries `analyticsSecured: false`, which Core needs to clear a stored value, and the reloaded alias has no `analyticsSecured` field

#### Scenario: Read-only admin sees it disabled
- **WHEN** a read-only admin opens the Properties tab
- **THEN** the switch is shown with its current value and is disabled

#### Scenario: Config.json aliases stay read-only
- **WHEN** a user opens a config.json alias
- **THEN** the switch, when shown, cannot be changed
