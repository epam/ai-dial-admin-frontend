## ADDED Requirements

### Requirement: Sharing control chooses how a limit is split
The system SHALL show a **Sharing** control of two checkboxes, **Separate limit for each person** (checked by default) and **Separate limit for each deployment** (unchecked by default), on the create modal's Deployments step below the deployments choice. A one-line summary SHALL describe the current combination. The control SHALL NOT be inferred from Subject or Deployments.

#### Scenario: Defaults
- **WHEN** the create modal opens
- **THEN** the person checkbox is checked, the deployment checkbox is unchecked, and the summary reads that each assigned person has their own limit

#### Scenario: Summary follows the combination
- **WHEN** a user unchecks the person checkbox and leaves the deployment checkbox unchecked
- **THEN** the summary reads that one limit is shared by everyone assigned

#### Scenario: Unrelated choices do not change it
- **WHEN** a user changes Subject or the deployments choice
- **THEN** both checkboxes keep their state

#### Scenario: Both unchecked is valid
- **WHEN** both checkboxes are unchecked
- **THEN** Create stays available

#### Scenario: All models counts per model
- **WHEN** All models is selected and the deployment checkbox is checked
- **THEN** the checkbox stays available and the summary reads that each model has its own limit

### Requirement: Sharing is stored as the policy's per
The system SHALL write the policy `per` from the two checkboxes: person only as `["subject"]`, neither as `[]`, deployment only as `["object"]`, both as `["subject", "object"]`. The system SHALL read a stored `per` back into the checkboxes regardless of the order of its entries, SHALL read a missing `per` as `["subject"]`, and SHALL treat a change of sharing as a change of the policy, so that it is saved on its own.

#### Scenario: The four shapes
- **WHEN** a user saves with each combination of the two checkboxes
- **THEN** the policy `per` is `["subject"]`, `[]`, `["object"]` and `["subject", "object"]` respectively

#### Scenario: Stored order is irrelevant
- **WHEN** a stored policy has `per` `["object", "subject"]`
- **THEN** both checkboxes are shown checked

#### Scenario: Missing per
- **WHEN** a stored policy has no `per`
- **THEN** the person checkbox is checked and the deployment checkbox is unchecked

#### Scenario: Toggling alone saves
- **WHEN** a user changes only a checkbox on the detail view and saves
- **THEN** the policy is written with the new `per` and the assignment is not written

#### Scenario: Sharing survives a limit edit
- **WHEN** a user changes a limit on an assignment whose stored `per` is `[]`
- **THEN** the policy is written with `per` `[]`

### Requirement: A stored per the control cannot express is kept untouched
When a stored policy `per` holds an entry other than `subject` or `object`, the Sharing section SHALL show the entries read-only with a notice that they cannot be edited here, SHALL offer no checkbox, and SHALL write the stored `per` back unchanged when other fields are saved.

#### Scenario: Unknown entry is read-only
- **WHEN** a stored policy has `per` `["subject", "key"]`
- **THEN** both entries are listed read-only with the notice and no checkbox is offered

#### Scenario: Other edits keep the stored value
- **WHEN** a user changes a limit on that assignment and saves
- **THEN** the policy is written with `per` `["subject", "key"]` as stored

### Requirement: Sharing is not editable on a shared policy or by a read-only admin
The Sharing checkboxes SHALL be disabled, with the stored values shown, when the policy is shared with another assignment or the admin is read-only, as Limit and Deployments already are.

#### Scenario: Shared policy
- **WHEN** an assignment references a policy under another name
- **THEN** the checkboxes show the stored sharing and are disabled

#### Scenario: Read-only admin
- **WHEN** a read-only admin opens an assignment
- **THEN** the checkboxes are disabled

### Requirement: Changing sharing on an existing assignment warns that counting restarts
When a user changes the Sharing checkboxes of a saved assignment so that the stored `per` would differ, the detail view SHALL show a notice that spend already counted under the previous sharing is not carried over. The notice SHALL disappear when the checkboxes return to the stored combination, and SHALL NOT block Save.

#### Scenario: Notice on change
- **WHEN** a user unchecks the person checkbox on a saved per-person assignment
- **THEN** the notice is shown and Save remains available

#### Scenario: Notice clears on revert
- **WHEN** the user checks the person checkbox again
- **THEN** the notice is gone

#### Scenario: Not shown on create
- **WHEN** a user changes the checkboxes in the create modal
- **THEN** no notice is shown

## MODIFIED Requirements

### Requirement: Detail view shows the assignment as sections
The detail view SHALL show, in order: **Cost object** (editable), **Quantity** and **Kind** (read-only), **Limit** and **Subject** (the create-modal controls), **Deployments**, **Sharing** and **Properties** (**Source**, **Ticket**, **Description**, **Expires at**), with the shared header's save, discard and delete, and without tabs or a JSON editor toggle.

#### Scenario: Section order
- **WHEN** a user opens an assignment
- **THEN** the sections appear in the order above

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
