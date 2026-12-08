# Spec Delta

## REMOVED Requirements

### Requirement: Budget step selects one Policy Assignment
**Reason**: A key's budget is a pointer to a Policy that Core binds to the key; borrowing an assignment's policy lets
edits and deletes of that assignment change or withdraw the key's budget.
**Migration**: The Budget step defines the key's own policy (see "Budget step defines the key's own policy").

### Requirement: Key budget editing
**Reason**: It described choosing another assignment on the Budget tab; the tab now edits the key's own policy.
**Migration**: See "Budget tab owns the key's policy fields".

## ADDED Requirements

### Requirement: Budget step defines the key's own policy
The Budget step SHALL let the user define a policy for the key: a cost object, limits, the deployments it covers, and
a "per model" checkbox. It SHALL NOT offer a subject, source, ticket, description or expiry, and the policy's kind
and quantity SHALL be a cost budget.

#### Scenario: Fields offered
- **WHEN** the user opens the Budget step with spending limited
- **THEN** the step shows the cost object, the day and month limits, the deployments choice and a "per model" checkbox
- **AND** it shows no subject, source, ticket, description or expiry

#### Scenario: Cost object format
- **WHEN** the cost object is blank or holds a character outside letters, digits and `._:@[]()-`
- **THEN** the field shows a validation error and the step is not complete

#### Scenario: Limits and deployments are validated like a Policy Assignment's
- **WHEN** the limits hold no amount, or the deployments choice is incomplete
- **THEN** the step is not complete

#### Scenario: Per model
- **WHEN** the user ticks "per model"
- **THEN** the policy is written so that its budget is kept per model, otherwise per subject

### Requirement: Limit spending switch
The Budget step and the Budget tab SHALL show a "Limit spending" switch. When it is off, the key SHALL be written
without `budget` and no policy SHALL be written. When the spending mode requires a budget the switch SHALL be on
and not changeable.

#### Scenario: Off in a mode that allows no budget
- **WHEN** the mode is `off` and the switch is off
- **THEN** the policy fields are hidden, Create is available and the key is written without `budget`

#### Scenario: Locked on in shadow and enforce
- **WHEN** the mode is `shadow` or `enforce`
- **THEN** the switch is on and disabled, and the policy fields are shown

#### Scenario: Turned off on a bound key
- **WHEN** the mode is `off` and the user turns the switch off on a key that has a budget, then saves
- **THEN** the key is written without `budget` and the policy it named is removed

### Requirement: A new key gets its own policy
Creating a key `<name>` with spending limited SHALL write the policy `<costObject>/<name>-key` first, then the key
with `budget: { policy: "<costObject>/<name>-key", costObject }`. Core's priority-tie check does not apply to keys.

#### Scenario: Create with a budget
- **WHEN** the user creates the key `newKey` with cost object `IMF` and limits
- **THEN** the policy `IMF/newKey-key` is written before the key
- **AND** the key's PUT payload carries `budget` with `policy` `IMF/newKey-key` and `costObject` `IMF`

#### Scenario: Key write fails
- **WHEN** the policy is written and the key write is then refused
- **THEN** the policy is removed again and the error notification shows the key write's error

#### Scenario: Policy write fails
- **WHEN** the policy write is refused
- **THEN** no key is written and the error notification shows the policy write's error

#### Scenario: Policy name already taken
- **WHEN** a policy already exists at `<costObject>/<name>-key`
- **THEN** the system does not overwrite it, writes no key, and shows an error notification saying a policy with that name exists
- **AND** the modal stays on the Budget step with the entered values intact

#### Scenario: Name cannot form a policy path
- **WHEN** the key name followed by `-key` is not a valid policy path element
- **THEN** the Budget step shows a validation error and is not complete

### Requirement: Budget tab owns the key's policy fields
The Budget tab of a key that has a budget SHALL show the policy's cost object, limits, deployments and
"per model" for editing. Save SHALL write the policy when any of them changed, then the key when its `budget`
changed. Turning the "Limit spending" switch on for a key with no budget SHALL offer the same fields as the create step.

