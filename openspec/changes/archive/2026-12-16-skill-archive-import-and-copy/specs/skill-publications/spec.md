# Spec Delta

## MODIFIED Requirements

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
