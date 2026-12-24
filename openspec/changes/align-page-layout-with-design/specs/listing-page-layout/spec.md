## ADDED Requirements

### Requirement: Listing grid first-column inset
The first column of a non-Analytics listing-page grid SHALL have a 40px left inset in its header, filter row and rows. When the first column is a selection, drag or expander column, that column SHALL keep its own inset.

#### Scenario: Grid without checkboxes
- **WHEN** a listing grid with no selection column is shown
- **THEN** the first column's header and cell content start 40px from the grid's left edge and its header is readable

#### Scenario: Grid with checkboxes
- **WHEN** a listing grid with a selection column is shown
- **THEN** the selection column keeps its existing inset and no other column gains the 40px inset

### Requirement: Listing row icons
Every row icon in a non-Analytics listing grid (avatar, folder, unit and file type) SHALL be 24px. An entity other than a file SHALL be shown with its own picture when it has one, and otherwise with an avatar holding the first letters of the first two words of its name. A listing SHALL NOT show an icon that stands for the entity type.

#### Scenario: Entity in a folder listing
- **WHEN** an application, prompt, skill, project, toolset or conversation without a picture is listed
- **THEN** its row shows a 24px avatar with its initials

#### Scenario: Mixed rows have one icon size
- **WHEN** folders, units and entities are listed together
- **THEN** all their icons are 24px

#### Scenario: Files keep file-type icons
- **WHEN** a file is listed
- **THEN** its row shows a 24px file-type icon and no avatar

## MODIFIED Requirements

### Requirement: Listing source tabs
When a non-Analytics listing has a source tab row, the row SHALL be 40px high and immediately follow its page header without a gap. The text of the first tab SHALL start on the same vertical line as the page title. Existing tab labels, badges, selection, and availability SHALL remain unchanged. A listing with no tab row SHALL place its body immediately after the header.

#### Scenario: Tabs follow the header
- **WHEN** Assets Applications is shown with its source tabs
- **THEN** the 40px tab row follows the page header without spacing and retains the existing source badges

#### Scenario: A single-source listing has no tabs
- **WHEN** Platform Keys is shown without a source tab row
- **THEN** its body starts immediately below the page header

#### Scenario: Title and tabs are aligned
- **WHEN** a listing with source tabs is shown
- **THEN** the first letter of the page title and the first letter of the first tab start at the same horizontal position

### Requirement: File-manager listing panes
A file-manager listing, and the permissions page, SHALL render the folder tree and the content on one shared surface with `bg-layer-raised-subtle`, `shadow-md` and a 12px top-left radius. The tree and the content SHALL be separated only by a 1px border line, with no gap, separate background or shadow between them. File-manager controls and folder behavior SHALL remain available.

#### Scenario: Public Applications panes
- **WHEN** the Public tab of Assets Applications is shown with the tree visible
- **THEN** the tree and the content have the same background and only a 1px line separates them

#### Scenario: Standalone file manager
- **WHEN** a file-manager listing without source tabs, such as Files or Prompts, is shown
- **THEN** its tree and content sit on the same single raised surface

#### Scenario: File-manager actions remain inside the content pane
- **WHEN** the Public Applications tab is shown
- **THEN** its file-manager toolbar retains its existing actions and no page-header Create action is shown

### Requirement: Listing grids have no separate frame
Every listing-page grid SHALL have a transparent background and no outer border, rounded corners, or box shadow, allowing the surrounding listing surface to remain visible. This SHALL NOT change the appearance of grids embedded in detail views, dialogs, or Analytics pages.

#### Scenario: A listing grid uses the surrounding surface
- **WHEN** an administrator opens a non-Analytics listing grid
- **THEN** the grid has no separate background, outer border, rounded corners, or box shadow and the raised listing surface remains visible

#### Scenario: A file-manager grid has no shadow
- **WHEN** a file-manager listing is shown
- **THEN** its grid has no box shadow and the shared listing surface remains visible

#### Scenario: Embedded grids keep their existing frame
- **WHEN** a grid is displayed inside a detail view, dialog, or Analytics page
- **THEN** its existing background and frame remain unchanged
