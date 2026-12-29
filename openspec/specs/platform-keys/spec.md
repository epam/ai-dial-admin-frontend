# platform-keys Specification

## Purpose

The Assets > Keys surface: menu entry, listing, creation and the key detail view.
## Requirements
### Requirement: Menu entry under Assets section
The system SHALL display a "Keys" menu item in the Assets navigation group, positioned after "Roles".
The menu item SHALL be marked as preview (`isPreview: true`). It SHALL link to `/assets-keys`.

#### Scenario: Keys visible in Assets menu
- **WHEN** the user views the navigation sidebar
- **THEN** "Keys" appears in the Assets section after "Roles" and before "Applications"

### Requirement: Asset Keys listing page
The system SHALL render a flat grid at `/assets-keys` using the shared tabbed listing with a single Platform source
and therefore no tab row. Keys are a flat platform-bucket resource — no folder creation, no nested navigation, and
no config.json tab. The header SHALL show the Platform count.

#### Scenario: Listing displays keys from Core
- **WHEN** the user navigates to `/assets-keys`
- **THEN** the system fetches keys via `assetApi.list(token, ResourceType.PROJECT_KEY, path)` and
  displays them in the grid with Name, Author, Created time, and Updated time columns

#### Scenario: Empty state
- **WHEN** no keys exist in the platform bucket
- **THEN** the system displays an empty-state message

### Requirement: Create a key
The system SHALL allow creating a new key via the create modal. On creation, the system SHALL
generate a cryptographically random key secret client-side and include it in the PUT payload.
The generated key value SHALL be displayed to the user once (in the creation success flow) because
Core never returns it on subsequent reads.

#### Scenario: User creates a key
- **WHEN** the user opens the create modal and provides a name
- **THEN** the system generates a random secret, sends a PUT to Core with the `key` field populated,
  and on success displays the generated key value to the user for copying

#### Scenario: Key secret shown only at creation
- **WHEN** a key is successfully created
- **THEN** the generated key secret is shown to the user with a copy-to-clipboard action
- **WHEN** the user navigates away and returns to the key detail
- **THEN** the key secret is NOT displayed (Core does not return it on GET)

### Requirement: Key detail view
The system SHALL display a detail view at `/platform-keys/<encodedName>` fetched via
`assetApi.getMergedWithEtag(token, ResourceType.PROJECT_KEY, path, etag)`. The view SHALL include
a Properties tab, a Roles tab, and a Budget tab.

#### Scenario: User opens a key detail
- **WHEN** the user clicks a key's name link in the listing
- **THEN** the system navigates to `/platform-keys/<encodedName>` and renders the key
  detail with Properties, Roles, and Budget tabs

### Requirement: Key properties editing
The Properties tab SHALL display and allow editing of:
- `project` (text field)
- `owner` (optional contact text field)
- `secured` (boolean toggle)
- `allowedIpAddressRanges` (list of IP address range strings)

