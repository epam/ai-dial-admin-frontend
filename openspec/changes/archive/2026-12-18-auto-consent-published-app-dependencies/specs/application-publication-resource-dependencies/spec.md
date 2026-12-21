## ADDED Requirements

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

## MODIFIED Requirements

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
