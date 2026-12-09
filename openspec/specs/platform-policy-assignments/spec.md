# platform-policy-assignments Specification

## Purpose

The `Governance > Policy Assignments` admin surface over DIAL Core's spending-limit records. One UI entity, the
Policy Assignment, is stored as two same-named Core records: a `policies/platform/<costObject>/<name>` budget
(limits per window, priority) and a `policy_assignments/platform/<costObject>/<name>` grant (subject, source, ticket,
description, expiry). Priority is assigned automatically and never shown. Read and written directly through Core,
never through the admin backend. The menu item is hidden through `DISABLE_MENU_ITEMS` like any other. Reworked by
archiving change `rework-policy-assignment-ui`.

## Requirements

### Requirement: Governance > Policy Assignments menu entry
The system SHALL add a `Policy Assignments` item to the Governance group, after `Interceptors` and before `Approvals`, linking to `/platform-policy-assignments`. The item SHALL always be present in the configuration and SHALL be hidden through `DISABLE_MENU_ITEMS` like any other menu item; no dedicated feature flag exists.

#### Scenario: Assignments follows Policies
- **WHEN** the Governance group of the menu renders
- **THEN** `Policy Assignments` appears after `Interceptors` and before `Approvals`, and no `Policies` item exists

#### Scenario: Entry carries the Preview badge
- **WHEN** the `Policy Assignments` item renders
- **THEN** it shows the Preview badge

#### Scenario: Flag off hides the entry
- **WHEN** `DISABLE_MENU_ITEMS` lists the item
- **THEN** `Policy Assignments` is absent from the Governance group

### Requirement: Assignment list columns are metadata-only
The system SHALL show name, cost object, author, created-at, and updated-at columns, sourced from Core's
resource metadata and the assignment's path, and SHALL NOT fetch each row's content to populate the list.

#### Scenario: Listing issues no per-row content request
- **WHEN** the assignment list loads
- **THEN** only metadata requests are issued, with no content request per row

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

### Requirement: Core validates a write; the client adds only shape checks
The system SHALL send writes to Core and SHALL NOT re-implement Core's semantic rules (cost-object ownership, priority ties, instance-id collisions, `expiresAt` in the future). The system SHALL render Core's 400, 409 and 422 messages unchanged in one error notification, SHALL omit `id` from payloads, and SHALL keep the create form open with the user's edits after a failed create.

#### Scenario: A 422 is shown as returned
- **WHEN** Core answers 422 for either record
- **THEN** that message is shown in the error notification and the form keeps the user's edits

#### Scenario: Failed create shows one error
- **WHEN** a valid form is submitted and Core rejects either write
- **THEN** exactly one notification shows Core's unchanged error details and the create form remains open with the entered values

### Requirement: Assignments need no admin-backend call
The system SHALL read and write assignments only through DIAL Core and SHALL NOT call the admin backend
or Core's config-file population for them.

#### Scenario: No admin-backend request
- **WHEN** a user lists, opens, saves, or deletes an assignment
- **THEN** no request is made to the admin backend

### Requirement: Assignment create modal presents Details and Subjects as steps
The policy assignment create modal SHALL present two steps through `Steps`: **Properties** and **Deployments**. The Properties step footer SHALL offer Cancel and Next, with Next unavailable while the step is invalid. The Deployments step footer SHALL offer Back, Cancel and Finish labelled **Create**. Success notification and navigation to the created assignment SHALL be unchanged.

#### Scenario: Both steps are visible
- **WHEN** a user opens the create modal
- **THEN** the Properties and Deployments steps are shown with Properties current

#### Scenario: Next waits for valid details
- **WHEN** the Properties step is invalid
- **THEN** Next is unavailable and the Deployments step cannot be selected in the indicator

#### Scenario: Locked cost object survives the step change
- **WHEN** the modal was opened inside the `team-a` folder and the user moves to Deployments and back
- **THEN** Cost object still shows `team-a` and cannot be changed

