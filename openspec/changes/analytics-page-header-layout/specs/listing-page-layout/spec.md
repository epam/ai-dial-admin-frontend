## MODIFIED Requirements

### Requirement: Listing page header
Every listing page, Analytics listing pages included, SHALL have a 64px-high header with 24px horizontal padding and vertically centered contents. Its single page title SHALL be a level-one heading using `dial-h1-text`; the header SHALL NOT show an entity count next to the title. Existing applicable page actions SHALL remain available.

#### Scenario: Header on a listing
- **WHEN** an administrator opens a listing such as Models or Containers
- **THEN** a 64px header displays one level-one title at the left, with 24px horizontal padding and no title-adjacent entity count

#### Scenario: Header on an Analytics listing
- **WHEN** an administrator opens Dashboards, Queries, Sessions, Tables or Pipelines on a desktop screen
- **THEN** a 64px header displays the page's level-one title at the left, with 24px horizontal padding, matching the header of Models

#### Scenario: File-manager title is not duplicated
- **WHEN** an administrator opens a standalone file-manager listing such as Files, Prompts, or Skills
- **THEN** its title appears once in the page header and is not repeated above the tree

## ADDED Requirements

### Requirement: Analytics listing pages use the shared surface
Analytics listing pages — Dashboards (the usage dashboard, a custom dashboard and the telemetry dashboard), Queries (a draft and a saved query), Sessions, Tables and Pipelines — SHALL place their body on the raised listing surface directly below the page header. Page-level actions that previously sat beside the title (such as Create, Backfill, ingest failures, Columns, Create pipeline) SHALL be in the page header before Help. Controls that belong to the content — filters, time range, compare, the dashboard switcher, the Sessions provenance line and summary, a query's own heading row and its actions — SHALL be at the top of the surface. Analytics grids SHALL keep their existing frame and row height.

#### Scenario: Tables actions in the header
- **WHEN** a full admin opens Tables on a desktop screen
- **THEN** Create and the other table-level actions appear in the page header before Help
- **AND** the tables grid sits on the raised surface with its existing frame and row height

#### Scenario: Dashboard controls on the surface
- **WHEN** an administrator opens Dashboards
- **THEN** the page header shows the `Dashboards` title
- **AND** the switcher, time range and compare controls appear at the top of the raised surface, above the widgets

#### Scenario: Query page heading row
- **WHEN** an administrator opens Queries or a saved query
- **THEN** the page header shows the `Queries` title
- **AND** the query's own heading row with its actions is inside the raised surface

#### Scenario: Sessions summary on the surface
- **WHEN** an administrator opens Sessions
- **THEN** the page header shows the `Sessions` title
- **AND** the provenance line, the period summary, the toolbar and the grid are on the raised surface
