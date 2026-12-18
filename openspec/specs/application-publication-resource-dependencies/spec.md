# application-publication-resource-dependencies Specification

## Purpose

The `Resource Dependencies` tab of an application publication: the declared dependencies shown read-only to the reviewer, and the Admin consent block bound to the copy of the application under review.

## Requirements
### Requirement: Resource Dependencies tab on application publications
The application publication detail view SHALL show a `Resource Dependencies` tab after `Parameters` and before
`Permissions`. The tab SHALL show the Admin consent block and the declared requests grid of the application
under review, for any publication that carries an application resource. It SHALL NOT appear on publications of
other kinds.

The grid SHALL be read-only on this view: no `Add dependency` control and no Edit, Duplicate or Remove action.
The default star may be appended when the publication is approved, as specified below. The grid, its columns, the empty state and the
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

### Requirement: Default star on application publication

Before Core approves a pending application add, the system SHALL append the default `all` / `*` request to each eligible application declaration, preserving all existing entries and their order. The default SHALL be `{ "kind": "dial.resourceLink", "link_id": "all", "target": { "url": "*" }, "access": ["READ", "WRITE"], "required": false }`. An absent declaration SHALL be treated as empty.

#### Scenario: Publish an application without a declaration
- **WHEN** an administrator publishes an application whose review copy has no dependency declaration
- **THEN** the published application has exactly the default `all` / `*` request and publication success is shown

#### Scenario: Preserve existing dependencies
- **WHEN** an administrator publishes an application with requests and delegated links but neither ID `all` nor a star
- **THEN** the published declaration retains the existing entries in order and has the default star appended

#### Scenario: Existing all ID
- **WHEN** the declaration already contains any entry with link ID `all`
- **THEN** publication does not add or modify a dependency, even if that entry does not target `*`

#### Scenario: Existing star under another ID
- **WHEN** the declaration already contains a request targeting `*` under a different link ID
- **THEN** publication leaves that declaration unchanged

### Requirement: Publication preparation failures and consent

Preparation SHALL respect Core's 100-entry limit and protect concurrent changes. Failures SHALL be reported without falsely reporting publication success. A retry SHALL be safe. Automatic admin-consent failures SHALL prevent publication approval. Unpublish actions and non-application publications SHALL remain unchanged.

#### Scenario: Declaration is full
- **WHEN** the declaration contains 100 entries, none named `all` and no star
- **THEN** publication is not approved and an error notification is shown

#### Scenario: Full declaration already satisfies a skip condition
- **WHEN** the declaration contains 100 entries and already has ID `all` or a star
- **THEN** publication does not add an entry and may proceed through the normal approval flow

#### Scenario: Preparation fails
- **WHEN** reading or saving an eligible review copy fails or a concurrent update conflicts
- **THEN** Core publication approval is not called and an error notification is shown

#### Scenario: Consent grant fails
- **WHEN** Core refuses a grant, including a `403` for insufficient permission or a `409` for a changed list
- **THEN** Core publication approval is not called, an error notification is shown, and the review is refreshed

#### Scenario: Approval fails after preparation
- **WHEN** the star is saved and admin consent is granted to the review copy but Core rejects publication approval
- **THEN** an error notification is shown, the review is refreshed, and retrying does not add a second star
- **AND** the review copy may remain consented because the operations are not atomic

#### Scenario: Existing admin consent
- **WHEN** a default star is appended to a review copy that had admin consent
- **THEN** the system grants consent to the prepared request list before approving publication

#### Scenario: Partial preparation of multiple applications
- **WHEN** preparing or consenting a later application in the publication fails after an earlier review copy was changed or consented
- **THEN** publication approval is not called, the earlier changes may remain, and retrying safely processes the current copies

#### Scenario: Other publication actions
- **WHEN** an administrator approves an unpublish or a non-application publication
- **THEN** no application default dependency is inserted and no automatic admin consent is granted

### Requirement: Automatic admin consent on application publication

Before approving a pending application add, the system SHALL grant admin consent to each prepared review copy's complete current ordered list of resource requests, excluding delegated links, using the publishing user's credentials. It SHALL NOT show an additional consent prompt. Core's grant endpoint SHALL reject a list that no longer matches the review copy. If there are no resource requests, no grant SHALL be sent.

#### Scenario: Default star is automatically approved
- **WHEN** an administrator publishes an application whose review copy has no dependencies
- **THEN** the default star is added and admin consent for its READ and WRITE rights is granted to the review copy before publication approval
- **AND** the published application's resource requests are covered by Core's transferred admin consent
- **AND** no additional consent dialog is shown

#### Scenario: Existing requests and delegated links
- **WHEN** an administrator publishes an application with resource requests and delegated links
- **THEN** the consent grant contains all current requests in declaration order, including the default star if added, and excludes delegated links

#### Scenario: Existing star or all ID
- **WHEN** the application already has a star request or an entry with ID `all`, so preparation does not append a star
- **THEN** the system grants consent for the existing resource requests without modifying their declaration

#### Scenario: Only delegated links and an all ID
- **WHEN** the declaration contains only delegated links and one has ID `all`
- **THEN** no star or consent grant is added, and the publication may proceed

#### Scenario: Multiple applications in one publication
- **WHEN** a pending publication contains multiple application additions
- **THEN** each application review copy with resource requests receives its own consent grant before publication approval

#### Scenario: Personal and deployment consent
- **WHEN** admin consent is granted during application publication
- **THEN** no user's personal consent is created or copied and deployment consent requirements are unchanged