### Requirement: Assignment list is a flat grid with a cost-object column

The system SHALL render the assignment list as the Platform tab's flat grid: every assignment is one row and shows
its cost object in the **Cost object** column. Every assignment has a cost object, so the Cost object cell SHALL never be
empty. The list SHALL NOT render cost-object folders as rows or tree nodes, and SHALL NOT offer create-folder,
rename-folder, move-to-folder or delete-folder.

#### Scenario: Entries are rows with their cost object
- **WHEN** Core holds `team-a/grant-1`
- **THEN** one row `grant-1` is shown with `team-a` in its Cost object cell

#### Scenario: Read-only admin sees no mutating actions
- **WHEN** a read-only admin opens the assignment list
- **THEN** no create, delete, or duplicate action is offered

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

### Requirement: Writes to the pair are ordered and compensated
The system SHALL create the policy before its assignment and, if the assignment write fails, delete the policy just created and report the assignment's error. The system SHALL delete the assignment before its policy. An update SHALL write only the record whose fields changed, each with the ETag it was loaded with.

#### Scenario: Failed assignment write removes the policy
- **WHEN** the policy write succeeds and the assignment write fails
- **THEN** the policy is deleted and one error notification shows Core's message

#### Scenario: Delete order
- **WHEN** a user deletes an assignment
- **THEN** the assignment is deleted first and the policy second

#### Scenario: Subject edit leaves the policy untouched
- **WHEN** a user changes only the subject and saves
- **THEN** only the assignment is written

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

### Requirement: Limit control edits one amount per window
The Limit control SHALL be a list of rows, each a window select (**Per month**, **Per day**), an amount input with the placeholder "Enter {monthly|daily} limit" and a read-only suffix `$/{month|day}`. One row SHALL be present from the start, preselected to month; every later row SHALL have a remove action; each window SHALL be selectable in only one row; "+ Add limit" SHALL show only while a window is unused.

#### Scenario: Default row
- **WHEN** the modal opens
- **THEN** one row is shown with window month and no remove action

#### Scenario: Windows are not repeated
- **WHEN** the month window is used by one row
- **THEN** the select of another row does not offer month

#### Scenario: Add disappears when windows run out
- **WHEN** both windows are in use
- **THEN** "+ Add limit" is not shown

#### Scenario: Amount must be positive
- **WHEN** a row's amount is empty or not greater than 0
- **THEN** an inline error is shown and Next is unavailable

#### Scenario: Limits map to the cost object
- **WHEN** a user saves a month row of `200` and a day row of `10`
- **THEN** the policy `cost` is `{ month: 200, day: 10 }`

### Requirement: Subject component chooses everyone or specified users
The Subject component SHALL show two radio buttons in a column: **Everyone signed in** (default) and **Specified users**. Everyone SHALL be stored as the rule `{source: sub, function: TRUE}`. Specified users SHALL show a claim select (**Email**, **Role**, **Custom claim**), an input with the placeholder "Enter {emails|roles} comma separated" and an **Add** button; Add SHALL split on commas, trim, drop empty parts and duplicates, and list the values in the "Assigned to" block as removable tags.

#### Scenario: Default subject
- **WHEN** the modal opens
- **THEN** Everyone signed in is selected and no claim controls are shown

#### Scenario: Emails are parsed
- **WHEN** a user selects Email, enters `a@x.com, b@x.com` and selects Add
- **THEN** two tags are listed in the Emails row of the "Assigned to" block and the input is cleared

#### Scenario: Custom claim shows name and value
- **WHEN** a user adds name `dept` and value `eng`
- **THEN** a tag `dept = eng` is listed in the Claims row

#### Scenario: Subject rules sent to Core
- **WHEN** emails `a@x.com` and role `admin` are added
- **THEN** the assignment `subject` holds a rule on source `email` and a rule on source `roles`, each with function `EQUAL` and its targets

#### Scenario: Custom claim takes a name and a value
- **WHEN** Custom claim is selected
- **THEN** two inputs, Enter name and Enter value, replace the single input

