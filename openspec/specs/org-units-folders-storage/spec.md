# org-units-folders-storage Specification

## Purpose
Unit awareness on the Folders Storage page and the content-page file managers: the shared unit map and ownership lookup, unit lifecycle (create, rename, remove), the roles card with its draft and save behaviour, the rules editor hidden inside units, Move, Rename and Delete disabled on unit folders, and the Units API client contract — created by archiving change `add-org-units-folders-storage`.

## Requirements

### Requirement: Unit map and ownership
The shared org units context SHALL load the units visible to the caller with one recursive `GET
/v1/org-units/public` call, keep them keyed by each unit's `folder`, and expose a status of `loading`,
`ready`, `disabled` or `error`. A folder SHALL be considered inside a unit when a unit's `folder` is a
path prefix of it at a segment boundary; its owner SHALL be the longest such prefix. The panel SHALL
use the `folder` value core returns and SHALL NOT build it. After create, rename or remove the map SHALL be
reloaded.

#### Scenario: Units off
- **WHEN** the units call answers 404
- **THEN** the status is `disabled`, no unit control is shown and the page behaves as before

#### Scenario: Units cannot be loaded
- **WHEN** the units call answers 5xx
- **THEN** the details panel shows "Units can't be loaded right now. Try again." with a retry action and
  does not show folders as plain folders

#### Scenario: Subfolder belongs to its unit
- **WHEN** `public/Acme/Risk/` is a unit and the selected folder is `public/Acme/Risk/models/`
- **THEN** the owner is `public/Acme/Risk/`

#### Scenario: Name prefix is not ownership
- **WHEN** `public/Acme/Risk/` is a unit and the selected folder is `public/Acme/Risk2/`
- **THEN** the folder has no owning unit

#### Scenario: Nearest unit wins
- **WHEN** `public/Acme/` and `public/Acme/Risk/` are units and the selected folder is
  `public/Acme/Risk/models/`
- **THEN** the owner is `public/Acme/Risk/`

### Requirement: Details panel shows rules or roles by ownership
For a selected folder under no unit the details panel SHALL show the rules editor with its existing
draft, validation and Save/Discard behaviour. For a unit it SHALL show the unit header actions and the
roles card instead of the rules editor. For a plain folder inside a unit it SHALL show a read-only
statement that the owning unit's roles apply, with an action that selects the unit, and SHALL NOT show
the rules editor.

#### Scenario: Folder under no unit
- **WHEN** the user selects `public/Handbook/` and it has no owning unit
- **THEN** the rules editor is shown and no roles card is shown

#### Scenario: Unit selected
- **WHEN** the user selects a unit
- **THEN** the roles card and unit actions are shown and the rules editor is not

#### Scenario: Subfolder of a unit selected
- **WHEN** the user selects `public/Acme/Risk/models/` inside a unit
- **THEN** a read-only note names the owning unit and offers to select it, and no rules editor is shown

### Requirement: Roles card lists roles and holders
The roles card SHALL list the roles returned by `GET …/roles` in core's order, each with its description, and under each role the Subject control showing that role's holders from `GET …/role-assignments`. A role's holders SHALL be classified by their subjects alone, with no configuration: `TRUE` on `sub` with no targets is **Everyone signed in**; `EQUAL` on `email`, on `roles` or on any other source are the **Emails**, **Roles** and **Claims** assigned to the role, one tag per target. A role with no assignments SHALL show **Nobody**. A role that has an Everyone assignment SHALL show Everyone signed in, whatever else is stored for it. A role that has no Everyone assignment and a subject that is neither `EQUAL` with targets nor Everyone SHALL show the stored subjects read-only. A `403` from either call SHALL hide the card.

#### Scenario: Configured role appears without a panel change
- **WHEN** core returns a role named `files-reader` after the built-in four
- **THEN** the card shows a `files-reader` section after `member`

#### Scenario: Person and custom claim chips
- **WHEN** a role has assignments `EQUAL` on `email` with target `carol@acme.com`, `EQUAL` on `roles` with target `admin` and `EQUAL` on `department` with target `risk`
- **THEN** the role shows Specified users with `carol@acme.com` in the Emails row, `admin` in the Roles row and `department = risk` in the Claims row

#### Scenario: Former group assignment
- **WHEN** an assignment subject is `EQUAL` on `groups` with target `us-risk-analysts`
- **THEN** it is a Claims tag `groups = us-risk-analysts` and can be removed

