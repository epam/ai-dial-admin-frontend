## MODIFIED Requirements

### Requirement: Roles card lists roles and holders
The roles card SHALL list the roles returned by `GET …/roles` in core's order, each with its description, and under each role the Subject control showing that role's holders from `GET …/role-assignments`. Roles present only in assignments SHALL follow returned roles. A role's holders SHALL be classified by their subjects alone, with no configuration: `TRUE` on `sub` with no targets is **Everyone signed in**; `EQUAL` on `email`, on `roles` or on any other source are the **Emails**, **Roles** and **Claims** assigned to the role, one tag per target. A role with no assignments SHALL show an empty specified selection. A role that has an Everyone assignment SHALL show Everyone signed in, whatever else is stored for it. A role that has no Everyone assignment and a subject that is neither `EQUAL` with targets nor Everyone SHALL show the stored subjects read-only. A `403` from either call SHALL hide the card.

#### Scenario: Configured role appears without a panel change
- **WHEN** Core returns a role named `files-reader` after the built-in four
- **THEN** the section shows `files-reader` after `member`

#### Scenario: Assignment to a role not returned in roles
- **WHEN** an assignment refers to a role not returned in the roles list
- **THEN** that role appears after the returned roles with its assignments

#### Scenario: Person and custom claim chips
- **WHEN** a role has email `carol@acme.com`, role `admin`, and claim `department = risk`
- **THEN** specified users shows each value in its respective Emails, Roles, or Claims row

#### Scenario: Former group assignment
- **WHEN** an assignment is `EQUAL` on `groups` with target `us-risk-analysts`
- **THEN** it is a removable Claims tag `groups = us-risk-analysts`

#### Scenario: Email-like value on another claim
- **WHEN** an assignment is `EQUAL` on `upn` with target `carol@acme.com`
- **THEN** it is a Claims tag `upn = carol@acme.com`, not an Emails tag

#### Scenario: Multiple targets
- **WHEN** an assignment is `EQUAL` on `department` with targets `risk` and `legal`
- **THEN** the Claims row shows two tags, `department = risk` and `department = legal`

#### Scenario: Role without assignments
- **WHEN** a role has no assignments
- **THEN** specified users is selected, no Assigned to block appears, and the role displays a red NO ONE badge

#### Scenario: Everyone with other assignments
- **WHEN** a role has an Everyone assignment and an email assignment
- **THEN** everyone signed in is selected, an EVERYONE badge appears, and no Assigned to block appears

#### Scenario: Unrecognised subject
- **WHEN** a role has only an assignment `TRUE` on `tenant`
- **THEN** it shows `tenant TRUE` read-only, without subject radios or a misleading status badge

#### Scenario: Card hidden on 403
- **WHEN** either roles or role-assignments call answers 403
- **THEN** the roles section is not shown

#### Scenario: Read-only caller
- **WHEN** the caller cannot write role assignments at the unit
- **THEN** radios and inputs are disabled, no tag has a remove button, and Clear all is not shown

### Requirement: Role edits are a draft saved with Save and Discard
Changing a role's mode, adding or removing a tag, or Clear all SHALL change a local draft only. The page SHALL show Save and Discard (`ChangedEntityButtons`) while the draft differs from the stored assignments. Save SHALL write each role as its target set of assignments: empty Specified as none, Everyone as the single assignment `TRUE` on `sub`, Specified with values as one `EQUAL` assignment per claim source with its values as `targets`. It SHALL compare that set with the stored assignments of the role by source, function and values, `POST` (`roleName` and a `claimsPredicate` subject with `source`, `function`, `targets`) each assignment that is new or whose values changed, and `DELETE` each stored assignment that is no longer wanted or whose values changed, sequentially, then reload the assignments from core. A role set to Everyone SHALL delete all its other stored assignments. Discard SHALL restore the stored assignments. Selecting another folder SHALL discard the draft without a prompt.

#### Scenario: Add a holder
- **WHEN** the user adds `department = risk` to `editor`
- **THEN** the tag, Save and Discard appear and no request is sent to Core

#### Scenario: Save sends only the difference
- **WHEN** a draft adds one source and removes another, and the user saves
- **THEN** one POST and one DELETE are sent and the reloaded assignments appear

