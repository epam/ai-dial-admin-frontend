## ADDED Requirements

### Requirement: Request row actions remain usable after saving

The requests grid SHALL keep Edit, Duplicate and Remove actions functional after a declaration is changed and saved without requiring a page refresh. Actions SHALL identify the selected request by its unique link ID and operate on the current declaration, even when a grid renderer retains an earlier row object or callback. Existing read-only, declaration-limit and star restrictions SHALL continue to apply.

#### Scenario: Edit after saving a different request
- **WHEN** a user changes one request, saves, and edits another request without refreshing
- **THEN** the edit modal opens with the second request's current values and its changes can be saved

#### Scenario: Duplicate after saving
- **WHEN** a user saves a changed declaration and duplicates another eligible request without refreshing
- **THEN** a copy of the current request is inserted immediately after it with a unique link ID

#### Scenario: Remove after saving
- **WHEN** a user saves a changed declaration and removes another request without refreshing
- **THEN** that request is removed and all other requests and delegated links remain intact

#### Scenario: Retained callbacks and updated row data
- **WHEN** a grid row action uses a callback or row object retained from before a save
- **THEN** the action targets the current request with the same link ID and does not restore older values

#### Scenario: Existing constraints remain in force
- **WHEN** a declaration is read-only or full, or the selected request is a star
- **THEN** its row actions retain the applicable read-only, limit, and star-duplication restrictions
