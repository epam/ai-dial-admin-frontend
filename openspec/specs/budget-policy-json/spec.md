# budget-policy-json Specification

## Purpose

Defines the JSON editing of a key or Policy Assignment together with the budget policy stored beside it: one editor per Core record, shown side by side, so that both records behind one artifact can be changed as JSON in one save.

## Requirements

### Requirement: The two-editor JSON view is behind an environment flag
The system SHALL show the Policy Assignment JSON editor and the key's policy editor only when the environment variable `POLICY_JSON_EDITOR_ENABLED` is truthy, and SHALL behave as before otherwise. The flag defaults to off and is read when the page is served.

#### Scenario: Flag off, assignment
- **WHEN** the flag is unset or false and a user opens a Policy Assignment
- **THEN** the header has no JSON editor toggle

#### Scenario: Flag off, key
- **WHEN** the flag is unset or false and a user enables a key's JSON editor
- **THEN** one editor shows the key alone, and a `budget` typed into it is saved as a key-only write, as before

#### Scenario: Flag on
- **WHEN** the flag is true
- **THEN** both views show the editors defined by the requirements below

### Requirement: The JSON editor shows one editor per record, side by side
When the JSON editor is on, the key and the Policy Assignment detail views SHALL split the area in half and show the artifact's own record in one editor and its budget policy in the other, each in Core's wire format.

#### Scenario: Assignment records
- **WHEN** a user opens the JSON editor of assignment `grant-1`
- **THEN** the left editor shows the assignment record (`policy`, `costObject`, `subject`, `source`, `ticket`, `description`, `expiresAt`) and the right editor shows the policy record (`kind`, `quantity`, `priority`, `object`, `per`, `cost`)

#### Scenario: Key records
- **WHEN** a user opens the JSON editor of a key that has a budget
- **THEN** the left editor shows the key with its `budget` binding (`policy`, `costObject`) and the right editor shows the policy record

#### Scenario: Key without a budget
- **WHEN** a user opens the JSON editor of a key that has no budget
- **THEN** only the key editor is shown, using the full width

#### Scenario: One save writes both records
- **WHEN** a user edits each editor and saves
- **THEN** the policy and the key or assignment are written in the order and with the ETags that a form save uses

#### Scenario: Only the changed record is written
- **WHEN** a user edits only the assignment editor and saves
- **THEN** only the assignment is written

#### Scenario: Panes are labelled
- **WHEN** both editors are shown
- **THEN** each has a visible heading naming its record

### Requirement: The JSON editors and the form edit the same state
The system SHALL keep one state for the form and both JSON editors, so that switching between them in either direction loses no edit, including a stored `object` or `per` that the form cannot express.

#### Scenario: Form edit appears in JSON
- **WHEN** a user changes a limit in the form and opens the JSON editor
- **THEN** the `cost` entry of the policy editor shows the new limit

#### Scenario: JSON edit appears in the form
- **WHEN** a user changes `description` in the assignment editor and returns to the form
- **THEN** the Description field shows the new text and the view is marked as changed

#### Scenario: Unexpressible value survives a round trip
- **WHEN** the stored `object` is a value the Deployments control cannot express and the user toggles to JSON and back
- **THEN** the value is unchanged and is written back as stored

#### Scenario: Discard resets both editors
- **WHEN** a user edits either editor and selects Discard
- **THEN** both editors show the stored records again

#### Scenario: An edit in one editor leaves the other's text alone
- **WHEN** a user changes `budget.costObject` in the key editor
- **THEN** the text of the policy editor is not rewritten

### Requirement: Derived fields are read-only in JSON
The system SHALL show `assignment policy`, `budget.policy`, `kind` and `quantity` in the editors but SHALL ignore an edit to them.

#### Scenario: Edited policy path is ignored
- **WHEN** a user changes the `policy` path of the assignment record and saves
- **THEN** the assignment is written with the policy path derived from its cost object and name

#### Scenario: Edited kind is ignored
- **WHEN** a user changes `kind` in the policy editor and saves
- **THEN** the policy is written with the kind it had

### Requirement: Priority is editable in JSON
The system SHALL accept an edited `priority` in the policy editor and write it with the policy, SHALL NOT show a priority in the form, and SHALL NOT retry an update that Core rejects as a priority tie.

#### Scenario: Priority edit is written
- **WHEN** a user changes `priority` from `10` to `20` and saves
- **THEN** the policy is written with priority `20`

#### Scenario: Priority-only edit counts as a change
- **WHEN** a user changes only `priority`
- **THEN** the view is marked as changed and Save writes the policy

#### Scenario: Tie on update is reported
- **WHEN** Core answers 409 for a priority tie on an update
- **THEN** one error notification shows Core's message and the write is not repeated

#### Scenario: Priority must be a number
- **WHEN** `priority` is not a number
- **THEN** an error is shown and Save is unavailable

### Requirement: A shared policy is read-only in JSON
The system SHALL show the policy editor of an assignment whose policy is not its own as read-only.

#### Scenario: Shared policy cannot be typed into
- **WHEN** an assignment references a policy under another name and the JSON editor is on
- **THEN** the policy editor is read-only and the assignment editor is editable

### Requirement: JSON never deletes a policy
The system SHALL treat a policy editor whose text is not a JSON object, or a key editor that drops a shown `budget`, as a validation error that makes Save unavailable. It SHALL NOT read either as a request to switch a budget off or delete a policy.

#### Scenario: Policy text emptied
- **WHEN** a user clears the policy editor or replaces its text with `null`
- **THEN** an error is shown and Save is unavailable

#### Scenario: Budget removed from a key
- **WHEN** a user deletes `budget` from the key editor
- **THEN** an error is shown and Save is unavailable

#### Scenario: Budget switched off in the form
- **WHEN** a user switches a key's budget off in the form and opens the JSON editor
- **THEN** only the key editor is shown, without `budget`

### Requirement: A budget is added in the form, not in JSON
The system SHALL NOT create a budget from the JSON editor.

#### Scenario: Budget typed into a key without one
- **WHEN** a user adds `budget` to the key editor of a key that has none
- **THEN** an error says the budget is added in the form and Save is unavailable

### Requirement: Changing the cost object in JSON moves the pair
The system SHALL treat an edited cost object (`costObject` of the assignment record, `budget.costObject` of the key) exactly as the form does: the policy is created under the new cost object, the old one is deleted, and a failed create leaves the old records unchanged.

#### Scenario: Assignment moved
- **WHEN** a user changes `costObject` from `team-a` to `team-b` in the assignment editor and saves
- **THEN** the pair is created under `team-b`, the old pair is deleted, and the page opens the new address

#### Scenario: Key budget moved
- **WHEN** a user changes `budget.costObject` in the key editor and saves
- **THEN** the key's policy is created under the new cost object, the key is written bound to it, and the old policy is deleted

### Requirement: JSON edits are validated like form edits
The system SHALL apply to each edited editor the checks the form applies to the same values, and text that is not valid JSON or does not match the shape SHALL make Save unavailable.

#### Scenario: Invalid cost object
- **WHEN** a user enters a cost object the form would reject
- **THEN** an error is shown and Save is unavailable

#### Scenario: Invalid limit
- **WHEN** a user enters a `cost` the form would reject
- **THEN** an error is shown and Save is unavailable

#### Scenario: Malformed JSON
- **WHEN** the text of either editor is not valid JSON
- **THEN** the editor reports the error and Save is unavailable

#### Scenario: Read-only admin
- **WHEN** the signed-in admin is read-only
- **THEN** both editors are read-only
