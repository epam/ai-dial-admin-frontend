## RENAMED Requirements

- FROM: `### Requirement: The policy is report-only unless enforcement is switched on`
- TO: `### Requirement: The policy is enforced unless report-only mode is switched on`

## MODIFIED Requirements

### Requirement: The policy is enforced unless report-only mode is switched on
The policy SHALL be sent as `Content-Security-Policy-Report-Only` only when `CSP_MODE` is `report-only`, compared
without regard to case or surrounding whitespace. With any other value, or with `CSP_MODE` unset, it SHALL be sent
as `Content-Security-Policy`. The directives SHALL be the same in both modes.

#### Scenario: Mode is not set
- **WHEN** `CSP_MODE` is unset
- **THEN** a page response carries `Content-Security-Policy`

#### Scenario: Report-only mode is switched on
- **WHEN** `CSP_MODE` is `report-only` or ` Report-Only `
- **THEN** a page response carries `Content-Security-Policy-Report-Only`

#### Scenario: Enforcement is switched on
- **WHEN** `CSP_MODE` is `enforce`
- **THEN** a page response carries `Content-Security-Policy`

#### Scenario: An unknown mode
- **WHEN** `CSP_MODE` is `off`, `true` or any other value
- **THEN** a page response carries `Content-Security-Policy`

### Requirement: The mode is read when the server runs
The policy's mode SHALL be taken from the environment of the running server. A value set on the deployment SHALL
take effect after a restart, without rebuilding the image.

#### Scenario: Report-only mode is set on the deployment
- **WHEN** an image built without `CSP_MODE` is started with `CSP_MODE` set to `report-only`
- **THEN** a page response carries `Content-Security-Policy-Report-Only`

#### Scenario: Enforcement is set on the deployment
- **WHEN** an image built without `CSP_MODE` is started with `CSP_MODE` set to `enforce`
- **THEN** a page response carries `Content-Security-Policy`
