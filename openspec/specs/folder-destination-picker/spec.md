# folder-destination-picker Specification

## Purpose

How an operator picks a destination folder in the file-manager lists: the Move to panel of a list, and the folder
field of the create and duplicate forms. Both use the same folder destination panel and the same folder tree,
rooted at the list's root folder (`public/`).

## Requirements

### Requirement: Move to opens a destination panel

Choosing Move to on a file-manager list row or on its bulk toolbar SHALL open a side panel titled `Move "<name>" to` for one item or
`Move <n> items to` for several. The panel SHALL show the moved item (or the item count) in a summary row, the current
destination path with a Change action, and a Move to button. Change SHALL open a folder view with a folder search and the
list's folders as one tree under the root folder, and Select SHALL commit the choice. The panel SHALL start on the
folder the items are in. Confirming SHALL move the items to the chosen folder and close the panel; Cancel, Escape, the
backdrop or the close control SHALL close it and move nothing.

#### Scenario: The panel starts on the current folder

- **WHEN** the operator opens Move to for an item in `public/docs/`
- **THEN** the panel shows `docs` as the destination and Move to is disabled

#### Scenario: The folder view can be searched

- **WHEN** the operator selects Change
- **THEN** the folder tree is shown with a folder search field

#### Scenario: Confirming moves the items

- **WHEN** the operator picks another folder, selects Select and then Move to
- **THEN** the items are moved to that folder with a trailing-slash path and the panel closes

#### Scenario: Cancelling moves nothing

- **WHEN** the operator opens the panel and presses Cancel
- **THEN** the panel closes and no move is requested

### Requirement: The move tree loads folders on demand and is constrained

The tree SHALL list folders only, in the list's own tree order, and SHALL load a folder's children the first time the
operator expands it, showing a loading state meanwhile. Hidden folders (names starting with a dot) SHALL be listed only
while the Files list's "Show hidden files" switch is on. The folder the items are already in, a moved folder and every
folder inside it SHALL be unavailable as a destination, each with an explanatory reason, and Move to SHALL stay disabled
while an unavailable folder is the destination. The operator SHALL be able to create a folder in the tree: the name SHALL
pass the same checks as folder creation in the list (forbidden characters, a leading dot as a non-blocking warning,
maximum length, duplicates), and a folder SHALL NOT be creatable deeper than the maximum nesting depth. A created folder
SHALL appear in the tree and in the list behind the panel without navigating the list.

#### Scenario: Subfolders load on expand

- **WHEN** the operator expands a folder whose children have not been loaded
- **THEN** its children are requested once and then listed

#### Scenario: A folder cannot be moved into itself

- **WHEN** the moved items include a folder and the operator selects it or one of its subfolders
- **THEN** that folder is unavailable with the reason "A folder can't be moved into itself or its subfolders"

#### Scenario: The original folder is not a destination

- **WHEN** the operator selects the folder the items are already in
- **THEN** that folder is unavailable with the reason "Unavailable for the original path. Please select another folder"

#### Scenario: Folder depth is limited

- **WHEN** the operator selects a folder already at the maximum nesting depth
- **THEN** the tree offers no way to create a folder inside it

#### Scenario: Hidden folders follow the Files switch

- **WHEN** the switch is off on the Files list
- **THEN** dot-prefixed folders are absent from the move tree, and they appear once the switch is on

### Requirement: The folder field of a form opens the same panel

A form field that takes a folder path (for example the Folder field of the Applications, Toolsets, Prompts and Skills
properties forms, the duplicate form and the publication properties) SHALL offer a Move to button beside its text input that opens the folder
destination panel, titled with the field's dialog title and showing the field's label in the summary row. The panel
SHALL start on the folder the field holds, or on the root folder when the field is empty. Selecting a folder in the
folder view SHALL write its slash-terminated path (for example `public/docs/`) to the field, and Apply SHALL close the
panel. The field's text input SHALL remain editable. The panel SHALL list folders only, load folders on expand and offer
the folder search like the move panel, but SHALL apply no move restrictions. Creating a folder from it SHALL use the
form's folder-creation action when the form provides one and the field allows creation, and SHALL otherwise offer no
folder creation. Only the root folder SHALL be fetched before the panel is used.

#### Scenario: Picking a folder fills the field

- **WHEN** the operator opens the panel from a form's Folder field, picks `docs` then `sub`, and selects Select
- **THEN** the field holds `public/docs/sub/`

#### Scenario: The panel opens on the field's folder

- **WHEN** the field holds `public/docs/` and the operator opens the panel
- **THEN** the destination shown is `docs`

#### Scenario: An empty field starts at the root

- **WHEN** the field is empty and the operator opens the panel
- **THEN** the destination shown is the root folder

#### Scenario: Only the root is fetched up front

- **WHEN** a form with a Folder field is opened
- **THEN** only `public/` is requested until the operator expands a folder

### Requirement: Copy to is available alongside Move to

The file manager SHALL offer Copy to beside Move to for movable items and folders, including folder-tree and bulk actions, subject to read-only and unit-folder restrictions. It SHALL also offer Copy to for skill rows, eligible skill grouping folders and bulk selections even though those surfaces do not offer Move to. Other views and rows that do not offer Move to SHALL NOT gain Copy to.

#### Scenario: Copy an item

- **WHEN** an operator opens the actions of an item that offers Move to
- **THEN** Copy to is also offered beside Move to

#### Scenario: Folder and bulk actions

- **WHEN** an operator opens a movable folder's menu or selects multiple movable items
- **THEN** Copy to is available beside Move to

#### Scenario: Read-only operator

- **WHEN** a read-only operator views the file manager
- **THEN** Copy to is not available

#### Scenario: Copy skills without Move to

- **WHEN** an operator opens a skill's row actions, an eligible skill grouping-folder menu, or a bulk selection of skills and eligible folders
- **THEN** Copy to is offered and Move to remains unavailable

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
- **THEN** Copy to is disabled and a copy-specific reason is shown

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

#### Scenario: A folder has no copyable resources

- **WHEN** a recursive folder listing contains no resource entries to copy
- **THEN** the system reports a localized error instead of claiming the folder was copied

#### Scenario: A copy request is unavailable

- **WHEN** a copy request reaches the file manager in read-only mode or an unsupported view
- **THEN** the request is cancelled and a localized error explains why copying is unavailable
