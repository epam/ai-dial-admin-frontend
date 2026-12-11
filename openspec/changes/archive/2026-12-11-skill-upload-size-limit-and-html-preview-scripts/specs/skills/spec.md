## MODIFIED Requirements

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

#### Scenario: Scripts in a previewed HTML file do not run
- **WHEN** a user selects a saved or staged HTML file that contains a `<script>` or an inline event handler
- **THEN** the page is shown in a frame with an empty `sandbox` attribute, so none of it runs and the page has an opaque origin, whether the Content-Security-Policy is enforced or report-only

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


### Requirement: Skill asset upload popup checks each file and resolves clashes
The system SHALL list each file in the upload popup with its path, size and any problem, and SHALL let the user remove a row. A file named with a forbidden character (`%`, `;`, `\`) or longer than the name limit, a second file with the same path, a `SKILL.md` at the root, and a file larger than 1 MiB (the per-file limit of Core) SHALL be flagged and keep Add disabled. The popup SHALL state the maximum file size under the drop zone. A file whose path already holds a file SHALL ask whether to replace it or keep both under a numbered name.

#### Scenario: A listed file shows its size and can be removed
- **WHEN** a user lists a file in the upload popup
- **THEN** the row shows its path and size, and removing the row drops the file

#### Scenario: A forbidden name is flagged
- **WHEN** a user lists a file whose name contains a forbidden character
- **THEN** the row shows an error and Add is disabled

#### Scenario: The maximum file size is shown
- **WHEN** a user opens the upload popup
- **THEN** the maximum file size of 1 MB is shown under the drop zone

#### Scenario: A file over the size limit is flagged
- **WHEN** a user lists a file larger than 1 MiB, by the drop zone, by dropping it on the explorer, or from DIAL files
- **THEN** its row shows "Size of file is more than 1 MB", other rows are unaffected, and Add is disabled until the row is removed

#### Scenario: A file of exactly the limit is accepted
- **WHEN** a user lists a file of exactly 1048576 bytes
- **THEN** its row shows no error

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
