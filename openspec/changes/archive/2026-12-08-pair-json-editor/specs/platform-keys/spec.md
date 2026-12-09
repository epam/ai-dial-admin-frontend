# Spec Delta

## ADDED Requirements

### Requirement: JSON editor carries the key's budget and policy
While `POLICY_JSON_EDITOR_ENABLED` is on, the JSON editor SHALL show a key's budget policy in a second editor beside the key, as defined by `budget-policy-json`, and SHALL save an edited `budget` or policy through the same ordered key-and-policy write as a form save, never as a key-only write.

#### Scenario: Key and policy shown side by side
- **WHEN** the user enables the JSON editor on a key that has a budget
- **THEN** the left editor shows the key's fields with its `budget` binding and the right editor shows the policy

#### Scenario: Policy edited in JSON is written
- **WHEN** the user changes `cost` in the policy editor and clicks Save
- **THEN** the key's policy is written with the new limits, and the key is written only if a key field changed

#### Scenario: Form budget edit appears in JSON
- **WHEN** the user changes the budget on the Budget tab and enables the JSON editor
- **THEN** the policy editor and `budget.costObject` show the edit

#### Scenario: Budget edited in JSON no longer skips the policy
- **WHEN** the user changes `budget.costObject` in the JSON editor and clicks Save
- **THEN** the policy is moved with the key, not left behind by a key-only write
