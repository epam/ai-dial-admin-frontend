## ADDED Requirements

### Requirement: Plain file uploads use Chat-aligned names
The Files view SHALL apply Chat's file-manager upload naming rules to each plain file before resolving name conflicts. The resulting name SHALL be used consistently for the upload destination and the reported result. The system SHALL NOT change the file's contents.

#### Scenario: Forbidden characters in a base name are sanitized
- **WHEN** a user uploads `my:report;2026.pdf`
- **THEN** the destination name is `my_report_2026.pdf` and the file contents are unchanged

#### Scenario: Existing file conflicts with a sanitized name
- **WHEN** an upload's sanitized name matches an existing file in the destination
- **THEN** the conflict is resolved against the sanitized name before the upload proceeds

#### Scenario: Names fit the Chat UTF-8 byte limit
- **WHEN** a sanitized upload name exceeds 255 UTF-8 bytes
- **THEN** it is truncated on a UTF-8 character boundary according to Chat's file-name rules before conflict resolution

#### Scenario: Upload result names the actual destination
- **WHEN** a file's upload name differs from its local name after sanitization
- **THEN** the reported upload result identifies the sanitized destination name

#### Scenario: A name cannot be made valid by Chat's sanitizer
- **WHEN** Chat's sanitizer leaves a new upload name invalid under the file-manager or Core naming rules
- **THEN** the file is not uploaded and the user receives a clear error identifying it

### Requirement: ZIP imports sanitize destination paths safely
The system SHALL apply the file naming policy to each ZIP destination path segment after archive safety validation, and SHALL retain the archive's relative structure unless flat import is selected. The system SHALL report each rejected or changed entry and SHALL NOT silently overwrite an unrelated entry due to sanitization.

#### Scenario: ZIP file has forbidden characters
- **WHEN** an archive contains a safe entry `files/a;b.txt`
- **THEN** it is imported as `a_b.txt` and the result identifies that destination

#### Scenario: Existing original name is not changed
- **WHEN** `a;b.txt` already exists and a ZIP entry sanitizes to `a_b.txt`
- **THEN** the existing `a;b.txt` is not renamed, deleted, or overwritten as a consequence of sanitization

#### Scenario: Sanitized destination already exists
- **WHEN** the sanitized destination matches an existing file
- **THEN** the selected skip or overwrite conflict policy applies to the sanitized destination

#### Scenario: Two entries resolve to the same destination
- **WHEN** two ZIP entries resolve to the same sanitized destination
- **THEN** the later entry is reported as a failure rather than silently overwriting the earlier entry

#### Scenario: Sanitization aliases distinct archive folders
- **WHEN** distinct archive folder paths sanitize to the same destination folder
- **THEN** affected entries are reported as failures rather than silently merging unrelated folders

#### Scenario: Unsafe ZIP entry
- **WHEN** an archive entry fails the existing path-traversal or archive safety checks
- **THEN** it is not uploaded, even if sanitizing its name could make it appear safe

### Requirement: New Files folders follow Chat naming validation
The Files view SHALL validate new and renamed folder names using Chat's file-manager naming rules together with Core storage constraints. Invalid names SHALL be rejected with a clear validation message before the folder operation is submitted. Other asset views SHALL retain their own naming rules.

#### Scenario: Invalid folder name
- **WHEN** a user enters a folder name containing a character forbidden by Chat's file-manager rule
- **THEN** the folder action is blocked and a validation message is shown

#### Scenario: Other asset views retain their rules
- **WHEN** a user creates or renames a folder outside the Files view
- **THEN** that view's existing naming validation remains unchanged

### Requirement: Existing Core-valid files remain usable
The Files view SHALL allow normal file operations on already-stored names accepted by DIAL Core, regardless of the stricter policy for new names. Availability SHALL remain subject to the user's permissions, file type, and the operation's normal restrictions. The system SHALL preserve each stored name without silently changing it.

#### Scenario: Existing file with punctuation remains actionable
- **WHEN** a user lists an existing Core-valid file whose name contains `,`, `;`, `&`, `=`, or `%`
- **THEN** it is not disabled solely because of those characters and its applicable actions are available

#### Scenario: Percent characters identify the original file
- **WHEN** a user previews, exports, or moves an existing file whose name contains a literal `%` or `%20`
- **THEN** the operation addresses that exact stored name rather than decoding it into a different name