#### Scenario: Empty specified users is invalid
- **WHEN** Specified users is selected and nothing is added
- **THEN** Next is unavailable

### Requirement: Assigned values are grouped by type in an "Assigned to" block
When Specified users is selected and a value is added, the Subject component SHALL show an "Assigned to" block instead of an "Added:" label. Its title SHALL read "Assigned to". Its body SHALL have one row per type that has values, in the order **Emails**, **Roles**, **Claims**: the type label, then that type's removable tags, wrapping when needed. A claim tag SHALL read `name = value`. Its footer SHALL show a borderless **Clear all** button with a trash icon.

#### Scenario: Rows appear only for types with values
- **WHEN** one email and one custom claim `dept = eng` are added
- **THEN** the block shows an Emails row and a Claims row and no Roles row

#### Scenario: Block hidden while nothing is added
- **WHEN** Specified users is selected and nothing is added
- **THEN** no "Assigned to" block and no Clear all button are shown

#### Scenario: Remove one tag
- **WHEN** a user removes the tag `a@x.com` with its remove button
- **THEN** only that tag is removed, and a row whose last tag was removed disappears

#### Scenario: Clear all
- **WHEN** a user selects Clear all
- **THEN** every tag is removed, the block disappears, Specified users stays selected and the "add at least one" error follows the control's normal validation

#### Scenario: Read-only administrator
- **WHEN** the signed-in administrator is read-only
- **THEN** the tags show no remove button and Clear all is not shown

#### Scenario: Long value
- **WHEN** a tag value is longer than its row
- **THEN** the tag wraps within the row and its full text stays reachable

### Requirement: The "Assigned to" block follows the control's layout
The "Assigned to" block SHALL have the width of the claim inputs row (the full width where the control fills its container), a secondary-stroke border and a transparent background. Its title, body and footer SHALL be separated by the standard block gap, the Clear all button SHALL sit at the start of the footer, and the type labels SHALL share one column width so the tags of all rows align.

#### Scenario: Aligned rows
- **WHEN** the block shows Emails and Claims rows
- **THEN** the tags of both rows start at the same horizontal position

#### Scenario: Clear all at the bottom
- **WHEN** the block is shown
- **THEN** Clear all is the last element of the block, below the rows, and has no border

#### Scenario: Full-width container
- **WHEN** the control is shown in the create modal, which supplies its own width
- **THEN** the block fills the same width as the claim inputs

### Requirement: Subject component validates what it adds
The Subject component SHALL refuse invalid input instead of adding it: every email SHALL match an email format, every value SHALL be at most 256 characters without control characters, and a custom claim name SHALL meet the same limits and not be `email`, `roles` or `sub` after trimming (case-sensitive). Add SHALL stay disabled while any entered value or the name is invalid, and a message SHALL appear under the input once it has content. The rules apply wherever the component is used.

#### Scenario: Invalid email
- **WHEN** a user selects Email and enters `a@x.com, not-an-email`
- **THEN** the values input is marked invalid with a message, Add is disabled and nothing is added

#### Scenario: Reserved claim name
- **WHEN** a user selects Custom claim and enters `roles` as the name
- **THEN** the name input is marked invalid, "Email, role and everyone have their own types. Use a different claim name." appears under it and Add is disabled

#### Scenario: Reserved name in another case
- **WHEN** a user enters `Email` as the claim name and a valid value
- **THEN** it is accepted and the tag reads `Email = <value>`

#### Scenario: Value too long
- **WHEN** a value is longer than 256 characters
- **THEN** the values input is marked invalid and Add is disabled

#### Scenario: Roles accept free text
- **WHEN** a user selects Role and enters `admin, analyst`
- **THEN** both values are added with no email check

