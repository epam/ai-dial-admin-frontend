# skill-publications Specification

## Purpose
The Approvals-facing Skill Publications feature — a menu entry, route, list, and read-only detail
view for reviewing pending Skill publication requests — created by archiving change `add-skill-publications`.
Skill is a folder-of-files resource (rooted at a `SKILL.md` manifest) rather than a single-JSON-document
resource like Toolset/Application, so its properties view shows the publication fields above the same
two-pane file explorer `Assets > Skills` uses; edits to files, folders and `SKILL.md` are staged and written
only when the publication is saved (the explorer arrived with `skill-details-file-explorer`).
Approve/reject/delete reuse the generic publication actions already used by every other publication type
(see `publications-core-api`).

## Requirements

### Requirement: Skill Publications menu entry
The system SHALL show a "Skill Publications" item in the Approvals menu, positioned after File
Publications, so the full Approvals submenu order is: Application, Toolset, Prompt, Conversation,
File, Skill.

#### Scenario: Skill Publications appears last in Approvals
- **WHEN** a user opens the Approvals menu group
- **THEN** the items appear in the order Application, Toolset, Prompt, Conversation, File, Skill,
  with Skill Publications last

#### Scenario: Skill Publications navigates to its list
- **WHEN** a user selects "Skill Publications" from the Approvals menu
- **THEN** the app navigates to the Skill Publications list route

### Requirement: Skill publications list filtered by resource type
The system SHALL list pending Skill publications by requesting the publications list filtered to
the `SKILL` resource type, using the same list request and grid columns (name, author, created date,
actions) as the other publication types.

#### Scenario: Skill publications list shows only Skill-typed publications
- **WHEN** the Skill Publications list page loads
- **THEN** it displays only publications whose resolved resource type is `SKILL`

#### Scenario: Empty Skill publications list shows an empty state
- **WHEN** there are no pending Skill publications
- **THEN** the list shows the standard empty-state message rather than an error

### Requirement: Skill publication read-only properties view
The system SHALL show a Skill publication's detail view with the standard publication properties
(name, folder, comment — editable, shared with every other publication type) above the same two-pane
file explorer the Assets skill detail view uses (see the `skills` capability): a tree of the bundle's
files and folders, including `SKILL.md`, beside a detail pane that shows the manifest, a file preview or
a folder listing. Add, remove and folder creation are staged locally and applied only when the reviewer
saves the publication. `version`, if present in `SKILL.md`'s frontmatter, remains out of scope.

#### Scenario: A file can be previewed or downloaded
- **WHEN** a reviewer selects a file other than `SKILL.md` in the tree
- **THEN** the detail pane shows a preview of the file's content and no download action is offered

#### Scenario: A file other than SKILL.md can be staged for removal and applied on save
- **WHEN** a reviewer removes a file other than `SKILL.md` and then saves the publication
- **THEN** the tree no longer shows the removed file locally right away, and saving deletes
  it from the skill's bundle in Core

#### Scenario: SKILL.md is excluded from the file listing
- **WHEN** the tree renders
- **THEN** `SKILL.md` is listed first but, unlike every other file, is excluded from removal and offers
  no remove action

#### Scenario: A new file can be staged and applied on save
- **WHEN** a reviewer adds a file, from the device or from DIAL files, and then saves the publication
- **THEN** the file appears in the tree immediately as a staged addition, and saving uploads it to
  the skill's bundle in Core at its path

#### Scenario: Discarding clears staged file changes without contacting Core
- **WHEN** a reviewer stages a file add, removal or folder and then discards their changes
- **THEN** the tree reverts to the skill's saved state and no request is sent to Core for the
  discarded change

#### Scenario: Missing skill resource surfaces as an issue, not a crash
- **WHEN** the skill resource referenced by a pending publication cannot be found
- **THEN** the detail view surfaces the corresponding resource issue instead of failing to render

### Requirement: Skill publication approve, reject, and delete reuse the generic actions
The system SHALL allow approving, rejecting (with comment), and deleting a Skill publication through
the same generic publication actions used by every other publication type, requiring no
Skill-specific server action.

