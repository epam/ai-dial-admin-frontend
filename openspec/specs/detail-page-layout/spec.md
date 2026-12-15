# detail-page-layout Specification

## Purpose

Defines the shared layout and navigation of non-Analytics detail pages across desktop and mobile.

## Requirements

### Requirement: Detail page header
Non-Analytics detail pages SHALL have a 64px header containing route breadcrumbs styled with `dial-h1-text` and 20px separators. The final breadcrumb SHALL show the route-derived ID, followed by a copy control and applicable status badges. Copy SHALL copy exactly the displayed final breadcrumb text.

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

### Requirement: Detail actions and modes
Desktop detail headers SHALL show the existing available actions at the right, with contextual Help last when available. On mobile, actions SHALL remain in the existing fixed bottom bar and Help SHALL remain in the global header. JSON mode SHALL retain its existing action and tab visibility while keeping breadcrumbs and badges visible.

#### Scenario: Desktop actions and Help
- **WHEN** a desktop detail page has available actions and contextual documentation
- **THEN** the actions appear on the right of the header and Help is last

#### Scenario: Mobile actions and Help
- **WHEN** a detail page is viewed on mobile
- **THEN** its existing mobile actions remain in the fixed bottom bar and Help remains in the global header

#### Scenario: JSON mode
- **WHEN** the user switches a detail page to JSON mode
- **THEN** other actions and tabs are hidden as before while breadcrumbs and badges remain visible

### Requirement: Detail tabs and surface
Visible detail tabs SHALL be 40px high and directly follow the header without a gap. The detail surface SHALL directly follow the tabs, or the header when tabs are absent, and use `bg-layer-raised-subtle`, `shadow-md`, and a 12px top-left radius.

#### Scenario: Page with tabs
- **WHEN** a detail page shows tabs
- **THEN** the tabs follow the header without a gap and the detail surface follows the tabs without a gap

#### Scenario: Page without tabs
- **WHEN** a detail page does not show tabs
- **THEN** the detail surface follows the header without a gap

### Requirement: JSON editor surface
When a detail page's JSON editor is enabled, the detail surface SHALL have no padding around the editor.

#### Scenario: JSON editor is enabled
- **WHEN** the user switches a detail page to its JSON editor
- **THEN** the editor fills the detail surface without outer padding

#### Scenario: JSON editor is disabled
- **WHEN** the user switches back from the JSON editor
- **THEN** the normal detail content spacing is restored

### Requirement: Detail content sections
Where a detail surface has a read-only metadata header, that header SHALL have `p-6` and a 2px `stroke-quaternary` bottom divider. The following content SHALL have its own `p-6` without the former top margin or padding gap; sections SHALL NOT receive duplicate padding.

#### Scenario: Metadata and content
- **WHEN** a detail page shows read-only metadata above its content
- **THEN** each section has its own `p-6`, separated by a 2px quaternary divider without extra vertical gap

#### Scenario: Existing banners
- **WHEN** a detail page displays an existing status or notification banner
- **THEN** the banner remains visible in its existing relative position

### Requirement: Publication metadata and property alignment
Publication detail views SHALL display metadata in the same padded metadata section and divider treatment as other detail pages. The following properties SHALL share a single content inset, and standard-width fields including the folder selector SHALL align without duplicate padding. This applies to regular and complex-resource publication views.

#### Scenario: Application approval properties
- **WHEN** an administrator opens the Properties tab of an application approval
- **THEN** publication metadata has the shared metadata spacing and divider, and Author, Folder Storage, ID, Display Name and Version share a left edge and standard field width

#### Scenario: Complex-resource approval properties
- **WHEN** an administrator opens a complex-resource approval's Properties tab
- **THEN** its metadata and properties use the same section alignment without duplicate padding
