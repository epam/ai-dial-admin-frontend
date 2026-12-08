# Spec Delta

## MODIFIED Requirements

### Requirement: Assignment update, discard, delete, duplicate, and bulk delete
The system SHALL save an assignment with the ETags of the records it was loaded with and show the standard success notification, SHALL support discard and delete from the detail header, SHALL offer duplicate into the same cost-object folder under a new name by creating a new pair, and SHALL offer bulk delete that deletes each selected pair. Bulk delete SHALL delete the selected attached caps before the selected budgets, because Core refuses to delete a budget that still has attached caps.

#### Scenario: Save sends the loaded ETag
- **WHEN** a user changes a limit and a subject and saves
- **THEN** each write carries the ETag read with its record and the success notification is shown

#### Scenario: Duplicate stays in the cost-object folder
- **WHEN** a user duplicates `team-a/grant-1` as `grant-2`
- **THEN** `team-a/grant-2` exists as a policy and an assignment with the same fields

#### Scenario: Duplicate of an attached cap stays attached
- **WHEN** a user duplicates the cap `team-a/opus-cap`, attached to `team-a/grant-1`, as `opus-cap-2`
- **THEN** `team-a/opus-cap-2` is a cap policy and an assignment whose `attachedTo` is `team-a/grant-1`

#### Scenario: Bulk delete removes the selected assignments
- **WHEN** a user selects several assignments and confirms bulk delete
- **THEN** each pair is deleted and the list refreshes without them

#### Scenario: Bulk delete of a budget and its cap
- **WHEN** a user selects the budget `team-a/grant-1` and its attached cap `team-a/opus-cap`, the budget listed first, and confirms bulk delete
- **THEN** the cap pair is deleted before the budget pair and both are gone

### Requirement: An assignment is stored as a policy and an assignment sharing one name
The system SHALL present a Policy Assignment as one entity and store it as two Core records with the same name in the same cost-object folder: a policy of kind `budget` or `cap` at `policies/platform/<costObject>/<name>` and an assignment at `policy_assignments/platform/<costObject>/<name>` that references it. The system SHALL NOT show the policy path.

#### Scenario: Create writes both records
- **WHEN** a user creates `grant-1` in cost object `team-a`
- **THEN** a policy is written to `policies/platform/team-a/grant-1` and an assignment to `policy_assignments/platform/team-a/grant-1` whose `policy` is `team-a/grant-1`

#### Scenario: The policy pins neither subject nor cost object
- **WHEN** the policy body is built, for a budget or for a cap
- **THEN** it has no `subject` and no `costObject`, so that Core does not treat it as self-applying

#### Scenario: Fields are split between the records
- **WHEN** an assignment is saved
- **THEN** the policy carries `kind`, `quantity`, `cost`, `object` and `per`, and, for a budget only, `priority`
- **AND** the assignment carries `policy`, `subject`, `costObject`, the free-text fields and, for an attached cap only, `attachedTo`

### Requirement: Create modal collects budget and subject on a Properties step
The system SHALL open a create modal with two steps shown through `Steps`: **Properties** and **Deployments**. The Properties step SHALL show **Name**, **Cost object**, **Quantity**, **Limit**, **Kind** and **Subject**. Name and Cost object SHALL follow Core's name rules and be required. Quantity and Kind SHALL offer the values Core accepts, labelled with a capitalised first letter ("Cost"; "Budget" and "Cap"), with Budget preselected. Next SHALL be available only when the step is valid.

#### Scenario: Name is required and valid
- **WHEN** the Name or Cost object is empty or invalid
- **THEN** an inline error is shown and Next is unavailable

#### Scenario: Option labels are capitalised
- **WHEN** the Quantity and Kind selects render
- **THEN** Quantity shows "Cost", and Kind shows "Budget" and "Cap", while the stored values stay `cost`, `budget` and `cap`

#### Scenario: Navigate between steps without losing edits
- **WHEN** a user fills the Properties step, selects Next, then Back
- **THEN** every entered value is retained

### Requirement: Detail view shows the assignment as sections
The detail view SHALL show, in order: **Cost object** (editable, except for an attached cap), **Quantity** and **Kind** (read-only), **Attached to** (read-only, only for an attached cap), **Limit** and **Subject** (the create-modal controls), **Deployments**, **Sharing** and **Properties** (**Source**, **Ticket**, **Description**, **Expires at**), with the shared header's save, discard and delete, and without tabs or a JSON editor toggle.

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

