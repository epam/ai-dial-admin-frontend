# Spec Delta

## MODIFIED Requirements

### Requirement: Priority is assigned automatically and never shown
The system SHALL give a new policy a `priority` greater than the highest priority of the budget policies already in the cost object, SHALL keep a policy's priority unchanged on update, and SHALL NOT show or accept a priority from the user in the form. When Core answers 409 for a priority tie on create, the system SHALL retry once with a higher value before reporting an error.

#### Scenario: First budget in a cost object
- **WHEN** a user creates the first assignment of a cost object
- **THEN** the policy is written with a defined default priority

#### Scenario: Later budget ranks after existing ones
- **WHEN** the cost object already holds budgets with priorities up to `N`
- **THEN** the new policy's priority is greater than `N`

#### Scenario: Priority tie is retried once
- **WHEN** Core answers 409 for a priority tie on the first policy write
- **THEN** the write is repeated once with a higher priority and, if it fails again, one error notification shows Core's message

#### Scenario: Only the JSON policy editor shows a priority
- **WHEN** a user opens the detail view
- **THEN** no form control shows a priority, and the policy editor of the JSON editor shows and accepts one (see `budget-policy-json`)

#### Scenario: Form save keeps the stored priority
- **WHEN** a user edits a limit in the form and saves
- **THEN** the policy is written with the priority it had

### Requirement: Detail view shows the assignment as sections
The detail view SHALL show, in order: **Cost object** (editable), **Quantity** and **Kind** (read-only), **Limit** and **Subject** (the create-modal controls), **Deployments**, **Sharing** and **Properties** (**Source**, **Ticket**, **Description**, **Expires at**), with the shared header's save, discard and delete, and without tabs. The JSON editor toggle is offered only while `POLICY_JSON_EDITOR_ENABLED` is on.

#### Scenario: Section order
- **WHEN** a user opens an assignment
- **THEN** the sections appear in the order above

#### Scenario: JSON editor toggle
- **WHEN** a user enables the JSON editor
- **THEN** the sections are replaced by two Monaco JSON editors side by side, the assignment and its policy, and disabling it returns the sections with every edit kept

#### Scenario: No toggle while the flag is off
- **WHEN** `POLICY_JSON_EDITOR_ENABLED` is unset or false
- **THEN** the header has no JSON editor toggle

#### Scenario: No format selector
- **WHEN** the JSON editor is on
- **THEN** the header shows no Core/Admin format dropdown

#### Scenario: Changing the cost object moves the pair
- **WHEN** a user changes the cost object from `team-a` to `team-b` and saves
- **THEN** the pair is created under `team-b` and the old pair is deleted, and the page opens the new address

#### Scenario: Failed move keeps the old pair
- **WHEN** creating the pair under the new cost object fails
- **THEN** the old pair is left unchanged and one error notification shows Core's message

#### Scenario: expiresAt without an offset is rejected
- **WHEN** a user enters `2027-01-01T00:00:00`
- **THEN** an inline error is shown and Save is unavailable

#### Scenario: Empty optional fields are omitted
- **WHEN** a user saves with Ticket and Expires at empty
- **THEN** the assignment payload contains neither field