#### Scenario: Edit limits
- **WHEN** the user changes a limit of a key's own policy and clicks Save
- **THEN** the policy `budget.policy` names is written with the stored priority and the stored ETag
- **AND** the key is not written

#### Scenario: Policy then key
- **WHEN** the user changes both the policy fields and the key's budget, and clicks Save
- **THEN** the policy is written first and the key after it

#### Scenario: Policy write fails
- **WHEN** the policy write is refused on Save
- **THEN** the key is not written and the error notification is shown

#### Scenario: Cost object changed
- **WHEN** the user changes the cost object of a key's policy and clicks Save
- **THEN** the policy is created at `<newCostObject>/<name>-key`, the key is written with the new `budget`, and the old policy is removed

#### Scenario: Budget added to an unbound key
- **WHEN** the mode is `off`, the key has no budget and the user turns the switch on, fills the fields and saves
- **THEN** the policy `<costObject>/<name>-key` is created and the key is written with the new `budget`

### Requirement: Deleting a key removes its policy

Deleting a key, singly or in bulk, SHALL also remove the policy its `budget.policy` names, after the key is deleted.

#### Scenario: Delete a key with a budget
- **WHEN** the user deletes the key `newKey` whose budget policy is `IMF/newKey-key`
- **THEN** the key is deleted and then the policy `IMF/newKey-key` is deleted

#### Scenario: Key without a budget
- **WHEN** the user deletes a key that has no budget
- **THEN** only the key is deleted

#### Scenario: Key delete fails
- **WHEN** the key delete is refused
- **THEN** the policy is not deleted and the error notification is shown

## MODIFIED Requirements

### Requirement: Duplicate modal — name step
When the user selects Duplicate, a modal SHALL open that allows entering a new name for the clone.

#### Scenario: Modal pre-fills a cloned name
- **WHEN** the user opens the Duplicate modal for a key named `my-key`
- **THEN** the Name field is pre-filled with a modified version of the source name (e.g., `my-key_copy`)

#### Scenario: Submitting with a unique name proceeds
- **WHEN** the user enters a name that does not conflict with any existing key name and submits
- **THEN** the system creates the new key with a freshly generated value, copying `project` and `roles` from the source entity, and its own policy when the source has a budget

#### Scenario: Submitting with a duplicate name is blocked
- **WHEN** the user enters a name already used by another key in the same folder
- **THEN** the submit button remains disabled and a validation message is shown

### Requirement: Duplicate modal — reveal step
After the new key is successfully created, the modal SHALL display the generated key value so the user can copy it.

#### Scenario: Reveal step shows the generated key
- **WHEN** the create call succeeds
- **THEN** the modal transitions to a Reveal step that shows the generated key value with a copy button

#### Scenario: Closing the reveal step dismisses the modal
- **WHEN** the user clicks Close on the Reveal step
- **THEN** the modal closes and the list refreshes to show the new entry

#### Scenario: Project and roles are silently copied
- **WHEN** the new key is created via the Duplicate flow
- **THEN** the `project` and `roles` values are identical to those of the source entity, without the user having to re-enter them

#### Scenario: Budget is silently copied
- **WHEN** the new key `copy` is created via the Duplicate flow from a key whose policy has limits, deployments and a cost object
- **THEN** the policy `<costObject>/copy-key` is written with the same limits, deployments and "per model" as the source's policy
- **AND** the clone's `budget` points at it, not at the source's policy

#### Scenario: Source without a budget
- **WHEN** the source key has no budget
- **THEN** the clone is written without `budget` and no policy is written

### Requirement: Budget is required by spending mode

The Budget step and the Budget tab SHALL treat a budget as required when the global `spendingLimits.mode` is `shadow`
or `enforce`, and as optional when it is `off` or not set. The create modal SHALL offer Create only when the step is
valid, and the detail page SHALL keep Save unavailable while a required budget is missing.

