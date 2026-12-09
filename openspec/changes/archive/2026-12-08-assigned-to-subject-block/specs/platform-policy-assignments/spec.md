# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
