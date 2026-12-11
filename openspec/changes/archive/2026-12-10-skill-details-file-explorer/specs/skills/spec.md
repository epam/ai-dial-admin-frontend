# Spec Delta

## MODIFIED Requirements

### Requirement: Skill asset detail view shows read-only metadata and a file listing
The system SHALL render a Skill asset's detail view with its path, author, and created/updated dates
read from Core, plus the skill bundle's files and folders as a tree, including `SKILL.md` as the first
entry (Core's file listing carries no per-file size). None of the skill's own read-only fields (path,
author, dates) are editable. The tree, the detail pane beside it and the destination folder are
editable or selectable per the requirements below; the view has no tab bar.

#### Scenario: Detail view shows the skill's read-only fields and file listing
- **WHEN** a user opens a skill from the Skills asset list
- **THEN** the detail view shows the skill's path, author, created and updated dates, and its bundle's
  files and folders as a tree whose first entry is `SKILL.md`

#### Scenario: A skill that no longer exists 404s rather than rendering blank
- **WHEN** a user opens a skill whose path no longer resolves to a skill resource
- **THEN** the detail page renders the standard not-found page

#### Scenario: Breadcrumbs reflect the skill's folder path
- **WHEN** a user opens a skill from the Skills asset list
- **THEN** the page shows breadcrumbs for the route and the skill's folder path, matching how
  `Assets > Toolsets`/`Applications` render their own breadcrumbs

### Requirement: Skill asset detail view stages file changes and a folder move, applied on Save
The system SHALL let a user preview, add, and remove files and folders within an existing skill's
bundle, and change its destination folder, from its Assets detail view — staged locally and only
written to Core (per-file upload/delete, and a move) when the user clicks Save; Discard reverts all
staged changes, including files, without contacting Core. Staged files are identified by their path
inside the bundle, so two files with the same name in different folders are distinct. The system SHALL
NOT allow removing the skill's root `SKILL.md` manifest. A Save/Discard control pair SHALL appear in the
detail view's header once any file or folder change is staged, or once a change is staged to the
manifest (see the manifest requirement below), and SHALL NOT appear otherwise.

#### Scenario: A file can be previewed or downloaded without staging anything
- **WHEN** a user selects an already-saved file in the tree
- **THEN** the detail pane shows a preview of the file's content, no download action is offered, and no
  change is staged

#### Scenario: Markdown files open as text for inline preview

- **WHEN** a user previews an already-saved `.md` file
- **THEN** the preview response serves the unchanged file content as `text/plain; charset=utf-8`
  so the browser displays it instead of downloading it

#### Scenario: Removing a file stages it and shows Save/Discard
- **WHEN** a user removes a file other than `SKILL.md`
- **THEN** the tree no longer shows that file, no request has reached Core yet, and the header now
  offers Save and Discard

#### Scenario: SKILL.md is excluded from the file listing
- **WHEN** the tree renders
- **THEN** `SKILL.md` is listed first but, unlike every other file, is excluded from removal and offers
  no remove action

#### Scenario: Adding a file stages it and shows Save/Discard
- **WHEN** a user adds a file
- **THEN** the file appears in the tree immediately as a staged addition, no request has reached
  Core yet, and the header now offers Save and Discard

#### Scenario: Saving applies every staged file change
- **WHEN** a user with staged file additions and/or removals clicks Save
- **THEN** each staged removal is deleted and each staged addition is uploaded to the skill's bundle
  in Core at its path, and the header's Save/Discard controls disappear on success

#### Scenario: Discarding reverts staged file changes without contacting Core
- **WHEN** a user with staged file changes clicks Discard
- **THEN** the tree reverts to the skill's last-saved state and no request is sent to Core

#### Scenario: Changing the destination folder stages a move
- **WHEN** a user selects a different destination folder for the skill
- **THEN** the header now offers Save and Discard, and no move request has reached Core yet

#### Scenario: Saving a changed folder moves the skill and navigates to its new location
- **WHEN** a user with a changed destination folder clicks Save
- **THEN** the skill is moved to the new folder in Core and the browser navigates to the skill's
  detail view at its new path

## REMOVED Requirements

### Requirement: Skill asset detail view has a Skill tab for viewing and editing the manifest
**Reason**: The detail view no longer has tabs; the manifest is the detail pane shown when `SKILL.md` is
selected in the file tree (see "Skill asset detail view edits the manifest when SKILL.md is selected").
**Migration**: The same Name, Description and Instructions fields, staging, Save and Discard behaviour
move to that requirement unchanged; only the surface they appear on changes.

## ADDED Requirements

### Requirement: Skill asset detail view is a two-pane file explorer
The system SHALL render the Skill detail view as two panes without a tab bar: a Files panel on the
left holding a tree of the bundle, and a detail pane on the right showing the current selection.
`SKILL.md` SHALL be selected when the view opens.

#### Scenario: No tab bar is shown
- **WHEN** a user opens a skill's detail view
- **THEN** no `Properties` or `Skill` tab is shown, and the Files panel and the detail pane are shown
  side by side

#### Scenario: SKILL.md is selected on open
- **WHEN** a user opens a skill's detail view
- **THEN** `SKILL.md` is highlighted in the tree and the detail pane shows the manifest

#### Scenario: Selection survives staging a change
- **WHEN** a user stages a change while a file is selected
- **THEN** the same file stays selected

### Requirement: Skill asset detail view edits the manifest when SKILL.md is selected
The system SHALL show, when `SKILL.md` is selected, a disabled `Name`, an editable `Description` and a
markdown editor on the body after the frontmatter. Edits SHALL be staged locally until Save, and Discard
SHALL revert them without contacting Core.

#### Scenario: Name is shown disabled from parsed frontmatter
- **WHEN** `SKILL.md` is selected
- **THEN** the `Name` input shows the frontmatter `name` and cannot be edited

#### Scenario: Description and body are editable and pre-populated
- **WHEN** `SKILL.md` is selected
- **THEN** the `Description` input and the markdown editor show the saved values and can be edited

#### Scenario: Editing stages a change and shows Save/Discard
- **WHEN** a user edits the `Description` input or the markdown editor
- **THEN** no request reaches Core, and the header now offers Save and Discard

#### Scenario: Staged manifest edits survive selecting another file
- **WHEN** a user edits the description, selects another file, then selects `SKILL.md` again
- **THEN** the edited description is still shown and still staged

#### Scenario: Saving reassembles and writes SKILL.md
- **WHEN** a user with a staged manifest change clicks Save
- **THEN** the staged `name`, `description` and body are reassembled into a valid frontmatter
  document and written to `SKILL.md`

#### Scenario: A save rejected for invalid frontmatter surfaces as an error
- **WHEN** Core rejects the save because the reassembled `SKILL.md` fails frontmatter validation
- **THEN** an error notification is shown, the change remains staged, and `SKILL.md` is unchanged in Core

### Requirement: Skill asset detail view previews the selected file or folder
The system SHALL show, when a file other than `SKILL.md` is selected, a preview of it in the detail pane, drawn by the attachment viewer the Runs file popup uses. When a folder is selected it SHALL show the folder's path as a breadcrumb trail and its direct entries, with the number of items in each subfolder. A file the viewer cannot show SHALL give a "preview not available" message; no download action is offered.

#### Scenario: A text file shows its content
- **WHEN** a user selects a saved Markdown, JSON, plain-text or source-code file
- **THEN** the detail pane shows it as that type — Markdown formatted, JSON as a tree, code highlighted

#### Scenario: An image file shows the image
- **WHEN** a user selects a saved image file
- **THEN** the detail pane shows the image, including when Core returned it with a generic content type

#### Scenario: A PDF or Office file opens in the viewer
- **WHEN** a user selects a saved PDF, Word, Excel, PowerPoint, CSV or audio file
- **THEN** the detail pane shows it in the viewer for that type

#### Scenario: An HTML file is shown from its source
- **WHEN** a user selects a saved or staged HTML file
- **THEN** the detail pane renders the page from its source in a sandboxed frame, without framing the preview route

#### Scenario: A staged file can be previewed before Save
- **WHEN** a user selects a text, HTML, image or PDF file they added and have not saved
- **THEN** the detail pane shows its content and no request reaches Core

#### Scenario: A staged image stays visible
- **WHEN** a user selects a staged image
- **THEN** the image is shown and stays shown, however many times the page has mounted and unmounted the preview

#### Scenario: A staged Office or audio file is not previewable until saved
- **WHEN** a user selects a staged Word, Excel, PowerPoint, CSV or audio file
- **THEN** the detail pane shows the "preview not available" message, because the page cannot load such a file from an object URL

#### Scenario: A file that cannot be rendered shows a message
- **WHEN** a user selects a saved file the viewer has no view for
- **THEN** the detail pane shows a "preview not available" message and no download action

#### Scenario: A text file that is too large is not shown
- **WHEN** a user selects a text file larger than the preview limit
- **THEN** the detail pane shows the "preview not available" message

#### Scenario: A failed load can be retried
- **WHEN** reading a file fails
- **THEN** the detail pane shows a load error with a retry action that reads it again

#### Scenario: A folder shows its path and entries
- **WHEN** a user selects a folder
- **THEN** the detail pane shows the folder's path as breadcrumbs, each ancestor of which opens that folder, and lists its direct files and subfolders, each subfolder with its item count

#### Scenario: An empty folder shows an empty state
- **WHEN** a user selects a folder with no entries
- **THEN** the detail pane shows an empty-folder message

### Requirement: Skill asset file tree offers a remove action per entry
The system SHALL show a Remove action on every file in the tree except `SKILL.md`, and in the menu of every folder. Removing a folder SHALL stage the removal of every file beneath it. The actions SHALL be reachable by keyboard, and SHALL be absent for a read-only admin.

#### Scenario: A file offers Remove
- **WHEN** the tree shows a file other than `SKILL.md`
- **THEN** that row offers a compact Remove action

#### Scenario: SKILL.md offers no Remove
- **WHEN** the tree shows `SKILL.md`
- **THEN** that row offers no Remove action

#### Scenario: Removing a folder stages all of its files
- **WHEN** a user removes a folder, from its menu, containing saved and staged files
- **THEN** the folder and its files leave the tree, saved ones are staged for deletion, staged ones are dropped, and no request reaches Core

#### Scenario: Removing the selected entry moves the selection
- **WHEN** a user removes the file or folder currently selected
- **THEN** `SKILL.md` becomes selected

#### Scenario: A read-only admin sees no Remove
- **WHEN** a read-only admin opens a skill
- **THEN** no row and no folder menu offers a Remove action

### Requirement: Skill asset Files panel header offers Add actions
The system SHALL show in the Files panel header the number of files and an Add menu with **Create folder**, **Upload files from device** and **Add from DIAL files**. Each action SHALL target the selected folder, or the skill root when a file or nothing is selected. The menu SHALL be absent for a read-only admin.

#### Scenario: The Add menu lists three actions
- **WHEN** a user opens the Add menu
- **THEN** Create folder, Upload files from device and Add from DIAL files are offered

#### Scenario: Upload from device opens a popup and stages nothing until confirmed
- **WHEN** a user chooses Upload files from device, picks files in the popup and cancels
- **THEN** no file is staged and no request reaches Core

#### Scenario: Confirming the upload popup stages the files in the target folder
- **WHEN** a user selects a folder, chooses Upload files from device, picks files and confirms Add
- **THEN** the files appear under that folder as staged additions and no request reaches Core

#### Scenario: Upload with a file selected targets the root
- **WHEN** a user has a file selected, chooses Upload files from device and confirms files
- **THEN** the files are staged at the skill root

#### Scenario: Add from DIAL files lists the picked files in the upload popup
- **WHEN** a user chooses Add from DIAL files, picks files in the file browser and confirms
- **THEN** copies of the files are listed in the upload popup and are staged under the target folder once Add is confirmed there; the stored files are unchanged

#### Scenario: Cancelling the DIAL files popup stages nothing
- **WHEN** a user opens the DIAL files popup and cancels
- **THEN** nothing is listed or staged

### Requirement: Skill asset upload popup checks each file and resolves clashes
The system SHALL list each file in the upload popup with its path, size and any problem, and SHALL let the user remove a row. A file named with a forbidden character (`%`, `;`, `\`) or longer than the name limit, a second file with the same path, and a `SKILL.md` at the root SHALL be flagged and keep Add disabled. A file whose path already holds a file SHALL ask whether to replace it or keep both under a numbered name.

#### Scenario: A listed file shows its size and can be removed
- **WHEN** a user lists a file in the upload popup
- **THEN** the row shows its path and size, and removing the row drops the file

#### Scenario: A forbidden name is flagged
- **WHEN** a user lists a file whose name contains a forbidden character
- **THEN** the row shows an error and Add is disabled

#### Scenario: The root manifest cannot be uploaded
- **WHEN** a user lists a file named `SKILL.md` for the skill root
- **THEN** the row says SKILL.md is edited in the form, and Add is disabled

#### Scenario: Replacing a file that exists
- **WHEN** a user lists a file whose path already exists and chooses Replace
- **THEN** the row notes that it will replace the existing file, and confirming stages it over that path

#### Scenario: Keeping both files
- **WHEN** a user lists a file whose path already exists and chooses Duplicate
- **THEN** the file is listed under the next free `name (n).ext` path, and the existing file is untouched

#### Scenario: Declining a clash drops the file
- **WHEN** a user cancels the replace-or-duplicate question
- **THEN** that file is not listed

### Requirement: Skill asset explorer accepts files dropped on it
The system SHALL show an upload overlay while files are dragged over the explorer, and SHALL open the upload popup with the dropped files listed, targeting the selected folder or the skill root. Dropped files SHALL be ignored for a read-only admin.

#### Scenario: Dragging files over the explorer shows the overlay
- **WHEN** a user drags files over the explorer
- **THEN** an upload overlay is shown, and it goes away when the drag leaves

#### Scenario: Dropping files opens the upload popup
- **WHEN** a user drops files on the explorer with a folder selected
- **THEN** the upload popup opens listing the files under that folder, and nothing is staged until Add is confirmed

#### Scenario: A read-only admin cannot drop files
- **WHEN** a read-only admin drops files on the explorer
- **THEN** no popup opens and nothing is staged

### Requirement: Skill asset folders have their own menu
The system SHALL give each folder in the tree a menu with the three Add actions, targeting that folder, and a Remove action. Files have no menu. The menu SHALL be absent for a read-only admin.

#### Scenario: A folder's Add actions target that folder
- **WHEN** a user chooses Upload files from device in the menu of folder `scripts`, whichever entry is selected, and confirms files
- **THEN** the files are staged under `scripts`

#### Scenario: Create folder from a folder's menu nests the new folder
- **WHEN** a user chooses Create folder in the menu of folder `scripts` and names it `lib`
- **THEN** a temporary folder `scripts/lib` is created

#### Scenario: Removing a folder from its menu stages its files
- **WHEN** a user chooses Remove in a folder's menu
- **THEN** every file under the folder is staged for removal

#### Scenario: Files have no menu
- **WHEN** the tree shows a file
- **THEN** the file offers its Remove action but no menu

### Requirement: Skill asset file tree supports creating folders
The system SHALL let a user create a folder inside the skill with a name that passes validation: not
empty, no `/`, no name already used in that folder, and within the maximum folder-name length. A created
folder SHALL appear in the tree and be selected. Because Core stores folders only as file paths, a
folder SHALL be written on Save only if it contains at least one added or saved file.

#### Scenario: Create folder adds and selects a folder
- **WHEN** a user chooses Create folder and enters a valid name
- **THEN** the folder appears in the tree under the target folder, is selected, and no request reaches Core

#### Scenario: An invalid name is rejected
- **WHEN** a user enters a name that is empty, contains `/` or duplicates a sibling
- **THEN** the folder is not created and the field shows an error

#### Scenario: A folder with a staged file is saved
- **WHEN** a user creates a folder, adds a file into it and clicks Save
- **THEN** the file is uploaded to Core at `<folder>/<file>` and the folder remains after the save

#### Scenario: An empty folder is dropped on Save
- **WHEN** a user creates a folder, adds nothing to it and clicks Save
- **THEN** no request is made for that folder and it is not in the tree afterwards

#### Scenario: Discard removes a created folder
- **WHEN** a user creates a folder and clicks Discard
- **THEN** the folder leaves the tree
