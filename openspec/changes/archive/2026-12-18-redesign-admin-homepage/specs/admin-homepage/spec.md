## ADDED Requirements

### Requirement: Homepage presents an admin launchpad
The Home page SHALL present the original welcome copy, configured documentation and Chat buttons, available shortcuts, searchable workspace groups, and Admin tools when available. Each group SHALL have a localized description of its purpose. The layout SHALL adapt to the available width and use the active theme and existing application shell. Admin tools SHALL use the same card treatment as common-destination shortcuts. Workspace group icons SHALL use the same theme accent color as shortcut and Admin tools icons.

#### Scenario: Administrator opens Home
- **WHEN** an administrator opens the Home page
- **THEN** the page shows the original welcome copy, available header actions and shortcuts, and workspace groups in a responsive layout
- **AND** Admin tools use the common-destination card style when available
- **AND** welcome and destination cards use shadows rather than borders

#### Scenario: Workspace group descriptions
- **WHEN** a workspace group is shown
- **THEN** its description explains the group's purpose rather than merely listing its destinations

#### Scenario: Workspace icon colors
- **WHEN** workspace groups are shown
- **THEN** their icons use the same theme accent color as the shortcut and Admin tools icons

#### Scenario: Application theme changes
- **WHEN** the user changes the application's theme
- **THEN** the Home page uses that theme without requiring a separate homepage theme control

### Requirement: Homepage destinations follow available navigation
Workspace groups and their links SHALL be derived from the same feature-enabled, configured and access-filtered destinations as the main navigation. Shortcuts SHALL only link to destinations present in that filtered set. Empty groups and unavailable shortcuts SHALL be omitted. Activating a destination SHALL navigate to its corresponding application route.

#### Scenario: Disabled navigation items
- **WHEN** a destination or its group is disabled by configuration or feature flags
- **THEN** it is absent from the workspace cards and shortcuts

#### Scenario: Unit user sees permitted destinations
- **WHEN** a unit-mode user opens the Home page
- **THEN** the workspace cards and shortcuts contain only destinations the user's unit access permits in the main navigation
- **AND** groups with no permitted destinations are absent

#### Scenario: Open an available destination
- **WHEN** the user activates a workspace link or shortcut
- **THEN** the application navigates to that destination's route

### Requirement: Workspace groups can be searched
The Home page SHALL provide a labeled search control that filters workspace groups by case-insensitive, trimmed text matching their displayed group name, description or destination labels. Matching groups SHALL retain their available destination links. Clearing the search SHALL restore all available groups, and no matches SHALL show a localized empty state.

#### Scenario: Find a destination
- **WHEN** a user searches for part of an available destination's displayed name
- **THEN** its workspace group remains visible with its available links
- **AND** nonmatching groups are hidden

#### Scenario: No matching groups
- **WHEN** the search text matches no available workspace group or destination
- **THEN** a localized no-results message is displayed

#### Scenario: Clear search
- **WHEN** the user clears the search text
- **THEN** all available workspace groups are displayed again

### Requirement: Workspace links use a single-row carousel
Workspace cards SHALL present all destinations in an accessible single-row carousel. Rows SHALL snap to pages of whole links, wrap oversized labels, and animate unless reduced motion is requested. Localized controls beside the links SHALL identify the card and navigate overflowing rows, disabling at their edges. Search SHALL bring the first matching link into view without scrolling the page.

#### Scenario: Navigate an overflowing row
- **WHEN** a workspace link row overflows
- **THEN** previous and next controls allow the user to scroll through its destinations
- **AND** the control at each edge is disabled
- **AND** resting pages show whole link labels, wrapping any label wider than the row

#### Scenario: Reduced motion
- **WHEN** a user requests reduced motion
- **THEN** carousel navigation does not use smooth scrolling

#### Scenario: Links fit in the row
- **WHEN** all workspace links fit in the available row width
- **THEN** carousel navigation controls are absent

#### Scenario: Search for an offscreen destination
- **WHEN** a search matches an offscreen destination in a card
- **THEN** the first matching destination is brought into view within the row
- **AND** the card retains its other available links

### Requirement: Existing homepage access and external links remain available
The Home page SHALL retain the read-only administrator banner when applicable. Configured documentation and DIAL Chat SHALL appear together in the welcome area, including for users without administrator actions, using Chat's configured label. Both links SHALL open in a new tab. System properties SHALL be offered only to full administrators outside unit mode. Import and export SHALL follow the `admin-api-availability` capability.

#### Scenario: Read-only administrator
- **WHEN** a read-only administrator opens the Home page
- **THEN** the read-only banner is visible and administrator-only tools are absent

#### Scenario: Chat remains available without administrator actions
- **WHEN** DIAL Chat is configured and administrator-only actions are unavailable
- **THEN** the welcome area shows the configured Chat button without exposing administrator-only actions

#### Scenario: Optional external links
- **WHEN** documentation or DIAL Chat is not configured
- **THEN** the corresponding external link is absent

#### Scenario: Configured external link
- **WHEN** the user activates a configured documentation or DIAL Chat link
- **THEN** its configured destination opens in a new tab

#### Scenario: System properties in unit mode
- **WHEN** a user is in unit mode
- **THEN** the Home page does not show System properties