#### Scenario: Required in enforce

- **WHEN** the mode is `enforce` and the policy fields are incomplete
- **THEN** the Budget step is not complete and Create is unavailable

#### Scenario: Optional in off

- **WHEN** the mode is `off` and the "Limit spending" switch is off
- **THEN** Create is available and the key is written without `budget`

#### Scenario: Mode cannot be read

- **WHEN** the global settings cannot be read
- **THEN** the budget is treated as optional, and a Core 400 for a missing budget is shown as the error notification

#### Scenario: Unbound key cannot be saved in shadow or enforce

- **WHEN** the mode is `shadow` and the user edits the roles of a key that has no budget
- **THEN** Save stays unavailable until the policy fields are complete

### Requirement: Keep this period's spend on save

When a budget is chosen on the Budget tab, the tab SHALL show a checkbox "Keep this period's spend", off by default.
When it is checked at Save, the PUT SHALL be sent with `copyCounters=true`, and the flag SHALL be used for that save
only. The checkbox SHALL be disabled while "per model" is on, because Core refuses the copy for a budget kept per object.

#### Scenario: Checkbox hidden without a budget

- **WHEN** the key has no budget chosen
- **THEN** the checkbox is not shown

#### Scenario: Save with the checkbox on

- **WHEN** the user gives the key a budget, checks the box and clicks Save
- **THEN** the PUT carries `copyCounters=true` and, on success, the checkbox is cleared

#### Scenario: Save with the checkbox off

- **WHEN** the user saves without checking it
- **THEN** the PUT carries no `copyCounters`

#### Scenario: Per model disables the copy

- **WHEN** "per model" is on
- **THEN** the checkbox is unchecked and disabled, with a caption saying the copy needs a budget not kept per model

#### Scenario: Core refuses the copy

- **WHEN** Core answers 400 because the bound policy, set outside the console, is kept per object
- **THEN** the system shows the error notification and the key stays unchanged

### Requirement: Budget in the key payload

The `budget` of a key SHALL be sent on create, update and rotate exactly as held, as `{ policy, costObject }`, and SHALL
be omitted when the key has none. A Core 400 or 422 for the budget SHALL be shown through the error notification.

#### Scenario: Create with a budget

- **WHEN** the user creates a key with limits set
- **THEN** the PUT payload carries `budget` with `policy` `<costObject>/<name>-key` and `costObject`

#### Scenario: Rotate keeps the budget

- **WHEN** the user rotates a bound key
- **THEN** the PUT payload still carries the key's `budget`

#### Scenario: Core refuses the binding

- **WHEN** Core answers 422 because the policy cannot be bound
- **THEN** the system shows the error notification with Core's message and the modal or page keeps the entered values

### Requirement: Create-key modal is a four-step flow with a locked reveal step

The create-key modal SHALL present four steps through `Steps`: **Details**, **Roles**, **Budget** and **Key**. Next
SHALL move forward from Details and Roles, **Create** SHALL be offered on Budget, and a successful create SHALL show
the Key step with the earlier steps completed and not selectable and only Close offered. Closing SHALL open the new
key's detail page.

#### Scenario: Steps are visible while creating

- **WHEN** the user opens the create-key modal
- **THEN** the modal shows the Details, Roles, Budget, and Key steps with Details current

#### Scenario: Create is offered on the Budget step

- **WHEN** the user has completed Details and Roles and is on the Budget step
- **THEN** the footer shows Create instead of Next
- **AND** Create is unavailable while the Budget step is incomplete

#### Scenario: Key step is final and locked

- **WHEN** the key is created successfully
- **THEN** the Key step shows the generated key value with a copy button
- **AND** the Details, Roles, and Budget steps are shown as completed and cannot be selected
- **AND** the only footer action is Close

#### Scenario: A failed create stays on the Budget step

- **WHEN** the create call fails
- **THEN** the modal stays on the Budget step with the entered details, selected roles, and entered policy fields intact
