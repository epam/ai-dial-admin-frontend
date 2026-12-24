## ADDED Requirements

### Requirement: Detail actions collapse into a menu
When the breadcrumbs of a detail header are at their smallest width and the action buttons do not fit beside them, the header SHALL replace all its action buttons with one icon button that opens a menu of the same actions. The JSON editor toggle, a version selector and Help SHALL stay visible. Menu items SHALL keep the label, icon and disabled state of their buttons, a button with a dropdown SHALL become an item with a submenu, and Delete SHALL be last and marked as destructive. The buttons SHALL return when they fit again.

#### Scenario: Buttons do not fit
- **WHEN** the header is too narrow for the smallest breadcrumbs and all action buttons
- **THEN** one "Show more" button replaces every action button while the JSON editor toggle and Help stay visible

#### Scenario: Menu content
- **WHEN** the user opens that menu on an application with Grafana traces and Try out
- **THEN** it lists Traces in Grafana with its links in a submenu, Try out, and Delete last as a destructive item

#### Scenario: Action from the menu
- **WHEN** the user picks an item in the menu
- **THEN** the same thing happens as when its button is pressed

#### Scenario: Buttons fit again
- **WHEN** the header becomes wide enough
- **THEN** the action buttons are shown again and the "Show more" button is gone

## MODIFIED Requirements

### Requirement: Detail page header
Non-Analytics detail pages SHALL have a 64px header containing route breadcrumbs styled with `dial-h1-text` and 20px separators. The final breadcrumb SHALL show the route-derived ID, followed by a copy control and applicable status badges. Copy SHALL copy exactly the displayed final breadcrumb text. Breadcrumbs SHALL name pages and folders only: the `public` root, which is a tab of the listing, SHALL NOT be a breadcrumb.

#### Scenario: Detail breadcrumb and copy
- **WHEN** a detail page is displayed
- **THEN** its header shows the route breadcrumbs and the final route-derived ID followed by Copy and applicable status badges
- **AND** Copy copies the displayed final breadcrumb text

#### Scenario: Long or folder-based route
- **WHEN** a breadcrumb trail contains intermediate segments or folders
- **THEN** its existing links, folder navigation, decoded labels and collapsed-middle ellipsis behavior remain available

#### Scenario: Mobile breadcrumb
- **WHEN** a non-Analytics detail page is viewed on mobile
- **THEN** the header contains the only detail breadcrumb trail

#### Scenario: Entity in a nested folder
- **WHEN** a detail page shows an entity stored in a folder under `public`
- **THEN** the trail reads the listing, the folders below `public`, then the entity, and each folder opens that folder in the listing

#### Scenario: Entity directly in public
- **WHEN** a detail page shows an entity stored directly in `public`
- **THEN** the trail holds only the listing and the entity

### Requirement: Detail tabs and surface
Visible detail tabs SHALL be 40px high and directly follow the header without a gap, and the text of the first tab SHALL start on the same vertical line as the breadcrumbs. The detail surface SHALL directly follow the tabs, or the header when tabs are absent, and use `bg-layer-raised-subtle`, `shadow-md`, and a 12px top-left radius.

#### Scenario: Page with tabs
- **WHEN** a detail page shows tabs
- **THEN** the tabs follow the header without a gap and the detail surface follows the tabs without a gap

#### Scenario: Page without tabs
- **WHEN** a detail page does not show tabs
- **THEN** the detail surface follows the header without a gap
