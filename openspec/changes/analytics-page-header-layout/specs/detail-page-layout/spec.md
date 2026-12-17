## MODIFIED Requirements

### Requirement: Detail page header
Detail pages, Analytics detail pages included, SHALL have a 64px header containing route breadcrumbs styled with `dial-h1-text` and 20px separators. The final breadcrumb SHALL show the route-derived ID, followed by a copy control and applicable status badges. Copy SHALL copy exactly the displayed final breadcrumb text.

#### Scenario: Detail breadcrumb and copy
- **WHEN** a detail page is displayed
- **THEN** its header shows the route breadcrumbs and the final route-derived ID followed by Copy and applicable status badges
- **AND** Copy copies the displayed final breadcrumb text

#### Scenario: Analytics detail breadcrumb
- **WHEN** an administrator opens a table, a pipeline or a session from its Analytics listing
- **THEN** the header shows the listing name and the opened record's route ID as breadcrumbs, such as `Tables > <table name>`, followed by Copy
- **AND** the listing breadcrumb returns to that listing

#### Scenario: Long or folder-based route
- **WHEN** a breadcrumb trail contains intermediate segments or folders
- **THEN** its existing links, folder navigation, decoded labels and collapsed-middle ellipsis behavior remain available

#### Scenario: Mobile breadcrumb
- **WHEN** a detail page is viewed on mobile
- **THEN** the header contains the only detail breadcrumb trail

## ADDED Requirements

### Requirement: Analytics detail header content
On an Analytics detail page the detail header SHALL carry the record's status badges after Copy and the page's existing actions at the right, with contextual Help last when available. The record's name SHALL NOT be repeated as a separate heading under the header. Analytics detail pages SHALL NOT gain a mobile bottom action bar; their actions stay in the header.

#### Scenario: Table detail header
- **WHEN** a full admin opens an active table on a desktop screen
- **THEN** the header shows `Tables > <table name>`, Copy, the table's status and restriction badges, and the table's actions such as Add columns, Add rows, Connect and Delete table, with Help last
- **AND** the table name is not shown again as a heading below the header

#### Scenario: Pipeline detail header
- **WHEN** a full admin opens a pipeline on a desktop screen
- **THEN** the header shows `Pipelines > <pipeline name>`, Copy, the enabled and runtime badges, and the pipeline's actions such as Disable pipeline and Delete pipeline, with Help last

#### Scenario: Analytics detail content on the surface
- **WHEN** an Analytics detail page is shown
- **THEN** its tabs, if any, follow the header without a gap and its content sits on the raised detail surface