## ADDED Requirements

### Requirement: A cap is stored without a priority
The system SHALL write a policy of kind `cap` without `priority`, SHALL NOT read or retry priorities for it, and SHALL keep a budget's priority handling unchanged. Quantity SHALL remain `cost` for both kinds.

#### Scenario: Cap payload
- **WHEN** a user creates an assignment of kind Cap
- **THEN** the policy is written with `kind` `cap` and `quantity` `cost` and has no `priority` field

#### Scenario: A cap does not rank among budgets
- **WHEN** a cost object holds a cap and budgets with priorities up to `N`, and a user creates another budget
- **THEN** the new budget's priority is greater than `N` and the cap is not counted

#### Scenario: Budget payload is unchanged
- **WHEN** a user creates an assignment of kind Budget
- **THEN** the policy is written with a `priority` as before and the assignment has no `attachedTo`

### Requirement: Create modal attaches a cap to a budget of its cost object
When Kind is Cap, the Properties step SHALL show an optional **Attached to** select listing the budgets of the chosen cost object, with **None** preselected, and SHALL write the choice as `attachedTo` `<costObject>/<budgetName>` on the assignment. The select SHALL NOT be shown for a budget.

#### Scenario: Select lists budgets of the cost object
- **WHEN** Kind is Cap and cost object `team-a` holds the budgets `grant-1` and `grant-2` and the cap `opus-cap`
- **THEN** Attached to offers None, `grant-1` and `grant-2`, and not `opus-cap`

#### Scenario: Attached choice is written
- **WHEN** a user creates the cap `opus-cap` in `team-a` with Attached to `grant-1`
- **THEN** the assignment has `attachedTo` `team-a/grant-1`

#### Scenario: None creates a standalone cap
- **WHEN** a user creates a cap with Attached to None
- **THEN** the assignment has no `attachedTo`

#### Scenario: Changing the cost object resets the choice
- **WHEN** a user selects a host and then changes the cost object
- **THEN** Attached to shows the budgets of the new cost object and is back on None

#### Scenario: Not offered for a budget
- **WHEN** Kind is Budget
- **THEN** Attached to is not shown, and switching Kind to Budget after choosing a host clears the choice

#### Scenario: Loading is shown while the budgets are read
- **WHEN** Kind is Cap and the user has typed a valid cost object whose budgets are not read yet, either because the typing has not settled for one second or because the read is pending
- **THEN** Attached to shows a loading caption, and the caption is gone once the budgets are listed

#### Scenario: Cost object not chosen yet
- **WHEN** Kind is Cap and the cost object is empty
- **THEN** Attached to is disabled with only None

### Requirement: Kind and attachment are fixed after create
The detail view SHALL show Kind as read-only and, for an attached cap, **Attached to** as read-only text naming the budget, and SHALL lock **Cost object** for an attached cap. Every save SHALL write the stored `attachedTo` unchanged.

#### Scenario: Attached cap is locked
- **WHEN** a user opens a cap attached to `team-a/grant-1`
- **THEN** Kind shows "Cap" and Attached to shows `grant-1`, both read-only, and Cost object cannot be edited

#### Scenario: Standalone cap can still move
- **WHEN** a user opens a cap with no `attachedTo`
- **THEN** Attached to is not shown and Cost object is editable

#### Scenario: Unrelated edit keeps the attachment
- **WHEN** a user changes only the subject of an attached cap and saves
- **THEN** the assignment is written with its original `attachedTo` and the cap stays attached

#### Scenario: Budget is unchanged
- **WHEN** a user opens a budget
- **THEN** Kind shows "Budget" read-only, Attached to is not shown and Cost object is editable

### Requirement: Cap forms explain that a cap only limits
When Kind is Cap, the create modal and the detail view SHALL show a hint that a cap only limits and pays nothing, so a cost object needs a budget for its calls, and that a cap's "Everyone signed in" subject also counts API-key calls. The hint SHALL NOT be shown for a budget.

#### Scenario: Hint for a cap
- **WHEN** a user selects Kind Cap or opens a cap
- **THEN** the hint is shown

#### Scenario: No hint for a budget
- **WHEN** Kind is Budget
- **THEN** no hint is shown
