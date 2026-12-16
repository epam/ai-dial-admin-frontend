# Spec Delta

## MODIFIED Requirements

### Requirement: Skill asset list offers delete, bulk delete, folder creation, and skill creation; no import, export, or row-level move
The system SHALL offer row-level delete and multi-select bulk delete on the Skills asset list, and SHALL offer a `Create` toolbar action with two options, `Folder` and `Skill`. The system SHALL offer a context menu on every grouping-folder row and folder-tree node with `Add sibling`, `Add child`, `Manage permissions`, `Copy to` and `Delete`, subject to unit-folder restrictions, and SHALL hide it for read-only admins. The system SHALL NOT offer list-level import, export, or a row-level move-to-folder action. Copy to for skill rows and bulk selections is described by the folder destination picker capability.

#### Scenario: Row delete removes a single skill
- **WHEN** a user deletes a single skill row and confirms
- **THEN** that skill is deleted and the list refreshes without it

#### Scenario: Bulk delete removes the selected skills
- **WHEN** a user selects several skills and confirms bulk delete
- **THEN** each selected skill is deleted and the list refreshes without them

#### Scenario: Create offers exactly Folder and Skill
- **WHEN** a user opens the Skills asset list toolbar's `Create` action
- **THEN** exactly two options are offered: `Folder` and `Skill`

#### Scenario: No import, export, or row-level move action is present
- **WHEN** a user opens the Skills asset list toolbar and row actions
- **THEN** no import, export, or move-to-folder action is offered

#### Scenario: A folder has a context menu
- **WHEN** a user hovers an eligible grouping-folder row or opens its menu in the folder tree
- **THEN** the menu offers `Add sibling`, `Add child`, `Manage permissions`, `Copy to` and `Delete`, and no rename or move

#### Scenario: Add child creates a folder inside the chosen folder
- **WHEN** a user chooses `Add child` on a folder, enters a valid name and confirms
- **THEN** an empty grouping folder is created inside that folder and the list shows it

#### Scenario: Add sibling creates a folder next to the chosen folder
- **WHEN** a user chooses `Add sibling` on a folder, enters a valid name and confirms
- **THEN** an empty grouping folder is created in the same parent as the chosen folder

#### Scenario: Manage permissions opens Folders Storage on the folder
- **WHEN** a user chooses `Manage permissions` on a folder
- **THEN** Folders Storage opens in a new tab with that folder selected

#### Scenario: Read-only admins get no folder menu
- **WHEN** a read-only admin hovers a folder row
- **THEN** no folder context menu is offered

### Requirement: Skill asset Files panel header offers Add actions
The system SHALL show in the Files panel header the number of files and an Add menu with **Create folder**, **Upload files from device**, **Add from DIAL files** and **Import archive**. Each action SHALL target the selected folder, or the skill root when a file or nothing is selected. The menu SHALL be absent for a read-only admin.

#### Scenario: The Add menu lists three actions
- **WHEN** a user opens the Add menu
- **THEN** Create folder, Upload files from device and Add from DIAL files are offered

#### Scenario: The Add menu offers archive import
- **WHEN** a user opens the Add menu
- **THEN** Import archive is also offered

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

### Requirement: Skill asset folders have their own menu
The system SHALL give each folder in the tree a menu with the four Add actions, targeting that folder, and a Remove action. Files have no menu. The menu SHALL be absent for a read-only admin.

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

## ADDED Requirements

### Requirement: Skill explorer imports ZIP archive contents into the selected folder
An editable skill explorer SHALL offer ZIP import from the header and folder Add menus. It SHALL preserve archive-relative paths, including top-level folders, beneath the target and show extracted files in the existing upload review. Existing validation, conflict handling and staged Save/Discard SHALL apply. The archive and empty directories SHALL NOT be added as files.

#### Scenario: Import nested files into a folder
- **WHEN** a user imports an archive containing `lib/a.txt` from the `scripts` folder menu and confirms Add
- **THEN** `scripts/lib/a.txt` appears as a staged file and no Core file write occurs until Save

#### Scenario: Import with a file selected
- **WHEN** a user selects a file and imports an archive from the header Add menu
- **THEN** archive paths are relative to the skill root

#### Scenario: Root manifest is protected
- **WHEN** an archive imported into the root contains `SKILL.md`
- **THEN** the review identifies the protected manifest and disables Add until the entry is removed

#### Scenario: Existing file conflicts
- **WHEN** an archive entry targets an existing file
- **THEN** the user can replace it or keep both under a numbered name using the existing conflict interaction

#### Scenario: Cancel or discard an import
- **WHEN** a user cancels the review or discards a staged archive import
- **THEN** the imported files are not saved to Core

#### Scenario: Read-only explorer
- **WHEN** a read-only admin opens the skill explorer
- **THEN** archive import is unavailable

### Requirement: Skill archive import rejects unsafe or unreadable archives
The system SHALL validate untrusted ZIPs before staging, rejecting invalid or absolute paths, traversal, symlinks, corrupt data and overlapping entries, and SHALL bound archive input, entry count, individual inflated sizes and total inflated size. A rejected or unreadable archive SHALL show an error and SHALL stage none of its entries. A ZIP with no importable files SHALL show an error and SHALL stage nothing.

#### Scenario: Unsafe path in an archive
- **WHEN** a ZIP contains a traversal path, absolute path or symlink
- **THEN** the import is rejected with an error and no entries are staged

#### Scenario: Archive exceeds a safety limit
- **WHEN** a ZIP exceeds an entry-count, input-size or inflated-size limit
- **THEN** the import is rejected with an error and no entries are staged

#### Scenario: Corrupt or empty archive
- **WHEN** a ZIP is corrupt or contains no importable files
- **THEN** the import reports an error and stages nothing
