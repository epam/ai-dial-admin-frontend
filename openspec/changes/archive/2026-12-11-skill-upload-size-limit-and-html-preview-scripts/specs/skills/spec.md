## MODIFIED Requirements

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
