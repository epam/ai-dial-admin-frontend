## MODIFIED Requirements

### Requirement: A custom-dashboards flag gates every custom dashboard surface

The system SHALL expose an environment variable, `ANALYTICS_CUSTOM_DASHBOARDS_ENABLED`, read where the
other feature flags are initialized with the existing truthy helper, surfaced on the feature-flags model
alongside them, and declared in the environment template as a commented entry. Custom dashboards SHALL be
available only while the flag is truthy **and** `/dashboards` serves the analytics page; in every other
configuration the dashboard switcher, the `/dashboards/[id]` route and the query page's Add to dashboard
SHALL be absent, and `/dashboards/[id]` SHALL answer as not found.

#### Scenario: Flag on with the analytics page shows custom dashboards

- **GIVEN** the custom-dashboards flag resolves truthy and `/dashboards` serves the analytics page
- **WHEN** the user opens `/dashboards`
- **THEN** the dashboard switcher is shown with the dashboard controls at the top of the page content

#### Scenario: Flag off leaves the page as it is

- **GIVEN** the custom-dashboards flag is unset
- **WHEN** the user opens `/dashboards`
- **THEN** no dashboard switcher is shown and the usage dashboard renders as before

#### Scenario: Flag off makes a dashboard address not found

- **GIVEN** the custom-dashboards flag is unset
- **WHEN** the user opens `/dashboards/<id>`
- **THEN** the route answers as not found

#### Scenario: The flag alone does not serve custom dashboards

- **GIVEN** the custom-dashboards flag resolves truthy but `/dashboards` serves the telemetry dashboard
- **WHEN** the user opens `/dashboards/<id>`
- **THEN** the route answers as not found
