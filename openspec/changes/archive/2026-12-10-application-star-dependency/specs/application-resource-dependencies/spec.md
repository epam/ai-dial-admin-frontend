## ADDED Requirements

### Requirement: Star dependency entry
A declaration SHALL be able to hold one **star** entry: a dependency whose `Target path` is exactly `*`, which
stands for everything the calling user can reach, with that user's own rights at the moment of each access,
limited to the entry's `Access`. The editor SHALL accept `*` as the whole value of `Target path` in the add and
edit modal, and the star SHALL follow the rules below instead of the path rules:

- A declaration SHALL hold at most one star. While one exists, `*` SHALL be rejected as the path of any other
  entry with a message that a declaration holds one star only, and the row's Duplicate action SHALL NOT be offered
  on the star.
- `Write` SHALL be accepted together with `*`; no "Write is not allowed" error SHALL be shown for it, because
  Core limits the star to read on applications and toolsets itself. `Share` is never offered.
- `*` combined with anything else in the path (`*/x`, `files/*`) SHALL keep the wildcard error of the path rules.
- `Required` SHALL default to off, as for every new entry.
- While the path is `*` the modal SHALL show a note that the entry gives the application the data of every
  calling user, with that user's rights, and that it takes effect for a user only once they consent or an
  administrator approves the list.

The star SHALL be stored in the same shape as any other dependency: `{ "kind": "dial.resourceLink", "link_id":
<string>, "target": { "url": "*" }, "access": [<"READ" | "WRITE">...], "required": <boolean> }`. It SHALL be
counted by the 100-entry cap and shown in the grid like any other row, with `*` in `Target Path`, and it SHALL be
part of every consent computation and of the approval list like any other request.

#### Scenario: Star is accepted
- **WHEN** a user enters Link ID `all`, path `*`, Read and Write, Required off in the modal
- **THEN** no path or access error is shown and `Add` is enabled

#### Scenario: Star row in the grid
- **WHEN** a declaration holds the star
- **THEN** its row shows `all`, `*`, both rights and a required state of no, and the header count includes it

#### Scenario: Second star is rejected
- **WHEN** the declaration already holds a star and a user enters path `*` for another entry
- **THEN** the modal shows that a declaration holds one star only and `Add` stays disabled

#### Scenario: Editing the star does not conflict with itself
- **WHEN** a user edits the existing star and keeps path `*`
- **THEN** no one-star error is shown

#### Scenario: Star cannot be duplicated
- **WHEN** a declaration holds the star
- **THEN** the star's row offers Edit and Remove and no Duplicate

#### Scenario: Wildcard inside a path stays rejected
- **WHEN** a user enters path `files/public/*` or `*/x`
- **THEN** the modal shows the wildcard error and `Add` stays disabled

#### Scenario: Write on the star is accepted
- **WHEN** a user selects `Write` with path `*`
- **THEN** no error is shown next to `Access`

#### Scenario: Star persistence shape
- **WHEN** a user adds the star with Read and Write, Required off, and saves
- **THEN** the saved array contains `{ "kind": "dial.resourceLink", "link_id": <id>, "target": { "url": "*" }, "access": ["READ","WRITE"], "required": false }`

#### Scenario: Star note in the modal
- **WHEN** the path is `*`
- **THEN** the modal shows the note about every calling user's data, and it disappears when the path changes

## MODIFIED Requirements

### Requirement: Dependency validation mirrors Core
The UI SHALL validate a dependency with the same rules Core applies at write time and SHALL show the
first failing rule next to the offending field:

- `Link ID` is required (after trimming) and unique among the declaration's dependencies
  (case-sensitive; the row being edited is excluded).
- `Target path` is required (after trimming). A path that is exactly `*` is the star and SHALL follow
  "Star dependency entry" instead of the rules in this item. After removing one trailing `/` and decoding each
  segment (an undecodable segment is kept as is), the first segment SHALL be one of `files`, `prompts`,
  `conversations`, `applications`, `toolsets`, `skills`; a first segment of `users` SHALL be rejected
  with a message pointing to the `{current-user}` form; a path with only the type segment SHALL be
  rejected; `{current-user}` SHALL be accepted only as the second segment; no segment after the first
  may be empty, contain `*`, or equal `.` or `..`.
- At least one access right is present, and `SHARE` is never offered.
- `Write` is not a valid right on a target whose decoded first segment is `applications` or `toolsets`.
  The modal SHALL show the error next to `Access`, naming the type, and SHALL keep `Write` selectable
  and selected. The error SHALL appear or clear as either the path or the access changes. This rule does
  not apply to the star.

Core remains authoritative: a validation error returned by Core on Save SHALL be reported through the
normal save error notification.