#### Scenario: Email-like value on another claim
- **WHEN** an assignment subject is `EQUAL` on `upn` with target `carol@acme.com`
- **THEN** it is a Claims tag `upn = carol@acme.com`, not an Emails tag

#### Scenario: Multiple targets
- **WHEN** an assignment subject is `EQUAL` on `department` with targets `risk` and `legal`
- **THEN** the Claims row shows two tags, `department = risk` and `department = legal`

#### Scenario: Role without assignments
- **WHEN** a role has no assignments
- **THEN** the role shows Nobody selected and no "Assigned to" block

#### Scenario: Everyone with other assignments
- **WHEN** a role has an Everyone assignment and an email assignment
- **THEN** the role shows Everyone signed in selected and no "Assigned to" block

#### Scenario: Unrecognised subject
- **WHEN** a role has only an assignment `TRUE` on `tenant`
- **THEN** the role shows the stored subject read-only as `tenant TRUE` and offers no Subject radios

#### Scenario: Card hidden on 403
- **WHEN** the role-assignments call answers 403
- **THEN** the roles card is not shown

#### Scenario: Read-only caller
- **WHEN** the caller cannot write role assignments at the unit
- **THEN** every radio and input of the Subject control is disabled, no tag has a remove button and Clear all is not shown

### Requirement: Role edits are a draft saved with Save and Discard
Changing a role's mode, adding or removing a tag, or Clear all SHALL change a local draft only. The page SHALL show Save and Discard (`ChangedEntityButtons`) while the draft differs from the stored assignments. Save SHALL write each role as its target set of assignments: Nobody as none, Everyone as the single assignment `TRUE` on `sub`, Specified as one `EQUAL` assignment per claim source with its values as `targets`. It SHALL compare that set with the stored assignments of the role by source, function and values, `POST` (`roleName` and a `claimsPredicate` subject with `source`, `function`, `targets`) each assignment that is new or whose values changed, and `DELETE` each stored assignment that is no longer wanted or whose values changed, sequentially, then reload the assignments from core. A role set to Everyone SHALL delete all its other stored assignments. Discard SHALL restore the stored assignments. Selecting another folder SHALL discard the draft without a prompt.

#### Scenario: Add a holder
- **WHEN** the user adds custom claim `department` = `risk` to `editor`
- **THEN** the tag `department = risk` appears, Save and Discard are shown, and nothing has been sent to core

#### Scenario: Save sends only the difference
- **WHEN** the draft adds a new source and removes another source's assignment entirely, and the user clicks Save
- **THEN** one POST and one DELETE are sent and the card shows the reloaded assignments

#### Scenario: Changed values of one source
- **WHEN** the stored assignment is `EQUAL` on `email` with target `a@x.com` and the user adds `b@x.com` and saves
- **THEN** the stored assignment is deleted and one assignment `EQUAL` on `email` with targets `a@x.com` and `b@x.com` is created

#### Scenario: Everyone replaces the rest
- **WHEN** a role holds an email and a role assignment, the user selects Everyone signed in and saves
- **THEN** the `TRUE` on `sub` assignment is created and both stored assignments are deleted

#### Scenario: Nobody clears the role
- **WHEN** a role holds assignments, the user selects Nobody and saves
- **THEN** every stored assignment of the role is deleted and none is created

#### Scenario: Clear all
- **WHEN** the user selects Clear all in a role's "Assigned to" block and saves
- **THEN** every stored assignment of that role is deleted, no other role changes, and the role reloads as Nobody

#### Scenario: Specified with nothing added
- **WHEN** the user selects Specified users on a role and adds nothing
- **THEN** Specified users stays selected, no error blocks Save, and saving stores no assignments

#### Scenario: Partial failure
- **WHEN** a POST succeeds and the following DELETE fails
- **THEN** sending stops, the assignments are reloaded from core, and core's error message is shown in a notification

#### Scenario: Discard
- **WHEN** the user clicks Discard
- **THEN** the card shows the stored assignments and Save/Discard disappear

#### Scenario: Selection change drops the draft
- **WHEN** the draft has changes and the user selects another folder
- **THEN** the draft is dropped without a prompt

#### Scenario: Invalid holder blocks Save
- **WHEN** an entered holder value, or the claim name of a custom claim, is blank, longer than 256 characters or reserved
- **THEN** the Subject control refuses it, so it never enters the draft and Save stays disabled

### Requirement: Role holders are edited with the Subject control
Each role section SHALL edit its holders with the shared Subject control, offering **Nobody**, **Everyone signed in** and **Specified users** in that order, with the control's claim types, "Assigned to" block, validation and tag format. A section SHALL show no holder kind icons and SHALL keep its own state.