The `key` field SHALL NOT be displayed in properties (it is write-only). The `expiresAt`,
`keyGeneratedAt`, and `projectContactPoint` fields are dropped (not in Core's model).

#### Scenario: Edit key properties
- **WHEN** the user modifies the `project` or `secured` fields
- **THEN** the Save button becomes enabled and the discard button appears

#### Scenario: Discard IP access restriction changes
- **WHEN** the user changes the IP access restriction or its ranges and discards the changes
- **THEN** the saved restriction and ranges are restored immediately
- **AND** validation reflects the restored ranges

#### Scenario: Save key properties
- **WHEN** the user clicks Save after editing properties only
- **THEN** the system sends a PUT via `assetApi.put` with the modified fields — the payload carries
  no `key` because the client never holds one in this flow (Core does not return it on reads), and
  Core's `mergePreservingOmittedSecrets` preserves the stored secret — and the system shows a
  success notification

### Requirement: Platform key owner contact
The system SHALL provide an optional free-form owner contact for Core-backed platform keys, separate from project. The contact is informational, not an authenticated identity. The UI SHALL accept a name, email or other non-empty string without email validation and SHALL NOT require a contact to create or save a key.

#### Scenario: Create a key with a contact
- **WHEN** an administrator enters `Team Operations` as the owner contact and creates a valid key
- **THEN** the key PUT includes `owner: "Team Operations"`, the normal success flow displays the generated secret, and reopening the key displays the contact

#### Scenario: Create without a contact
- **WHEN** an administrator leaves the owner contact empty and creates a valid key
- **THEN** the key PUT omits `owner` and the normal success flow displays the generated secret

#### Scenario: Edit an existing contact
- **WHEN** an administrator changes the owner contact on the Properties tab
- **THEN** Save becomes enabled and Discard appears
- **WHEN** the administrator saves the key successfully
- **THEN** the PUT contains the entered `owner`, the usual success notification is shown, and reopening the key displays the updated contact

#### Scenario: Clear an existing contact
- **WHEN** an administrator clears the owner input and saves the key
- **THEN** the PUT omits `owner`, Core clears the contact, and reopening the key shows an empty owner input

#### Scenario: Read-only administrator
- **WHEN** a read-only administrator opens a key with a contact
- **THEN** the contact is displayed in a disabled field

#### Scenario: A contact write fails
- **WHEN** a create or update containing an owner contact is rejected by Core
- **THEN** the existing error notification is shown and the entered contact remains available for correction or retry

### Requirement: Owner contact survives other key operations
The system SHALL retain an existing `owner` when writing a key for unrelated changes, rotating its secret or duplicating it. The JSON editor SHALL preserve or change the field according to the edited JSON. The key API replaces non-secret fields: omission or null clears the contact, whereas an explicit empty string is a value.

#### Scenario: Save unrelated key changes
- **WHEN** an administrator changes another key property or role and saves a key with an owner contact
- **THEN** any key PUT includes the unchanged owner contact

#### Scenario: Rotate a secret
- **WHEN** an administrator rotates the secret of a key with an owner contact
- **THEN** the key PUT includes the original owner contact and the new secret

#### Scenario: Duplicate a key
- **WHEN** an administrator duplicates a key with an owner contact
- **THEN** the new key PUT includes the source contact and a newly generated secret

#### Scenario: JSON editor retains a contact
- **WHEN** an administrator edits unrelated JSON on a key whose JSON contains an owner and saves
- **THEN** the key PUT includes the unchanged owner contact

#### Scenario: JSON editor clears or supplies an empty contact
- **WHEN** an administrator removes `owner` from JSON or sets it to null and saves
- **THEN** Core clears the contact
- **WHEN** an administrator sets `owner` to an empty string in JSON and saves
- **THEN** the PUT contains the empty string as the contact value

### Requirement: Key roles editing
The Roles tab SHALL display the `roles` field — the list of role names this key grants to its
bearer when used for authentication. The user SHALL be able to add roles from the available roles
list and remove existing ones.

#### Scenario: View assigned roles
- **WHEN** the user opens the Roles tab
- **THEN** the system displays the key's `roles` array as a grid of role names

#### Scenario: Add a role
- **WHEN** the user clicks "Add" and selects one or more roles from the available roles modal
- **THEN** the selected role names are appended to `roles` and the view reflects the change

#### Scenario: Remove a role
- **WHEN** the user removes a role from the list
- **THEN** that role name is removed from `roles`

### Requirement: Key rotation
The system SHALL allow rotating a key's secret. Rotation generates a new random secret client-side
and sends it via PUT. Core revokes the old secret and registers the new one atomically.

#### Scenario: User rotates a key
- **WHEN** the user clicks the "Rotate" button and confirms
- **THEN** the system generates a new random secret, PUTs the key with the new `key` value, and
  on success displays the new secret to the user for copying

### Requirement: Delete a key
The system SHALL allow deleting a single key via the detail view header and bulk-deleting keys
from the listing.

#### Scenario: Delete from detail view
- **WHEN** the user clicks delete in the key detail header
- **THEN** the system calls `assetApi.delete(token, ResourceType.PROJECT_KEY, path, etag)` and
  navigates back to the listing on success

#### Scenario: Bulk delete from listing
- **WHEN** the user selects multiple keys and confirms bulk delete
- **THEN** the system calls `bulkDeleteAssets` for all selected paths

### Requirement: JSON editor
The system SHALL provide a JSON editor toggle (standard `JsonConfiguration` without format
switcher) that allows editing the raw key JSON, including the `key` field: a key value entered in
raw JSON SHALL be included in the PUT payload as-is, making the JSON editor a manual alternative
to the Rotate flow.

#### Scenario: Toggle JSON editor
- **WHEN** the user enables the JSON editor
- **THEN** the properties/roles tabs are replaced by a Monaco JSON editor showing the key resource
  (without a `key` entry, since Core never returns it)

#### Scenario: Key value entered in raw JSON is sent on save
- **WHEN** the user adds or edits `"key": "<value>"` in the JSON editor and clicks Save
- **THEN** the PUT payload includes the entered `key` value, Core registers it as the new secret,
  and the system shows the standard update success notification

#### Scenario: No reveal step after a JSON-editor key save
- **WHEN** a save that included a `key` value succeeds
- **THEN** the system shows only the generic update notification — no reveal/copy step — because
  the user entered the value themselves (unlike rotation, where the client generates it)

#### Scenario: Null key in raw JSON is treated as absent
- **WHEN** the user enters `"key": null` in the JSON editor and clicks Save
- **THEN** the PUT payload carries no `key` property, and Core's
  `mergePreservingOmittedSecrets` preserves the stored secret

#### Scenario: Key disappears from the editor after save
- **WHEN** a save that included a `key` value succeeds and the view refreshes
- **THEN** the JSON editor reflects the re-read resource without a `key` entry (the field is
  write-only)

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

### Requirement: Payload sanitization on write
On every PUT (create or update), the system SHALL strip the merge layer's `_metadata` object —
which holds the read-only and derived fields `status`, `validationWarnings`, `path`, `folderId`,
`author`, `createdAt`, `updatedAt` (see the `core-resource-entity-metadata` capability) — from the
payload, and SHALL keep the existing `name`/`description` junk-field handling unchanged, since the
generic create form seeds those fields although `Key.class` declares neither.

#### Scenario: Read-only fields stripped
- **WHEN** the system sends a PUT for a key whose fetched entity carries `_metadata`
- **THEN** the payload does not contain `_metadata`, and none of `status`, `validationWarnings`,
  `path`, `folderId`, `author`, `createdAt`, or `updatedAt` appears as a flat field on the payload

### Requirement: Duplicate action in Catalog Keys context menu
The Catalog Keys list (flat platform view at `/platform-keys`) SHALL expose a **Duplicate** item in each row's three-dot context menu alongside the existing Delete and Open-in-new-tab items.

#### Scenario: Duplicate action is visible in the context menu
- **WHEN** an admin right-clicks (or opens the three-dot menu) on a row in the Catalog Keys list
- **THEN** the context menu includes a "Duplicate" option

#### Scenario: Read-only admin sees no action items
- **WHEN** the current user has read-only admin rights
- **THEN** the context menu for Catalog Keys rows is empty (no Duplicate, no Delete)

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

### Requirement: Duplicate-key modal is a two-step flow with a locked reveal step

The duplicate-key modal SHALL present two steps through `Steps`: **Name** and **Key**. The Name step footer SHALL offer
Cancel and **Create**; after a successful create the modal SHALL show the Key step with the Name step completed and
not selectable, and offer only Close.

#### Scenario: Create on the Name step reveals the key

- **WHEN** the user submits a unique name from the Name step and the create call succeeds
- **THEN** the modal shows the Key step with the generated key value and a copy button
- **AND** the only footer action is Close

### Requirement: Rotate-key modal is a two-step flow with a locked reveal step

The rotate-key modal SHALL present two steps through `Steps`: **Confirm** and **Key**. The Confirm step footer SHALL
offer Cancel and **Rotate**; after a successful rotation the modal SHALL show the Key step with the Confirm step
completed and not selectable, and offer only Close.

#### Scenario: Rotate on the Confirm step reveals the new key

- **WHEN** the user confirms rotation and the call succeeds
- **THEN** the modal shows the Key step with the new key value and a copy button
- **AND** the Confirm step cannot be selected and the only footer action is Close

### Requirement: Key role references open their Core role details

The system SHALL offer Open in a new tab for each role shown in a Core platform key's Roles tab, following `core-role-reference-navigation`, without changing the key's bearer-role membership behavior.

#### Scenario: Open a key role

- **WHEN** a user selects Open in a new tab on a key role row
- **THEN** the unqualified platform-role detail address for that role opens in a new tab

#### Scenario: Read-only key role

- **WHEN** a read-only administrator views a key's role row
- **THEN** the open action is available and remove is not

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