#### Scenario: Both documented examples are accepted
- **WHEN** a user enters path `skills/{current-user}/` and, separately, `files/public/folder/`
- **THEN** each is accepted as valid

#### Scenario: Unknown root is rejected
- **WHEN** a user enters path `models/public/x`
- **THEN** the modal shows an error naming the allowed type roots and `Add` stays disabled

#### Scenario: Concrete personal path is rejected
- **WHEN** a user enters path `users/abc/files/x`
- **THEN** the modal shows an error telling the user to declare personal targets as
  `{type}/{current-user}/…`

#### Scenario: Bare type root is rejected
- **WHEN** a user enters path `files/` or `files/public` (a bucket with nothing after it)
- **THEN** the modal shows an error that a folder or resource within a bucket is required
- **AND** `files/public/` is accepted

#### Scenario: Empty segment is rejected
- **WHEN** a user enters path `files/public//x`, or one ending in `//`
- **THEN** the modal shows an error that the path must not contain empty segments

#### Scenario: Placeholder in the wrong position is rejected
- **WHEN** a user enters path `files/public/{current-user}/`
- **THEN** the modal shows an error that the placeholder is valid only as the second segment

#### Scenario: Wildcards and relative segments are rejected
- **WHEN** a user enters path `files/public/*` or `files/public/../x`
- **THEN** the modal shows the corresponding error and `Add` stays disabled

#### Scenario: Encoded relative segment is rejected
- **WHEN** a user enters path `files/public/%2e%2e/x`
- **THEN** the modal rejects it as a relative segment

#### Scenario: Duplicate Link ID is rejected on create
- **WHEN** a user enters a Link ID that another dependency already uses
- **THEN** the modal shows a uniqueness error and `Add` stays disabled

#### Scenario: Editing a row does not conflict with itself
- **WHEN** a user edits a row without changing its Link ID
- **THEN** no uniqueness error is shown

#### Scenario: Write on an applications or toolsets target is rejected
- **WHEN** a user enters path `applications/public/x/` and, separately, `toolsets/public/x/`, and
  selects `Write`
- **THEN** the modal shows an error next to `Access` saying Write is not allowed on that type, and
  `Add` stays disabled
- **AND** `Write` remains selected and selectable

#### Scenario: Write error follows the path
- **WHEN** a user selects `Write` with path `applications/public/x/`, then changes the path to
  `files/public/x/`
- **THEN** the error disappears and `Add` becomes enabled

#### Scenario: Read on an applications or toolsets target is accepted
- **WHEN** a user enters path `applications/public/x/` with only `Read` selected
- **THEN** the dependency is accepted as valid

#### Scenario: Encoded applications root is rejected for Write
- **WHEN** a user selects `Write` with path `%61pplications/public/x/`
- **THEN** the modal shows the same error as for `applications/public/x/`

### Requirement: Approve and re-approve confirmation
Pressing `Approve` or `Re-Approve` SHALL open a confirmation with the header "Approve declared resources
dependencies?", which SHALL be fully visible without hover, wrapping when needed, the text "The application
will act on the calling user's behalf for the declared
targets, for every user whose own reach covers them. The approval covers exactly the saved declaration
below - any change to it requires re-approval.", the list of the **saved** targets (with rights), and
`Cancel` / `Approve` buttons. When the saved declaration holds the star, the confirmation SHALL also show, in
the error text colour, a warning that the star gives the application the data of every user who calls it, with
that user's rights and an administrator's included, and that the approval covers all users. Confirming SHALL call
Core's grant endpoint, then re-fetch status. Cancelling SHALL change nothing. A failure SHALL be reported through
a notification carrying Core's message and SHALL leave the dialog's trigger usable.

#### Scenario: Dialog lists the saved declaration
- **WHEN** a user opens the approve dialog
- **THEN** it lists every saved dependency's path, one per line, and not unsaved ones

#### Scenario: Confirming approves
- **WHEN** a user confirms
- **THEN** a grant request is sent for the application, a success notification is shown, and Status
  becomes `Approved`

#### Scenario: Cancelling approves nothing
- **WHEN** a user cancels
- **THEN** no request is sent

#### Scenario: Core rejects the approval
- **WHEN** Core answers the grant with an error
- **THEN** an error notification shows Core's message and the status is re-read

#### Scenario: Star warning is shown
- **WHEN** a user opens the approve dialog for a saved declaration that holds the star
- **THEN** the dialog lists `*` with its rights and shows the warning about every calling user's data

#### Scenario: No star, no warning
- **WHEN** the saved declaration holds no star
- **THEN** the dialog shows no star warning

#### Scenario: Warning follows the saved declaration
- **WHEN** a user has added the star but not saved it
- **THEN** Approve is disabled as for any unsaved change, and no dialog can be opened with the star warning
