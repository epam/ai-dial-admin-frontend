## MODIFIED Requirements

### Requirement: Access problems are reported clearly
A failed request SHALL show Core's own reason (a non-empty `display_message` in its body) when it gave one. Otherwise 403 and 404 SHALL say the admin has no access to this deployment (or that it does not exist), other 4xx show Core's error message, and 5xx and network errors a generic failure. Core's response body SHALL remain visible.

#### Scenario: Forbidden
- **WHEN** Core answers 403 without a `display_message`
- **THEN** the panel shows a no-access message

#### Scenario: Forbidden with a reason
- **WHEN** Core answers 403 with a body whose `display_message` is "You have no budget for this model"
- **THEN** the panel shows that text, with the status, and not a no-access message

#### Scenario: Reason is not text
- **WHEN** Core answers 403 and `display_message` is missing, empty or not a string
- **THEN** the panel shows the no-access message

#### Scenario: Not found
- **WHEN** Core answers 404 without a `display_message`
- **THEN** the panel shows a message saying the deployment is not accessible or does not exist

#### Scenario: Server error
- **WHEN** Core answers 500 without a `display_message`
- **THEN** the panel shows a generic failure message, not a no-access message

#### Scenario: Network error
- **WHEN** the request cannot reach Core
- **THEN** the panel shows a generic failure message
