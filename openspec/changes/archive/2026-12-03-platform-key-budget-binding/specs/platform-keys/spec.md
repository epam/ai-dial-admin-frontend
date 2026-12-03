# Spec Delta

## ADDED Requirements

### Requirement: Budget step selects one Policy Assignment

The Budget step SHALL offer a select of the existing Policy Assignments, each shown by its name and cost object, and
SHALL bind the key to the chosen assignment's policy. For an assignment kept under a cost object, the cost object
SHALL be taken from it and not editable. For a global assignment, the user SHALL enter the cost object.

#### Scenario: Assignment under a cost object

- **WHEN** the user picks the assignment `apps` stored under cost object `IMF`
- **THEN** the key's budget is `{ "policy": "IMF/apps", "costObject": "IMF" }`
- **AND** the cost object is shown read-only

#### Scenario: Global assignment

- **WHEN** the user picks a global assignment named `apps`
- **THEN** a cost object field is shown and required, and the key's budget is `{ "policy": "apps", "costObject": "<entered>" }`

#### Scenario: Cost object format

- **WHEN** the entered cost object is blank or holds a character outside letters, digits and `._:@[]()-`
- **THEN** the field shows a validation error and the step is not complete

#### Scenario: No assignments exist

- **WHEN** no Policy Assignment exists
- **THEN** the select shows an empty state, and the step is complete only when a budget is not required

### Requirement: Budget is required by spending mode

The Budget step and the Budget tab SHALL treat a budget as required when the global `spendingLimits.mode` is `shadow`
or `enforce`, and as optional when it is `off` or not set. The create modal SHALL offer Create only when the step is
valid, and the detail page SHALL keep Save unavailable while a required budget is missing.

#### Scenario: Required in enforce

- **WHEN** the mode is `enforce` and no assignment is picked
- **THEN** the Budget step is not complete and Create is unavailable

#### Scenario: Optional in off

- **WHEN** the mode is `off` and no assignment is picked
- **THEN** Create is available and the key is written without `budget`

#### Scenario: Mode cannot be read

- **WHEN** the global settings cannot be read
- **THEN** the budget is treated as optional, and a Core 400 for a missing budget is shown as the error notification

#### Scenario: Unbound key cannot be saved in shadow or enforce

- **WHEN** the mode is `shadow` and the user edits the roles of a key that has no budget
- **THEN** Save stays unavailable until a budget is chosen

### Requirement: Key budget editing

The key detail view's Budget tab SHALL show the key's current budget and let the user choose another assignment with the
same select as the create flow. Choosing another assignment SHALL rebind the key on Save, and a read-only administrator
SHALL see the budget without being able to change it.

#### Scenario: View the current budget

- **WHEN** the user opens the Budget tab of a bound key
- **THEN** the select shows the assignment the key's `budget.policy` names and the cost object shows `budget.costObject`

#### Scenario: Bound policy has no assignment in the list

- **WHEN** the key's `budget.policy` names a policy that no listed assignment owns
- **THEN** the tab shows the stored policy path and cost object as they are, and the user can still pick another assignment

#### Scenario: Rebind

- **WHEN** the user picks another assignment and clicks Save
- **THEN** the PUT payload carries the new `budget` and the system shows the standard update success notification

#### Scenario: Read-only administrator

- **WHEN** a read-only administrator opens the Budget tab
- **THEN** the budget is shown and the select is disabled

### Requirement: Keep this period's spend on save

When a budget is chosen on the Budget tab, the tab SHALL show a checkbox "Keep this period's spend", off by default.
When it is checked at Save, the PUT SHALL be sent with `copyCounters=true`, and the flag SHALL be used for that save
only.

#### Scenario: Checkbox hidden without a budget

- **WHEN** the key has no budget chosen
- **THEN** the checkbox is not shown

#### Scenario: Save with the checkbox on

- **WHEN** the user rebinds the key, checks the box and clicks Save
- **THEN** the PUT carries `copyCounters=true` and, on success, the checkbox is cleared

#### Scenario: Save with the checkbox off

- **WHEN** the user saves without checking it
- **THEN** the PUT carries no `copyCounters`

#### Scenario: Core refuses the copy

- **WHEN** Core answers 400 because the bound policy is kept per object
- **THEN** the system shows the error notification and the key stays unchanged

### Requirement: Budget in the key payload

The `budget` of a key SHALL be sent on create, update and rotate exactly as held, as `{ policy, costObject }`, and SHALL
be omitted when the key has none. A Core 400 or 422 for the budget SHALL be shown through the error notification.

#### Scenario: Create with a budget

- **WHEN** the user creates a key with a budget chosen
- **THEN** the PUT payload carries `budget` with `policy` and `costObject`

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
- **THEN** the modal stays on the Budget step with the entered details, selected roles, and chosen budget intact

## REMOVED Requirements

### Requirement: Create-key modal is a three-step flow with a locked reveal step
**Reason**: The create flow gains a Budget step, so the flow is now four steps; the replacement requirement is "Create-key modal is a four-step flow with a locked reveal step".
**Migration**: Use the four-step requirement; its Details, Roles, Key-locking and failed-create scenarios carry the earlier behavior over, with Create moved to the Budget step.

## MODIFIED Requirements

### Requirement: Key detail view
The system SHALL display a detail view at `/platform-keys/<encodedName>` fetched via
`assetApi.getMergedWithEtag(token, ResourceType.PROJECT_KEY, path, etag)`. The view SHALL include
a Properties tab, a Roles tab, and a Budget tab.

#### Scenario: User opens a key detail
- **WHEN** the user clicks a key's name link in the listing
- **THEN** the system navigates to `/platform-keys/<encodedName>` and renders the key
  detail with Properties, Roles, and Budget tabs

### Requirement: Duplicate modal — name step
When the user selects Duplicate, a modal SHALL open that allows entering a new name for the clone.

#### Scenario: Modal pre-fills a cloned name
- **WHEN** the user opens the Duplicate modal for a key named `my-key`
- **THEN** the Name field is pre-filled with a modified version of the source name (e.g., `my-key_copy`)

#### Scenario: Submitting with a unique name proceeds
- **WHEN** the user enters a name that does not conflict with any existing key name and submits
- **THEN** the system creates the new key with a freshly generated value, copying `project`, `roles`, and `budget` from the source entity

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
- **WHEN** the new key is created via the Duplicate flow from a key that has a `budget`
- **THEN** the clone has the identical `budget`, and a source key with no budget produces a clone with no budget
