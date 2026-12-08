# Spec Delta

## ADDED Requirements

### Requirement: Application Properties exposes the Analytics secured switch
The Properties tab of a Platform or Public application SHALL render an `Analytics secured` switch bound to the resource's `analytics_secured`, with an info icon beside its label whose tooltip says the analytics log keeps the call, user, tokens and cost but not the request and response bodies, and that the rule also covers the calls the application makes and the callers above it. The switch SHALL be shown only when analytics is enabled.

#### Scenario: Switch is shown when analytics is enabled
- **WHEN** a user opens the Properties tab of a platform application while `isAnalyticsEnabled` is true
- **THEN** the `Analytics secured` switch is shown, off for an application without the field

#### Scenario: Switch is hidden when analytics is disabled
- **WHEN** a user opens the Properties tab of a platform application while `isAnalyticsEnabled` is false
- **THEN** no `Analytics secured` switch is rendered, and the stored value is kept untouched on save

#### Scenario: Switch is shown on a Public application
- **WHEN** a user opens the Properties tab of an application in the Public bucket
- **THEN** the switch is shown with the stored value

#### Scenario: Turning the switch on is saved
- **WHEN** a user turns the switch on and saves
- **THEN** the saved application has `analytics_secured: true`

#### Scenario: Turning the switch off removes the field
- **WHEN** a user turns the switch off on an application that has `analytics_secured: true` and saves
- **THEN** the saved application carries no `analytics_secured` field rather than `false`

#### Scenario: Read-only admin sees it disabled
- **WHEN** a read-only admin opens the Properties tab
- **THEN** the switch is shown with its current value and is disabled

### Requirement: The publication review form does not offer Analytics secured
The application Properties shown while reviewing a publication request SHALL NOT render the `Analytics secured` switch.

#### Scenario: Publication form omits the switch
- **WHEN** an admin opens an application publication for review
- **THEN** no `Analytics secured` switch is rendered among its properties

### Requirement: Create flows and the old Applications view are unchanged
The create-application flows SHALL NOT render the `Analytics secured` switch, and the Applications entity view outside the Assets surface SHALL NOT gain it.

#### Scenario: Create flow omits the switch
- **WHEN** a user creates a platform or public application
- **THEN** the form has no `Analytics secured` switch and the created resource carries no `analytics_secured` field