### Requirement: Deployments step chooses all models or a selection
The Deployments step SHALL show three radio buttons, **All models** (default), **Specific models** and **Inference package**. All models SHALL show an info banner "All {N} models are permitted for use." and store `object` as `"*"`. Specific models SHALL show a 475px-high grid with one Name column, each row an avatar and a checkbox, and store `object` as the checked names. Inference package SHALL show the stored packages as a single-select grid like the models grid, with a radio and avatar in the Name column and a Description column, and store `object` as the string `"@<name>"` of the selected package. Packages SHALL be read from Core's package records.

#### Scenario: All models banner
- **WHEN** the step opens with 506 models available
- **THEN** the banner reads "All 506 models are permitted for use." and the stored object is `"*"`

#### Scenario: Multi-select
- **WHEN** a user checks two rows
- **THEN** both stay checked, and the policy `object` lists exactly those two names

#### Scenario: Selection required
- **WHEN** Specific models is selected and no row is checked
- **THEN** Create is unavailable

#### Scenario: Package list
- **WHEN** a user selects Inference package and Core holds the packages `engineering` and `learning`
- **THEN** both are listed and none is selected

#### Scenario: Package stored as a reference
- **WHEN** a user selects `engineering` and creates the assignment
- **THEN** the policy `object` is the string `"@engineering"`

#### Scenario: Package required
- **WHEN** Inference package is selected and no package is selected
- **THEN** Create is unavailable

#### Scenario: No packages exist
- **WHEN** Core holds no package
- **THEN** the Inference package option shows an empty state and Create is unavailable while it is selected

### Requirement: Detail view shows the assignment as sections
The detail view SHALL show, in order: **Cost object** (editable, except for an attached cap), **Quantity** and **Kind** (read-only), **Attached to** (read-only, only for an attached cap), **Limit** and **Subject** (the create-modal controls), **Deployments**, **Sharing** and **Properties** (**Source**, **Ticket**, **Description**, **Expires at**), with the shared header's save, discard and delete, and without tabs or a JSON editor toggle.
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

### Requirement: Detail view lists deployments and edits them in a popup
For All models the Deployments section SHALL show the all-models banner. For Specific models it SHALL show a list of the selected models with avatars (not a grid). For Inference package it SHALL show the package name and description. A **+ Add models** button for Specific models, or an equivalent change action for a package, SHALL open a popup with the three radio buttons, the matching picker pre-selected with the current value, and **Cancel** and **Save**. Save SHALL replace the value and raise the pending-changes state; Cancel SHALL leave it unchanged.

#### Scenario: Selected models are listed
- **WHEN** the assignment covers models `m1` and `m2`
- **THEN** both are listed with avatars

#### Scenario: Popup is pre-checked
- **WHEN** a user selects + Add models
- **THEN** `m1` and `m2` are checked in the grid

#### Scenario: Cancel discards popup changes
- **WHEN** a user changes the checks and selects Cancel
- **THEN** the list is unchanged

#### Scenario: Package reference is shown as a package
- **WHEN** a stored policy has `object` `"@engineering"`
- **THEN** the Deployments section shows the package `engineering` and not a model of that name

#### Scenario: Switching the option in the popup
- **WHEN** a user switches from Specific models to Inference package and saves with `learning` selected
- **THEN** the pending value is `"@learning"`

### Requirement: A stored object the control cannot express is kept untouched
When a stored policy `object` is a list that holds a package reference together with other names, or holds more than one package reference, the Deployments section SHALL show its entries read-only with a notice that it cannot be edited here, SHALL NOT offer the change action, and SHALL write the stored `object` back unchanged when other fields of the assignment are saved.

#### Scenario: Mixed list is read-only
- **WHEN** the policy `object` is `["@engineering", "gpt-6-luna"]`
- **THEN** both entries are listed read-only with the notice and no change action

#### Scenario: Other edits keep the stored object
- **WHEN** a user changes a limit on that assignment and saves
- **THEN** the policy is written with `object` `["@engineering", "gpt-6-luna"]` as stored

#### Scenario: A missing package
- **WHEN** a stored `object` names a package that Core no longer holds
- **THEN** the section shows the name with a warning marker and keeps the value on save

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
