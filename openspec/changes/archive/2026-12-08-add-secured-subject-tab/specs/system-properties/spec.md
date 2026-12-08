# Spec Delta

## ADDED Requirements

### Requirement: Secured subjects tab is offered only when analytics is enabled
The System Properties page SHALL offer a Secured subjects tab after Enrichment routes when analytics is enabled, and SHALL NOT offer it otherwise. The tab edits `analytics.securedSubject` of Core's global settings (`v1/settings/platform/global`) and carries a description stating that callers it matches have their request body, response body and assembled streamed response left out of the analytics log, and that all other fields are still written.

#### Scenario: Tab is shown with analytics enabled
- **WHEN** the page is opened with analytics enabled
- **THEN** a Secured subjects tab is listed after Enrichment routes and shows its description

#### Scenario: Tab is hidden with analytics disabled
- **WHEN** the page is opened with analytics disabled
- **THEN** no Secured subjects tab is listed

#### Scenario: Hidden tab does not drop the stored setting
- **WHEN** analytics is disabled, the global settings contain `analytics.securedSubject`, and the user saves another tab's change
- **THEN** the saved settings still carry the unchanged `analytics.securedSubject`

### Requirement: Secured subjects offers Nobody, Everyone and Specified
The Secured subjects tab SHALL offer three choices: Nobody, Everyone and Specified. Nobody is stored as an empty `securedSubject` list. Everyone is stored as a single rule with source `sub` and function `TRUE`, which secures every caller, and SHALL need no confirmation. Specified lets the user add email, role and custom-claim values as tags, stored as one `EQUAL` rule per source with the values as its targets.

#### Scenario: Absent setting shows Nobody without going dirty
- **WHEN** the global settings contain no `analytics` field, or an empty `securedSubject`
- **THEN** Nobody is selected and the page shows no unsaved-changes state, because the field is written only after a control is edited

#### Scenario: Choosing Everyone stores a TRUE rule
- **WHEN** the user selects Everyone and clicks Save
- **THEN** the update request body carries `analytics.securedSubject` with exactly one rule, source `sub` and function `TRUE`

#### Scenario: Adding tags stores EQUAL rules
- **WHEN** the user selects Specified, adds role `legal` and the emails `a@x.com` and `b@x.com`, and clicks Save
- **THEN** `analytics.securedSubject` holds one `roles` rule with target `legal` and one `email` rule with targets `a@x.com` and `b@x.com`, both `EQUAL`

#### Scenario: Returning to Nobody stores an empty list
- **WHEN** the stored setting names callers, and the user selects Nobody and clicks Save
- **THEN** `analytics.securedSubject` is saved as `[]`, never as `null`

#### Scenario: Selecting Specified with no tags is valid
- **WHEN** the user selects Specified and has added no tag
- **THEN** no validation error is shown and Save is not disabled by it, because an empty list is a valid setting

### Requirement: Stored rules the control cannot express are kept
When the stored `securedSubject` holds a rule the tab cannot express — a function other than `EQUAL`, a `TRUE` rule on another source, or a rule without targets — the tab SHALL list those rules read-only, without offering to edit them, and a save that makes no change to them SHALL write them back unchanged.

#### Scenario: A REGEX rule is shown read-only
- **WHEN** the stored setting holds a `REGEX` rule on `user_name`
- **THEN** the rule is listed as text, no edit control for it is offered, and the page shows no unsaved-changes state

#### Scenario: Saving another tab keeps the rule
- **WHEN** the stored setting holds a `CONTAIN` rule and the user changes the Spending Limits tab and clicks Save
- **THEN** the update request body carries the `CONTAIN` rule unchanged

### Requirement: Saving secured subjects preserves the rest of the settings
Saving a change on the Secured subjects tab SHALL persist the whole global-settings object through the existing singleton update, keeping `globalInterceptors`, `retriableErrorCodes`, `rateLimitSchedule`, `spendingLimits` and any other field of the read unchanged, with the existing update-success and error notifications and page refresh. Discard SHALL restore the values of the last read.

#### Scenario: Saving keeps other settings intact
- **WHEN** the blob holds global interceptors and a spending limit, and the user selects Everyone on the Secured subjects tab and clicks Save
- **THEN** the update request body carries the new `analytics.securedSubject` and the unchanged interceptors and spending limit, and the success notification is shown

#### Scenario: Other `analytics` fields survive
- **WHEN** the read `analytics` object holds a field the page does not model, and the user changes `securedSubject` and clicks Save
- **THEN** the update request body still carries that field

#### Scenario: Discard restores the read setting
- **WHEN** the user changes the choice or adds a tag and clicks Discard
- **THEN** the tab shows the values of the last read

### Requirement: Read-only admin cannot edit secured subjects
For a read-only admin the Secured subjects tab SHALL be shown with every control disabled — the Nobody, Everyone and Specified choice, the claim type, name and values inputs, the add button and the tag remove buttons — so that no input produces a page edit.

#### Scenario: Controls are disabled for read-only admin
- **WHEN** a read-only admin opens the Secured subjects tab on a setting with tags
- **THEN** the choice, the inputs and the add button are disabled and the tags cannot be removed
