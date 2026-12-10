# application-publication-resource-dependencies Specification

## Purpose

The `Resource Dependencies` tab of an application publication: the declared dependencies shown read-only to the reviewer, and the Admin consent block bound to the copy of the application under review.

## Requirements
### Requirement: Resource Dependencies tab on application publications
The application publication detail view SHALL show a `Resource Dependencies` tab after `Parameters` and before
`Permissions`. The tab SHALL show the Admin consent block and the declared requests grid of the application
under review, for any publication that carries an application resource. It SHALL NOT appear on publications of
other kinds.

The grid SHALL be read-only on this view: no `Add dependency` control and no Edit, Duplicate or Remove action,
because a publication is approved or rejected as submitted. The grid, its columns, the empty state and the
count header SHALL otherwise be as on `Assets ▸ Applications`. Delegated links SHALL NOT be shown and SHALL NOT
count toward consent, as on that surface.

#### Scenario: Tab is present on an application publication
- **WHEN** an administrator opens an application publication
- **THEN** the tab list reads `Properties`, `Parameters`, `Resource Dependencies`, `Permissions`, `Files`

#### Scenario: Other publication kinds are unchanged
- **WHEN** an administrator opens a file, prompt, toolset, conversation, skill or project publication
- **THEN** no `Resource Dependencies` tab is present

#### Scenario: Declaration is shown read-only
- **WHEN** the reviewed application declares a star and one `files/public/docs/` entry
- **THEN** the grid lists both rows with their rights and required state, and no control to add, edit, duplicate
  or remove an entry is present

#### Scenario: Application without a declaration
- **WHEN** the reviewed application declares no dependencies
- **THEN** the grid shows its empty state, Admin consent shows `Not approved` and offers no button

### Requirement: Admin consent of the publication's review copy
On the publication's `Resource Dependencies` tab the Admin consent block SHALL read, approve and revoke the
consent of the publication's **review copy** of the application, through Core's admin-consent endpoint for that
copy, and SHALL otherwise behave as specified by `application-resource-dependencies`: the state matrix,
`Last approved by` / `Last approved at`, the `Approved resources` list, the approve, re-approve and revoke
confirmations (the star warning included), the status refresh after every action, and the live-region
announcement. The block SHALL use the declaration as it is on the review copy now, not a stale copy from when the
view was opened, when it asks Core to approve.

An approval given on the review copy SHALL be shown, on the published application's `Resource Dependencies` tab
after the publication is approved, as the application's own approval; the system SHALL NOT request a second
approval for it. The block SHALL address the same copy of the application that the view shows: the review copy while
the publication is pending, the published application once it is approved, and, once it is rejected, the author's
source application, which Core does not let an administrator approve, so the tab shows the standard no-data state.

When Core refuses to read the consent status (403 for a non-administrator, 404 for a Core without the feature or
for a copy that no longer exists), the tab SHALL render the standard no-data state, as on `Assets ▸ Applications`.

#### Scenario: Approving the review copy
- **WHEN** an administrator opens a pending application publication whose copy declares a star, presses
  `Approve` and confirms
- **THEN** a grant is sent for the publication's review copy, a success notification is shown and Status becomes
  `Approved`

#### Scenario: Approval survives publication
- **WHEN** an administrator approves the review copy and then approves the publication
- **THEN** the published application's `Resource Dependencies` tab shows Status `Approved` with the same
  approver and time

#### Scenario: Revoke on the review copy
- **WHEN** an administrator revokes an approved review copy
- **THEN** a withdraw is sent for the review copy and Status becomes `Not approved`

#### Scenario: Copy changed since it was read
- **WHEN** Core answers `409` to the grant because the review copy's list changed after it was read
- **THEN** an error notification shows Core's message, the status is re-read and the grid shows the current list

#### Scenario: Non-administrator
- **WHEN** Core answers the status read with 403
- **THEN** the tab shows the standard no-data state and neither the grid nor the consent block

#### Scenario: Publication switched to another source
- **WHEN** a publication's source application is replaced and its review copy starts without an approval
- **THEN** the block shows `Not approved` for the new copy and offers `Approve`

#### Scenario: Approved publication
- **WHEN** an administrator opens an already approved publication
- **THEN** the tab shows the consent state of the published application

#### Scenario: Rejected publication
- **WHEN** an administrator opens a rejected publication
- **THEN** the tab shows the standard no-data state, because the author's source application cannot be approved

#### Scenario: Unreadable copy
- **WHEN** the application the view addresses no longer exists and Core answers 404
- **THEN** the tab shows the standard no-data state