#### Scenario: Changed values of one source
- **WHEN** stored email target `a@x.com` gains `b@x.com` and the user saves
- **THEN** the old assignment is deleted and a replacement containing both targets is created

#### Scenario: Everyone replaces the rest
- **WHEN** a role holds email and role assignments, the user selects everyone and saves
- **THEN** a `TRUE` on `sub` assignment is created and the existing assignments are deleted

#### Scenario: Nobody clears the role
- **WHEN** a role holds assignments, the user selects specified users with no values, and saves
- **THEN** every stored assignment of the role is deleted and none is created

#### Scenario: Clear all
- **WHEN** the user clears all assigned values and saves
- **THEN** every stored assignment of that role is deleted, no other role changes, and the role reloads with no one assigned

#### Scenario: Specified with nothing added
- **WHEN** the user selects specified users without adding values
- **THEN** it stays selected, no error blocks saving, and its desired assignment set is empty

#### Scenario: Empty baseline remains unchanged
- **WHEN** a role has no stored assignments and its empty specified selection remains unchanged
- **THEN** Save and Discard do not appear and no assignment request is made

#### Scenario: Partial failure
- **WHEN** a POST succeeds and the following DELETE fails
- **THEN** sending stops, assignments are reloaded, and Core's error message appears in a notification

#### Scenario: Discard
- **WHEN** the user clicks Discard
- **THEN** stored assignments are shown and Save and Discard disappear

#### Scenario: Selection change drops the draft
- **WHEN** a user with a changed draft selects another folder
- **THEN** the draft is dropped without a prompt

#### Scenario: Invalid holder blocks Save
- **WHEN** an entered holder value or custom claim name is blank, longer than 256 characters, or reserved
- **THEN** it is refused, does not enter the draft, and Save stays disabled

### Requirement: Role holders are edited with the Subject control
Each role SHALL use the shared subject control with exactly “Grant to everyone signed in” and “Grant to specified users”, in that order. Empty specified selection SHALL represent no one. Claim types, assigned values, validation, tag format, independent role state, and the absence of holder-kind icons SHALL be retained. Other uses of the shared control SHALL keep their existing choices and validation.

#### Scenario: Three choices
- **WHEN** a writable role is shown, replacing the former three-choice control
- **THEN** only the everyone and specified radio choices are shown with the stated labels and there is no separate Nobody choice

#### Scenario: Roles are independent
- **WHEN** the user adds an email to `editor`
- **THEN** the `admin` and `viewer` sections are unchanged

#### Scenario: Control validation applies
- **WHEN** the user adds the claim name `sub`
- **THEN** the reserved-name message is shown and Add is disabled

#### Scenario: Other subject controls retain their semantics
- **WHEN** the control is used in policy assignment creation
- **THEN** its existing labels and requirement for nonempty specified subjects remain unchanged

### Requirement: New unit
The page SHALL offer **Add unit** with a plus icon in its existing header action under the existing authorization rules. The dialog SHALL show the parent, accept `name` and optional `displayName`, and POST to Core `/v1/org-units/public[/…]`. Existing parent/depth restrictions, name validation, field errors, and creation success behavior SHALL remain as specified below.

The action SHALL be disabled with “Units can only be created at the top of the shared space or in another unit.” for a plain folder not directly under `public`, and with “Units can be at most 4 levels deep.” for a level-4 unit. The dialog SHALL disable confirmation for invalid names: `: ; , = / \ { } % & "`, control or bidirectional-override characters, leading or trailing `.`, reserved names `roles`, `role-assignments`, `rate` case-insensitively, or more than 255 UTF-8 bytes. Surrounding whitespace SHALL be trimmed. Errors appear only after typing, listing forbidden characters. Core 400 SHALL show “Unit names can't contain these characters.” for invalid characters, a leading `.`, or a trailing space or `.`, and `"<name>" is reserved. Choose another name.` for reserved names. Core 409 SHALL show `<parent> already has a unit named <name>.` for a sibling unit, or `<parent> already has a folder named <name>. Choose another name.` for an existing folder or item. Successful creation SHALL reload units, expand the parent, select the unit, and show the existing success notification.

#### Scenario: Create under a unit
- **WHEN** a unit is selected and the user submits `US Risk`
- **THEN** a POST to the unit path is sent with `{"name": "US Risk"}` and the new unit is selected

