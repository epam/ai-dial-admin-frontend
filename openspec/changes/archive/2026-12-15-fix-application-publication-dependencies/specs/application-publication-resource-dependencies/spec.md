## ADDED Requirements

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

Preparation SHALL respect Core's 100-entry limit and protect concurrent changes. Failures SHALL be reported without falsely reporting publication success. A retry SHALL be safe. Publication SHALL NOT grant or re-grant admin consent; Core SHALL determine consent status under the existing rules. Unpublish actions and non-application publications SHALL remain unchanged.

#### Scenario: Declaration is full
- **WHEN** the declaration contains 100 entries, none named `all` and no star
- **THEN** publication is not approved and an error notification is shown

#### Scenario: Full declaration already satisfies a skip condition
- **WHEN** the declaration contains 100 entries and already has ID `all` or a star
- **THEN** publication does not add an entry and may proceed through the normal approval flow

#### Scenario: Preparation fails
- **WHEN** reading or saving an eligible review copy fails or a concurrent update conflicts
- **THEN** Core publication approval is not called and an error notification is shown

#### Scenario: Approval fails after preparation
- **WHEN** the star is saved to the review copy but Core rejects publication approval
- **THEN** an error notification is shown, the review is refreshed, and retrying does not add a second star

#### Scenario: Existing admin consent
- **WHEN** a default star is appended to a review copy that had admin consent
- **THEN** no consent grant is sent and the resulting consent state follows Core's response for the changed declaration

#### Scenario: Other publication actions
- **WHEN** an administrator approves an unpublish or a non-application publication
- **THEN** no application default dependency is inserted
