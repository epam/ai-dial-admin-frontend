# page-layout Specification

## Purpose
Defines the application shell's shared surfaces, page-level card boundaries and outer spacing around page
content across desktop and mobile viewports.
## Requirements
### Requirement: Page, header and menu share one surface

The base page surface inside the application shell SHALL have the same background as the left menu and, where present below the `lg` breakpoint, the header, in every theme, including a theme served by the themes service. Listing content panes SHALL use the raised surface specified by `listing-page-layout`; non-Analytics detail surfaces SHALL use the raised surface specified by `detail-page-layout`.

#### Scenario: Background matches the header and the menu
- **WHEN** a page inside the shell is shown below the `lg` breakpoint
- **THEN** the base background behind the page is the same as the background of the header and of the left menu

#### Scenario: Served theme keeps the match
- **WHEN** the themes service changes the shell surface
- **THEN** the base page background, the left menu, and the mobile header follow it

#### Scenario: Desktop page and menu share a surface
- **WHEN** a page inside the shell is shown at `lg` or wider
- **THEN** the base page background matches the left menu without a global header

### Requirement: Pages have no page-level card

A page rendered inside the shell SHALL NOT add a card around the whole page. Entity details, Import Config, Export Config, Folders Storage, activity audit and system rollback pages, System Properties, Usage Log, Analytics pages, Telemetry dashboard, Run Compare retain their own internal surfaces. Error, 403, 404 and maintenance pages SHALL render the UI kit full-page state (`StateScreen`): an icon badge, a level-one heading naming the state, a description and, on the 404 page, the "Home Page" and "Go Back" actions, inside a landmark named by that heading, with no card of their own. Listing bodies SHALL use the raised surface specified by `listing-page-layout` without wrapping the page header in a card. Non-Analytics detail bodies SHALL use the surface specified by `detail-page-layout` without wrapping the header and tabs in a card.

#### Scenario: Entity list without a card
- **WHEN** an entity list such as Containers is shown
- **THEN** its header is outside the raised listing body and no card wraps the whole page

#### Scenario: Entity detail view without a card
- **WHEN** an entity detail view such as a container is shown
- **THEN** its header and tabs are outside the raised detail surface and no card wraps the entire page

#### Scenario: Error page without a card
- **WHEN** the 404 page is shown inside the shell
- **THEN** no card wraps the entire page

#### Scenario: Forbidden page is a named full-page state
- **WHEN** a caller without access opens an Admin page that resolves to the 403 page
- **THEN** a landmark named "Access Forbidden" shows that level-one heading, the reason and the advice to contact the administrator, with no card around it

### Requirement: Content keeps a single margin from the shell

The shared content shell SHALL apply no outer page padding on any viewport or page, including Analytics. At desktop widths the page area SHALL be separated from the main navigation by 1px. Existing page-internal spacing and the mobile header and breadcrumbs SHALL remain unless explicitly changed by a page requirement. An entity view's floating action bar on small screens SHALL NOT cover the view's content.

#### Scenario: Same margin on every page
- **WHEN** an entity list and an entity detail view are shown at the same desktop width
- **THEN** neither has an outer shell padding and each is separated from the navigation by 1px

#### Scenario: Mobile margin kept
- **WHEN** a page is shown on a phone-sized viewport
- **THEN** the shell adds no outer page padding, while the mobile header and page-internal spacing remain available unless a page requirement changes them

#### Scenario: Floating actions do not cover content
- **WHEN** an entity detail view is shown on a small viewport and scrolled to the bottom
- **THEN** the last section of the view is not covered by the floating action bar

#### Scenario: No horizontal scroll from the layout
- **WHEN** an entity detail view or a conversation is shown
- **THEN** the page does not scroll horizontally unless a grid's own columns are wider than the page

#### Scenario: Analytics uses the same outer shell
- **WHEN** an Analytics page is shown
- **THEN** the shell adds no outer page padding without changing the page's own layout or grids

### Requirement: Nested surfaces stay distinguishable

An element inside a page that is presented as a separate surface (a card, a pane, a panel, a grid) SHALL remain
visually distinguishable from the page surface without the card.

#### Scenario: Card on the page surface keeps a boundary

- **WHEN** a page shows a card-like element, such as an Export Config selection pane or a metric card
- **THEN** the element's edge is visible against the page surface

#### Scenario: Grid and accordions keep their edges

- **WHEN** a page shows a grid or a collapsible section
- **THEN** the grid and the section remain visibly bounded on the page surface