#### Scenario: Create at the top of the shared space
- **WHEN** `public/` is selected and the user submits a name
- **THEN** a POST to `/v1/org-units/public` is sent

#### Scenario: Disabled inside a plain folder
- **WHEN** `public/Handbook/models/` under no unit is selected
- **THEN** Add unit is disabled and its tooltip explains the allowed parents

#### Scenario: Disabled at the deepest level
- **WHEN** a level-4 unit is selected
- **THEN** Add unit is disabled and its tooltip explains the depth limit

#### Scenario: Name already used by a folder
- **WHEN** Core answers 409 for an existing folder named `Policies`
- **THEN** the name field identifies the existing folder and the dialog stays open

#### Scenario: Reserved name
- **WHEN** the user submits `roles`
- **THEN** the name field shows that the name is reserved

#### Scenario: Forbidden character in the name
- **WHEN** the user types `R&D`
- **THEN** the error lists `&`, confirmation is disabled, and nothing is sent

#### Scenario: Several forbidden characters
- **WHEN** the user types `A:B=C`
- **THEN** the error lists `:` and `=`

#### Scenario: Leading or trailing dot
- **WHEN** the user types `.hidden` or `Archive.`
- **THEN** the name field shows an error and confirmation is disabled

#### Scenario: Reserved name is caught before sending
- **WHEN** the user types `Roles`
- **THEN** the name field shows the reserved-name error and nothing is sent

#### Scenario: Name too long
- **WHEN** the name exceeds 255 UTF-8 bytes
- **THEN** the name field shows an error and confirmation is disabled

#### Scenario: Surrounding whitespace is trimmed
- **WHEN** the user types `  US Risk  `
- **THEN** no error is shown and `{"name": "US Risk"}` is sent

#### Scenario: No error before typing
- **WHEN** the dialog opens with an empty name
- **THEN** no name error is shown and confirmation is disabled

### Requirement: Remove unit
**Delete** with a trash icon SHALL open one dialog listing the unit and its sub-units, and on confirm SHALL call
`DELETE /v1/org-units/public/<unit>?recursive=true`. On 409 the dialog SHALL first delete any blocking
`.dial_folder` markers in the files tree and retry; if other content still blocks, the dialog SHALL stay open
and list the blocking item names, with a Close-only footer. The panel SHALL NOT delete other content. On success the units SHALL be
reloaded and the nearest surviving ancestor selected. Existing authorization and read-only restrictions SHALL remain unchanged.

#### Scenario: Remove with sub-units
- **WHEN** the unit has two sub-units and the user confirms Delete
- **THEN** the dialog listed both sub-units and one recursive DELETE was sent

#### Scenario: Unit still holds content
- **WHEN** core answers 409 naming `Reports/q3.xlsx`
- **THEN** the dialog stays open listing `q3.xlsx` and its footer offers only Close

#### Scenario: Unit holds only folder markers
- **WHEN** core answers 409 naming only files-tree `.dial_folder` markers
- **THEN** the markers are deleted and the removal is retried without showing a block

#### Scenario: Delete action presentation
- **WHEN** an authorized user views a unit's actions
- **THEN** the destructive action is labelled Delete and includes a trash icon

## ADDED Requirements

### Requirement: Roles display status badges
The Roles heading SHALL use uppercase, semi-tiny, secondary styling. Each role SHALL use a capitalized display title without changing its underlying name, followed by a badge, and SHALL have no individual background or rounded card. The badge SHALL reflect the current draft: green EVERYONE, red NO ONE for empty specified, or blue `{n} ASSIGNED` counting all selected claim values.

#### Scenario: Everyone badge
- **WHEN** a role is set to everyone signed in
- **THEN** its title is followed by a green EVERYONE badge

#### Scenario: Empty specified badge
- **WHEN** a role is set to specified users with no values
- **THEN** its title is followed by a red NO ONE badge

#### Scenario: All claim values are counted
- **WHEN** a role has one email, one role, and two custom-claim values
- **THEN** its title is followed by a blue 4 ASSIGNED badge

#### Scenario: Draft and discard update the badge
- **WHEN** the user changes role subjects or discards the draft
- **THEN** the badge immediately reflects the displayed subject state
