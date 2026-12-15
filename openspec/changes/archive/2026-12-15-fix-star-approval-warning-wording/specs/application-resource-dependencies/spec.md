# Spec Delta

## MODIFIED Requirements

### Requirement: Approve and re-approve confirmation
Pressing `Approve` or `Re-Approve` SHALL open a confirmation with the header "Approve declared resources
dependencies?", which SHALL be fully visible without hover, wrapping when needed, the text "The application
will act on the calling user's behalf for the declared
targets, for every user whose own reach covers them. The approval covers exactly the saved declaration
below - any change to it requires re-approval.", the list of the **saved** targets (with rights), and
`Cancel` / `Approve` buttons. When the saved declaration holds the star, the confirmation SHALL also show, in
the error text colour, a warning that the star gives the application the data of every user who calls it, within
the declared access, with that user's rights and an administrator's included, and that the approval covers all
users. The warning SHALL NOT assert a right absent from the saved star declaration. Confirming SHALL call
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

#### Scenario: Read-only star warning
- **WHEN** a user opens the approve or re-approve dialog for a saved star with read access only
- **THEN** the dialog lists `* (READ)` and warns about every caller's data within the declared access, without
  saying the application can write that data

#### Scenario: No star, no warning
- **WHEN** the saved declaration holds no star
- **THEN** the dialog shows no star warning

#### Scenario: Warning follows the saved declaration
- **WHEN** a user has added the star but not saved it
- **THEN** Approve is disabled as for any unsaved change, and no dialog can be opened with the star warning
