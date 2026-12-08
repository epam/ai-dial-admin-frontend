# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Holder form offers a custom claim
**Reason**: The add-holder form is replaced by the shared Subject control, which offers the same types, the custom claim name and value inputs, and the same validation, and which Policy Assignments and Secured Subjects already use.
**Migration**: Use the Subject control per role; its validation requirements are specified in `platform-policy-assignments` ("Subject component validates what it adds"). The Everyone choice is now a mode, and the claim chip format `key=value` is `key = value`.
