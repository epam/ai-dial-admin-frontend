# Spec Delta

## ADDED Requirements

### Requirement: System Properties page header
System Properties SHALL have a 64px page header with 24px horizontal padding and a level-one title. Its right side SHALL show the existing frontend, backend, and Core version information and the active tab's Save/Discard actions when applicable. On desktop, contextual Help SHALL follow them when available; mobile Help remains in the global header.

#### Scenario: Header shows versions and actions
- **WHEN** an admin opens System Properties and edits a tab
- **THEN** the page header shows the title, available version information and that tab's Save/Discard controls, with desktop Help last when available

#### Scenario: No pending changes
- **WHEN** the active System Properties tab has no pending changes
- **THEN** its Save/Discard controls are absent and the version information remains visible

#### Scenario: Tab controls retain their own behavior
- **WHEN** the user changes tabs with a tab-specific edit or validation error
- **THEN** the new header's Save/Discard controls follow the active tab's existing save, discard, and validation rules

### Requirement: Core version selection in System Properties
The System Properties header SHALL preserve the existing detected, default, and manually set Core-version display and editor when the Admin API is available. A Core-only deployment SHALL show its detected version without backend version or edit controls. Version-selection and save outcomes SHALL retain their existing behavior.

#### Scenario: Admin-backed Core version editor
- **WHEN** an admin opens the Core version control from System Properties with the Admin API enabled
- **THEN** the existing version-selection dialog is available and applies the selected version as before

#### Scenario: Core-only version display
- **WHEN** System Properties is shown without the Admin API
- **THEN** the Core version is display-only and no backend version or Core-version editor is offered

#### Scenario: Other pages do not show versions
- **WHEN** the user opens a page other than System Properties
- **THEN** the former global version footer is absent
