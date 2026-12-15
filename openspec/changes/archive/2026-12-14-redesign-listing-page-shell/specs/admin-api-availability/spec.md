# Spec Delta

## MODIFIED Requirements

### Requirement: Footer and its polling are suppressed without the admin API

The global Footer SHALL NOT render on any page. `Content` SHALL NOT start `checkAppStatus` polling or issue its initial call when `featureFlags.adminApiEnabled` is false; it SHALL retain status polling when that flag is true. Core-version retrieval SHALL continue in both modes as specified by `direct-core-version`, without contacting the Admin backend in Core-only mode. Version information SHALL appear in the System Properties header, with editing available only in the existing admin-backed mode.

#### Scenario: Admin API disabled hides Footer and stops polling

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **THEN** the global Footer is absent and `getAppProcessStatus` is not called
- **AND** Core-version retrieval uses the direct Core path specified by `direct-core-version`

#### Scenario: Admin API enabled renders Footer and polling as today

- **WHEN** `featureFlags.adminApiEnabled` is `true`
- **THEN** the global Footer is absent and status and Core-version polling continue
- **AND** the System Properties header offers the existing admin-backed version display and editing
