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
