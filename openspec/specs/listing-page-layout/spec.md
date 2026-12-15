# listing-page-layout Specification

## Purpose

Defines the common page header, tabs, surfaces, and row sizing for non-Analytics listing pages.

## Requirements

### Requirement: Listing page header
Every non-Analytics listing page SHALL have a 64px-high header with 24px horizontal padding and vertically centered contents. Its single page title SHALL be a level-one heading using `dial-h1-text`; the header SHALL NOT show an entity count next to the title. Existing applicable page actions SHALL remain available.

#### Scenario: Header on a listing
- **WHEN** an administrator opens a listing such as Models or Containers
- **THEN** a 64px header displays one level-one title at the left, with 24px horizontal padding and no title-adjacent entity count

#### Scenario: File-manager title is not duplicated
- **WHEN** an administrator opens a standalone file-manager listing such as Files, Prompts, or Skills
- **THEN** its title appears once in the page header and is not repeated above the tree

### Requirement: Contextual Help is the last header item
At `lg` and wider, a listing SHALL show contextual Help as the last item in its page header when the configured documentation link and page topic are available. Other header actions SHALL precede Help. Below `lg`, Help SHALL remain only in the global mobile header.

#### Scenario: Desktop Help follows actions
- **WHEN** a desktop listing has a configured Help topic and an available Create action
- **THEN** Create precedes Help and Help is the last header item

#### Scenario: Help is unavailable
- **WHEN** no documentation link or page topic exists
- **THEN** the listing header shows no Help button

#### Scenario: Mobile has one Help control
- **WHEN** a listing is shown below `lg` with Help available
- **THEN** Help appears in the global mobile header and not in the listing page header

### Requirement: Listing source tabs
When a non-Analytics listing has a source tab row, the row SHALL be 40px high and immediately follow its page header without a gap. Existing tab labels, badges, selection, and availability SHALL remain unchanged. A listing with no tab row SHALL place its body immediately after the header.

#### Scenario: Tabs follow the header
- **WHEN** Assets Applications is shown with its source tabs
- **THEN** the 40px tab row follows the page header without spacing and retains the existing source badges

#### Scenario: A single-source listing has no tabs
- **WHEN** Platform Keys is shown without a source tab row
- **THEN** its body starts immediately below the page header

### Requirement: Listing content surface
The body of a non-file-manager listing SHALL start immediately after its header or tabs on `bg-layer-raised-subtle`, with `shadow-md` and a 12px top-left corner. Other corners SHALL NOT acquire this new top-left radius.

#### Scenario: Platform content follows tabs
- **WHEN** the Platform tab of Assets Applications is shown
- **THEN** its raised, shadowed content surface with a 12px top-left corner starts immediately below the tabs

### Requirement: File-manager listing panes
A file-manager listing SHALL render separate tree and content panes, each with `bg-layer-raised-subtle` and `shadow-md`, separated by a 1px gap showing the underlying surface. Only the tree pane SHALL receive the new 12px top-left radius. File-manager controls and folder behavior SHALL remain available.

#### Scenario: Public Applications panes
- **WHEN** the Public tab of Assets Applications is shown with the tree visible
- **THEN** the tree and content are separate raised, shadowed panes with a 1px differently colored gap, and only the tree has a 12px top-left corner

#### Scenario: File-manager actions remain inside the content pane
- **WHEN** the Public Applications tab is shown
- **THEN** its file-manager toolbar retains its existing actions and no page-header Create action is shown

### Requirement: Listing grid row height
Rows in non-Analytics listing-page grids, including the Applications Public, Platform, and config.json grids, SHALL be 56px high. This SHALL NOT alter Analytics grids or grids embedded in detail views or dialogs.

#### Scenario: Applications source rows
- **WHEN** the user views rows on the Public, Platform, or config.json Applications tab
- **THEN** the listing's grid rows are 56px high

#### Scenario: Embedded and Analytics grids retain sizing
- **WHEN** a grid is shown inside a detail view, dialog, or Analytics page
- **THEN** its existing row-height behavior remains unchanged

### Requirement: Listing grids have no separate frame
Every listing-page grid SHALL have a transparent background and no outer border, rounded corners, or box shadow, allowing the surrounding listing surface to remain visible. This SHALL NOT change the appearance of grids embedded in detail views, dialogs, or Analytics pages.

#### Scenario: A listing grid uses the surrounding surface
- **WHEN** an administrator opens a non-Analytics listing grid
- **THEN** the grid has no separate background, outer border, rounded corners, or box shadow and the raised listing surface remains visible

#### Scenario: A file-manager grid has no shadow
- **WHEN** a file-manager listing is shown
- **THEN** its grid has no box shadow while the separate tree and content pane shadows remain

#### Scenario: Embedded grids keep their existing frame
- **WHEN** a grid is displayed inside a detail view, dialog, or Analytics page
- **THEN** its existing background and frame remain unchanged

### Requirement: Evaluation page surfaces
Run Comparison and System Health SHALL use the shared page header and raised content surface, with their existing content inside the surface.

#### Scenario: Evaluation page layout
- **WHEN** an administrator opens Run Comparison or System Health
- **THEN** the page title appears in the shared header and the page content appears on the raised surface

### Requirement: Listing filter popups have opaque backgrounds
Column filter popups on listing grids SHALL use an opaque surface appropriate to the active theme so underlying grid content cannot show through. Listing grids SHALL retain their transparent, frameless surface and existing filtering behavior; embedded and Analytics grid styling SHALL remain unchanged.

#### Scenario: Filter popup in either theme
- **WHEN** an administrator opens a column filter in Runs or Models in light or dark theme
- **THEN** the popup has an opaque themed background and its controls are readable without row content showing through

#### Scenario: Listing grid surface remains frameless
- **WHEN** a listing filter is closed
- **THEN** the listing grid retains its transparent background and has no separate frame
