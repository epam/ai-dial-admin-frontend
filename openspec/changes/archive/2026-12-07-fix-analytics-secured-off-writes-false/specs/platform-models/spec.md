# Spec Delta

## MODIFIED Requirements

### Requirement: Properties exposes the Analytics secured switch
The model asset's Properties tab SHALL render an `Analytics secured` switch bound to the resource's `analyticsSecured`, with an info icon beside its label whose tooltip says the analytics log keeps the call, user, tokens and cost but not the request and response bodies, and that the rule also covers the calls below and the callers above the model. The switch SHALL be shown only when analytics is enabled.

#### Scenario: Switch is shown when analytics is enabled
- **WHEN** a user opens the Properties tab of a platform model while `isAnalyticsEnabled` is true
- **THEN** the `Analytics secured` switch is shown, off for a model without the field

#### Scenario: Switch is hidden when analytics is disabled
- **WHEN** a user opens the Properties tab of a platform model while `isAnalyticsEnabled` is false
- **THEN** no `Analytics secured` switch is rendered, and the stored value is kept untouched on save

#### Scenario: Info icon describes the flag
- **WHEN** a user hovers or keyboard-focuses the info icon beside the label
- **THEN** a tooltip describes what is kept and what is left out of the analytics log, and the icon's accessible name is that description

#### Scenario: Turning the switch on is saved
- **WHEN** a user turns the switch on and saves
- **THEN** the saved model has `analyticsSecured: true` and the switch stays on after the reload

#### Scenario: Turning the switch off removes the field
- **WHEN** a user turns the switch off on a model that has `analyticsSecured: true` and saves
- **THEN** the write carries `analyticsSecured: false`, which Core needs to clear a stored value, and the reloaded model has no `analyticsSecured` field

#### Scenario: An unset field does not make the view dirty
- **WHEN** a user opens the Properties tab of a model without the field and changes nothing
- **THEN** the switch is off and Save stays disabled

#### Scenario: Read-only admin sees it disabled
- **WHEN** a read-only admin opens the Properties tab
- **THEN** the switch is shown with its current value and is disabled
