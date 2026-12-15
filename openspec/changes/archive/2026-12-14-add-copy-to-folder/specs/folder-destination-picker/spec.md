## ADDED Requirements

### Requirement: Copy to is available alongside Move to

The file manager SHALL offer Copy to beside Move to for movable items and folders, including folder-tree and bulk actions, subject to read-only and unit-folder restrictions. Views and rows that do not offer Move to SHALL NOT gain Copy to.

#### Scenario: Copy an item

- **WHEN** an operator opens the actions of an item that offers Move to
- **THEN** Copy to is also offered beside Move to

#### Scenario: Folder and bulk actions

- **WHEN** an operator opens a movable folder's menu or selects multiple movable items
- **THEN** Copy to is available beside Move to

#### Scenario: Read-only operator

- **WHEN** a read-only operator views the file manager
- **THEN** Copy to is not available

### Requirement: Copy to uses the destination picker

Copy to SHALL open the shared destination panel with copy-specific title and confirmation text, the selected item or count, and the source folder as the initial destination. It SHALL provide the same folder search, on-demand loading, hidden-folder visibility, and folder creation behavior as Move to.

#### Scenario: Choosing a destination

- **WHEN** an operator opens Copy to and selects Change
- **THEN** the folder tree and search are shown and a destination can be selected

#### Scenario: Cancelling

- **WHEN** an operator cancels, closes the panel, presses Escape, or dismisses the backdrop
- **THEN** the panel closes without copying anything

### Requirement: Copy destinations are safe

The source folder, selected folders and their descendants SHALL be unavailable as destinations. The confirmation action SHALL be disabled while one is selected and an explanatory reason SHALL be presented.

#### Scenario: Original folder

- **WHEN** the source folder is selected as the destination
- **THEN** Copy to is disabled and the reason is shown

#### Scenario: Folder descendant

- **WHEN** a selected folder or one of its descendants is selected as the destination
- **THEN** Copy to is disabled and the reason is shown

### Requirement: Copy preserves sources and overwrites conflicts

Confirming Copy to SHALL request Core copies of the selected resources and folder descendants under their original names, with overwrite enabled, without changing the sources. Core's authorization, field handling, and copy failure behavior SHALL apply.

#### Scenario: Copy an entity or file

- **WHEN** an operator confirms a copy to a different folder
- **THEN** the destination contains the copy and the original remains unchanged

#### Scenario: Overwrite an existing resource

- **WHEN** a destination resource has the same path as a copied resource
- **THEN** the copy request enables overwrite and the source remains unchanged

### Requirement: Copy results are reported

The system SHALL refresh the destination listing after a copy attempt and report success or failure. Backend authorization and errors SHALL be respected without changing the source.

#### Scenario: Copy succeeds

- **WHEN** the selected items are copied successfully
- **THEN** a success notification appears and the destination listing reflects the copies

#### Scenario: Copy fails

- **WHEN** the copy fails
- **THEN** an error notification identifies the failure and no success is reported
