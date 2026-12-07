# Spec Delta

## MODIFIED Requirements

### Requirement: Properties exposes the Analytics secured switch
The interceptor asset's Properties tab SHALL render an `Analytics secured` switch bound to the resource's `analyticsSecured`, with an info icon beside its label whose tooltip says that every deployment the interceptor is in front of is treated as secured: the analytics log keeps the call, user, tokens and cost but not the request and response bodies. The switch SHALL be shown only when analytics is enabled.

#### Scenario: Switch is shown when analytics is enabled
- **WHEN** a user opens the Properties tab of a platform interceptor while `isAnalyticsEnabled` is true
- **THEN** the `Analytics secured` switch is shown, off for an interceptor without the field

#### Scenario: Switch is hidden when analytics is disabled
- **WHEN** a user opens the Properties tab of a platform interceptor while `isAnalyticsEnabled` is false
- **THEN** no `Analytics secured` switch is rendered, and the stored value is kept untouched on save

#### Scenario: Info icon describes the flag
- **WHEN** a user hovers or keyboard-focuses the info icon beside the label
- **THEN** a tooltip says the deployments this interceptor fronts are logged without bodies

#### Scenario: Turning the switch on is saved
- **WHEN** a user turns the switch on and saves
- **THEN** the saved interceptor has `analyticsSecured: true`

#### Scenario: Turning the switch off removes the field
- **WHEN** a user turns the switch off on an interceptor that has `analyticsSecured: true` and saves
- **THEN** the write carries `analyticsSecured: false`, which Core needs to clear a stored value, and the reloaded interceptor has no `analyticsSecured` field

#### Scenario: Read-only admin sees it disabled
- **WHEN** a read-only admin opens the Properties tab
- **THEN** the switch is shown with its current value and is disabled