#### Scenario: Three choices
- **WHEN** a role section is shown to a caller who can write
- **THEN** the radios Nobody, Everyone signed in and Specified users are shown in that order

#### Scenario: Roles are independent
- **WHEN** the user adds an email to `editor`
- **THEN** the `admin` and `viewer` sections are unchanged

#### Scenario: Control validation applies
- **WHEN** the user adds the claim name `sub` to a role
- **THEN** the reserved-name message is shown and Add is disabled

### Requirement: New unit
The page SHALL offer **New unit** in its header (and in the unit panel header). The dialog SHALL show the
parent, take `name` and optional `displayName`, and `POST /v1/org-units/public[/…]`. **New unit** SHALL be
disabled with "Units can only be created at the top of the shared space or in another unit." when the
selection is a plain folder that is not a direct child of `public`, and with "Units can be at most 4
levels deep." when the selection is a level-4 unit. The dialog SHALL validate the name before sending it and
SHALL keep the confirm action disabled while the name is invalid. A name is invalid when it contains any of
`: ; , = / \ { } % & "`, a control character (tab and null included) or a bidirectional-override character;
starts with `.`; ends with `.`; is `roles`, `role-assignments` or `rate` in any letter case; or exceeds 255
UTF-8 bytes. Surrounding whitespace SHALL be trimmed before the check. The error SHALL show next to the name
field only once a name has been typed, and for forbidden characters SHALL list the ones found. Core's errors
SHALL show next to the name field: 400 "Unit names can't contain these characters." for invalid characters, a
leading `.`, or a trailing space or `.`; 400 for reserved `roles`, `role-assignments`, `rate` as `"<name>" is
reserved. Choose another name.`; 409 for a sibling unit with that name in any case as `<parent> already has a
unit named <name>.`; 409 for an existing folder or item as `<parent> already has a folder named <name>. Choose
another name.`. A successful create SHALL reload the units, expand the parent and select the new unit.

#### Scenario: Create under a unit
- **WHEN** a unit is selected and the user submits name `US Risk`
- **THEN** a POST to that unit's path is sent with `{"name": "US Risk"}` and the new unit is selected

#### Scenario: Create at the top of the shared space
- **WHEN** `public/` is selected and the user submits a name
- **THEN** a POST to `/v1/org-units/public` is sent

#### Scenario: Disabled inside a plain folder
- **WHEN** the selection is `public/Handbook/models/` under no unit
- **THEN** New unit is disabled and its tooltip states units can only be created at the top of the shared
  space or in another unit

#### Scenario: Disabled at the deepest level
- **WHEN** a level-4 unit is selected
- **THEN** New unit is disabled and its tooltip states units can be at most 4 levels deep

#### Scenario: Name already used by a folder
- **WHEN** core answers 409 for an existing folder named `Policies`
- **THEN** the name field shows that the parent already has a folder named Policies and the dialog stays
  open

#### Scenario: Reserved name
- **WHEN** the user submits `roles`
- **THEN** the name field shows that `roles` is reserved

#### Scenario: Forbidden character in the name
- **WHEN** the user types `R&D`
- **THEN** the name field shows an error that lists `&`, the confirm action is disabled and nothing is sent

#### Scenario: Several forbidden characters
- **WHEN** the user types `A:B=C`
- **THEN** the error lists `:` and `=`

#### Scenario: Leading or trailing dot
- **WHEN** the user types `.hidden` or `Archive.`
- **THEN** the name field shows an error and the confirm action is disabled

#### Scenario: Reserved name is caught before sending
- **WHEN** the user types `Roles`
- **THEN** the name field shows that the name is reserved and nothing is sent

#### Scenario: Name too long
- **WHEN** the name is longer than 255 UTF-8 bytes
- **THEN** the name field shows an error and the confirm action is disabled

#### Scenario: Surrounding whitespace is trimmed
- **WHEN** the user types `  US Risk  `
- **THEN** no error is shown and `{"name": "US Risk"}` is sent

#### Scenario: No error before typing
- **WHEN** the dialog opens with an empty name
- **THEN** the name field shows no error and the confirm action is disabled

### Requirement: Rename unit
**Rename** on a unit SHALL edit only its `displayName` through `PATCH /v1/org-units/public/<unit>` with
`{"displayName": …}`; the folder name SHALL never change. The display name SHALL be at most 128
characters and free of control characters; a blank value SHALL fall back to the unit's name. The tree and
panel title SHALL show the display name after a successful rename.