#### Scenario: Approve a pending Skill publication
- **WHEN** a reviewer approves a pending Skill publication
- **THEN** the generic approve action is invoked with the publication's path and the publication
  moves out of the pending queue on success

#### Scenario: Reject a pending Skill publication with a comment
- **WHEN** a reviewer rejects a pending Skill publication with a comment
- **THEN** the generic reject action is invoked with the publication's path and sanitized comment

### Requirement: Skill publications are shown in a dedicated publication view
The system SHALL render Skill publications in a dedicated complex-resource publication view, separate from the
generic publication view used by the other publication types. The Skill publication tabs (`Properties`,
`Permissions`), staging, save, and discard behaviour defined in this capability SHALL apply, and the
generic publication view SHALL carry no Skill-specific handling.

#### Scenario: Skill publication behaviour is preserved
- **WHEN** a reviewer opens a pending Skill publication
- **THEN** the tabs, file staging, manifest editing, save, and discard behave as specified above

#### Scenario: Other publication types use the generic view
- **WHEN** a reviewer opens an Application, Toolset, Prompt, Conversation, or File publication
- **THEN** the generic publication view is rendered and behaves as before

### Requirement: Skill publication edits the manifest from the explorer
The system SHALL show, when `SKILL.md` is selected in a Skill publication's explorer, a disabled `Name`,
an editable `Description` and a markdown editor on the body. Edits SHALL be staged locally; no request
reaches Core until the publication is saved, and discarding SHALL revert them without contacting Core.

#### Scenario: SKILL.md is selected when the publication opens
- **WHEN** a reviewer opens a pending Skill publication
- **THEN** the `Properties` tab shows the explorer with `SKILL.md` selected and its fields in the detail pane

#### Scenario: Editing stages a change
- **WHEN** a reviewer edits the `Description` input or the markdown editor
- **THEN** no request reaches Core until the publication is saved

#### Scenario: Saving the publication reassembles and writes SKILL.md
- **WHEN** a reviewer with a staged manifest change saves the publication
- **THEN** the staged `name`, `description` and body are reassembled into a valid frontmatter document and
  written to `SKILL.md`, alongside any other staged file changes

#### Scenario: Discarding reverts staged manifest changes without contacting Core
- **WHEN** a reviewer with a staged manifest change discards their changes
- **THEN** the `Description` input and markdown editor revert to `SKILL.md`'s last-saved content and no
  request is sent to Core

#### Scenario: A save rejected for invalid frontmatter surfaces as an error
- **WHEN** Core rejects the save because the reassembled `SKILL.md` fails frontmatter validation
- **THEN** an error notification is shown, the staged change remains staged, and `SKILL.md` is unchanged in Core

### Requirement: Skill publication explorer matches the Assets skill explorer
The system SHALL give a Skill publication's explorer the same behaviour as the Assets skill detail view: file and folder preview, a Remove action on every entry except `SKILL.md`, and a header Add menu with Create folder, Upload files from device, Add from DIAL files and Import archive. Created folders are temporary and written only when they hold a file. The controls SHALL be absent for a read-only admin.

#### Scenario: The Add menu offers the same three actions
- **WHEN** a reviewer opens the Add menu on a pending Skill publication
- **THEN** Create folder, Upload files from device and Add from DIAL files are offered

#### Scenario: The Add menu offers archive import
- **WHEN** a reviewer opens the Add menu on a pending Skill publication
- **THEN** Import archive is also offered

#### Scenario: Staged folders and files are written on publication save
- **WHEN** a reviewer creates a folder, adds a file into it and saves the publication
- **THEN** the publication saves first and the file is then uploaded to the skill's bundle in Core at its path

#### Scenario: An empty folder is not written
- **WHEN** a reviewer creates a folder, adds nothing to it and saves the publication
- **THEN** no request is made for that folder

#### Scenario: A read-only admin sees no editing controls
- **WHEN** a read-only admin opens a pending Skill publication
- **THEN** the explorer shows no Add menu and no Remove actions, and the manifest fields are disabled

#### Scenario: Archive contents follow publication staging
- **WHEN** a reviewer imports and confirms a ZIP, then saves the publication
- **THEN** the publication saves first and the staged files are uploaded at their preserved paths
