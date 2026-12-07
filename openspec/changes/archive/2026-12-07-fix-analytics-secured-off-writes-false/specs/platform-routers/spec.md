# Spec Delta

## MODIFIED Requirements

### Requirement: Properties exposes the Analytics secured switch
The router's Properties tab SHALL render an `Analytics secured` switch bound to the resource's `analyticsSecured`, with an info icon beside its label whose tooltip says that the deployment the router picks, and every call made with the router's per-request key, are logged without request and response bodies while the call, user, tokens and cost are kept. The switch SHALL be shown in both `proxy` and `decision` modes, only when analytics is enabled.

#### Scenario: Switch is shown in both modes
- **WHEN** a user opens the Properties tab of a router in `proxy` mode, then switches the router to `decision` mode
- **THEN** the `Analytics secured` switch is shown in both modes

#### Scenario: Switch is shown when analytics is enabled
- **WHEN** a user opens the Properties tab while `isAnalyticsEnabled` is true
- **THEN** the switch is shown, off for a router without the field

#### Scenario: Switch is hidden when analytics is disabled
- **WHEN** a user opens the Properties tab while `isAnalyticsEnabled` is false
- **THEN** no `Analytics secured` switch is rendered, and the stored value is kept untouched on save

#### Scenario: Turning the switch on is saved
- **WHEN** a user turns the switch on and saves
- **THEN** the saved router has `analyticsSecured: true`

#### Scenario: Turning the switch off removes the field
- **WHEN** a user turns the switch off on a router that has `analyticsSecured: true` and saves
- **THEN** the write carries `analyticsSecured: false`, which Core needs to clear a stored value, and the reloaded router has no `analyticsSecured` field

#### Scenario: Read-only admin sees it disabled
- **WHEN** a read-only admin opens the Properties tab
- **THEN** the switch is shown with its current value and is disabled
