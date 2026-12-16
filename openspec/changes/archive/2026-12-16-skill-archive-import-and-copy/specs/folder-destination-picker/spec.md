# Spec Delta

## MODIFIED Requirements

### Requirement: Copy to is available alongside Move to
The file manager SHALL offer Copy to beside Move to for movable items and folders, including folder-tree and bulk actions, subject to read-only and unit-folder restrictions. It SHALL also offer Copy to for skill rows, eligible skill grouping folders and bulk selections even though those surfaces do not offer Move to. Other views and rows that do not offer Move to SHALL NOT gain Copy to.

#### Scenario: Copy an item
- **WHEN** an operator opens the actions of an item that offers Move to
- **THEN** Copy to is also offered beside Move to

#### Scenario: Folder and bulk actions
- **WHEN** an operator opens a movable folder's menu or selects multiple movable items
- **THEN** Copy to is available beside Move to

#### Scenario: Copy skills without Move to
- **WHEN** an operator opens a skill's row actions, an eligible skill grouping-folder menu, or a bulk selection of skills and eligible folders
- **THEN** Copy to is offered and Move to remains unavailable

#### Scenario: Read-only operator
- **WHEN** a read-only operator views the file manager
- **THEN** Copy to is not available

## ADDED Requirements

### Requirement: Copy to supports whole skills and grouping folders
Copying a skill SHALL invoke Core's `POST /v1/ops/resource/copy` for the whole resource, preserving files and source. Authorized destinations MAY be inside organization units. Existing overwrite, destination safety and unit restrictions SHALL apply. Grouping-folder copies SHALL preserve descendant skill paths but not empty folders. Partial failures SHALL be reported, and destinations refreshed when writes may have occurred.

#### Scenario: Copy a skill into an organization unit
- **WHEN** an authorized operator copies a skill to an organization-unit folder
- **THEN** the destination contains the complete skill and its files, and the source remains unchanged

#### Scenario: Overwrite an existing skill
- **WHEN** a skill is copied to a destination already containing a skill with the same name
- **THEN** the destination skill is replaced by the copied skill and the source remains unchanged

#### Scenario: Copy a nested grouping folder
- **WHEN** an operator copies a grouping folder containing skills on multiple pages and nested paths
- **THEN** all descendant skills are copied under corresponding relative paths and the originals remain unchanged

#### Scenario: A selected unit folder is protected
- **WHEN** a selection includes a protected organization-unit folder as a copy source
- **THEN** the copy is rejected without copying that folder

#### Scenario: Core rejects a destination
- **WHEN** Core rejects a skill copy due to permissions or a conflict with an organization-unit folder
- **THEN** an error is shown and the source remains unchanged

#### Scenario: Folder copy partially fails
- **WHEN** copying a folder fails after one or more skills have been copied
- **THEN** the failure is reported, the destination listing is refreshed, and the source remains unchanged
