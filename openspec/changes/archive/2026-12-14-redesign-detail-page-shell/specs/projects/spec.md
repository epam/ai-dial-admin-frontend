# Spec Delta

## MODIFIED Requirements

### Requirement: Project detail view has a single Properties tab with read-only metadata
The system SHALL render a project's detail page with one `Properties` tab and no other tab; because it is the only tab, the tab bar itself SHALL NOT be drawn (an entity view hides a tab bar holding a single tab). It SHALL show the project's path, author and created/updated dates read from Core, a disabled `Name` input holding the project's name (its last path segment), and no destination-folder field. A project that no longer exists SHALL render the standard not-found page. Route breadcrumbs SHALL reflect the project's folder path in the detail header at all viewport sizes.

#### Scenario: Properties shows read-only metadata and a disabled name
- **WHEN** a user opens a project
- **THEN** the path, author and dates are shown, `Name` is shown disabled, and no tab bar or folder field is present

#### Scenario: A missing project renders not-found
- **WHEN** a user opens a path that no longer resolves to a project
- **THEN** the standard not-found page is rendered

#### Scenario: Project breadcrumbs on mobile
- **WHEN** a user opens a project below `lg`
- **THEN** the detail header shows the only route breadcrumb trail and it reflects the project's folder path

#### Scenario: Project breadcrumbs on desktop
- **WHEN** a user opens a project at `lg` or wider
- **THEN** the detail header shows route breadcrumbs reflecting the project's folder path
