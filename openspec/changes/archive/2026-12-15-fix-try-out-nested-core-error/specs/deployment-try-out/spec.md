# Spec Delta

## MODIFIED Requirements

### Requirement: Access problems are reported clearly
A failed request SHALL show Core's own reason when its body contains a non-blank string `error.display_message`, or a top-level `display_message` if the nested value is unusable. The nested value SHALL take precedence when both are usable. Otherwise 403 and 404 SHALL say the admin has no access to this deployment (or that it does not exist), other 4xx show Core's error message, and 5xx and network errors a generic failure. Core's response body SHALL remain visible. Proxy-generated failures SHALL retain their fixed messages.

#### Scenario: Forbidden
- **WHEN** Core answers 403 without a `display_message`
- **THEN** the panel shows a no-access message

#### Scenario: Forbidden with a reason
- **WHEN** Core answers 403 with `error.code` `no_budget` and `error.display_message` "You have no budget for this model"
- **THEN** the panel shows that text, with the status, and not a no-access message, while retaining Core's response body

#### Scenario: Top-level reason remains supported
- **WHEN** Core answers with a usable top-level `display_message` and no usable nested `error.display_message`
- **THEN** the panel shows the top-level text with the status

#### Scenario: Nested reason takes precedence
- **WHEN** Core answers with usable but different nested and top-level `display_message` values
- **THEN** the panel shows the nested text with the status

#### Scenario: Reason is not text
- **WHEN** Core answers 403 and both nested and top-level `display_message` values are missing, blank or not strings
- **THEN** the panel shows the no-access message

#### Scenario: Proxy error with a reason
- **WHEN** the Try out proxy produces an error whose body contains a nested or top-level `display_message`
- **THEN** the panel shows the fixed proxy error message rather than that text

#### Scenario: Not found
- **WHEN** Core answers 404 without a `display_message`
- **THEN** the panel shows a message saying the deployment is not accessible or does not exist

#### Scenario: Server error
- **WHEN** Core answers 500 without a `display_message`
- **THEN** the panel shows a generic failure message, not a no-access message

#### Scenario: Network error
- **WHEN** the request cannot reach Core
- **THEN** the panel shows a generic failure message