#### Scenario: Rename
- **WHEN** the user renames `US Risk` to `US Risk Department`
- **THEN** only `displayName` is sent and the tree and title show `US Risk Department`

#### Scenario: Too long
- **WHEN** the value exceeds 128 characters
- **THEN** the dialog's confirm action is disabled

### Requirement: Remove unit
**Remove unit** SHALL open one dialog listing the unit and its sub-units, and on confirm SHALL call
`DELETE /v1/org-units/public/<unit>?recursive=true`. On 409 the dialog SHALL first delete any blocking
`.dial_folder` markers in the files tree and retry; if other content still blocks, the dialog SHALL stay open
and list the blocking item names, with a Close-only footer. The panel SHALL NOT delete other content. On success the units SHALL be
reloaded and the nearest surviving ancestor selected.

#### Scenario: Remove with sub-units
- **WHEN** the unit has two sub-units and the user confirms
- **THEN** the dialog listed both sub-units and one recursive DELETE was sent

#### Scenario: Unit still holds content
- **WHEN** core answers 409 naming `Reports/q3.xlsx`
- **THEN** the dialog stays open listing `q3.xlsx` and its footer offers only Close

#### Scenario: Unit holds only folder markers
- **WHEN** core answers 409 naming only files-tree `.dial_folder` markers
- **THEN** the markers are deleted and the removal is retried without showing a block

### Requirement: Structural actions are disabled on unit folders in content pages
The content-page file managers SHALL load the unit map through the shared org units context and SHALL disable
Move, Rename and Delete for a unit folder and for a folder that contains a unit, in the grid context menu, the tree
menu and the bulk toolbar, showing why. When units are off, not loaded or failed to load, no action SHALL be
disabled by this rule.

#### Scenario: Unit folder
- **WHEN** a file manager lists a unit folder and the user opens its context menu
- **THEN** Move, Rename and Delete are disabled and state that the folder is an org unit

#### Scenario: Folder containing a unit
- **WHEN** a plain folder has a unit below it
- **THEN** Move, Rename and Delete are disabled for it

#### Scenario: Folder inside a unit stays editable
- **WHEN** the folder is inside a unit but contains no unit
- **THEN** Move, Rename and Delete are available as before

#### Scenario: Bulk selection
- **WHEN** a selection contains a unit folder
- **THEN** the toolbar's Move and Delete are disabled with the reason

#### Scenario: Units off
- **WHEN** the units call answers 404
- **THEN** no action is disabled

### Requirement: Unit map is shared by every folder context
One org units context SHALL hold the unit map, its status and the ownership lookup, and SHALL load the units on first use by Folders Storage or any file manager. Asset folder contexts SHALL NOT fetch units themselves: they read the shared context, and a folder load that needs the units SHALL wait for the context's read in flight instead of starting its own. A file manager opened for a route that has an org-unit namespace SHALL ask the context to read the units again once, on open; navigating between folders inside it SHALL NOT. Once the units call has answered 404 or 403, the context SHALL make no further units request until the page is reloaded.

#### Scenario: One load for several consumers
- **WHEN** Folders Storage and a file manager are used in one session without opening another unit-aware listing
- **THEN** the units call is made once until a unit is created, renamed or removed

#### Scenario: Opening a unit-aware listing
- **WHEN** the user opens the toolsets listing, then the applications listing, then the toolsets listing again
- **THEN** each opening reads the units once, and expanding a folder inside a listing reads nothing

#### Scenario: Folder load during a read
- **WHEN** a folder load starts while the units read is in flight
- **THEN** it waits for that read and no second units call is made

#### Scenario: Units off stop the requests
- **GIVEN** the units call has answered 404
- **WHEN** another unit-aware listing opens
- **THEN** no units request is made

### Requirement: Units API client contract
The panel SHALL call core with the signed-in user's token through server actions, encode each path
segment, and return `ServerActionResponse` with core's status and message. Unit delete SHALL be typed as
returning `{removed: string[]}` and assignment delete as `{removed: string}`.

#### Scenario: Path encoding
- **WHEN** a unit path is `public/Acme/Risk/US Risk`
- **THEN** the request path is `/v1/org-units/public/Acme/Risk/US%20Risk`

#### Scenario: Core error surfaces
- **WHEN** core answers 409 with a message
- **THEN** the action response is unsuccessful, carries status 409 and that message
