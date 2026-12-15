# Proposal

## Why

Continue the application-shell refactoring with a consistent listing-page structure and more usable content space. Bring the deferred contextual Help control back into page headers and move version information to System Properties.

## What Changes

- Remove outer content-shell padding on every page, including Analytics, and leave a 1px gap between desktop navigation and page content.
- Give every non-Analytics listing a 64px `px-6` vertically centered page header, a single `dial-h1-text` title, existing applicable actions, and contextual Help last on desktop when available. Keep Help in the global header only on mobile. Remove title-adjacent counts but retain tab badges.
- Render existing source tabs immediately below their header at 40px high; move Create to the page header where the active source permits it. Public Applications retains its file-manager toolbar and has no Create action in the page header; config.json remains read-only.
- Place listing bodies immediately below the header or tabs on `bg-layer-raised-subtle`, with `shadow-md` and a 12px top-left radius. Use 56px rows for listing-page grids only.
- For file-manager listings, give the tree and content separate raised backgrounds and shadows with a 1px gap; only the tree has the 12px top-left corner. Show the page title once in the new header, not in the tree.
- Remove the global version footer and put the FE, BE and Core versions and existing Core-version edit control in a new System Properties header. Move System Properties Save/Discard there; Help is last when available.

## Non-goals

- Redesign Analytics layouts, Analytics grid rows, modal grids, or grids embedded in detail pages.
- Redesign other detail-page headers or move their Save/Discard and JSON-editor controls in this change.
- Restore desktop breadcrumbs or the read-only badge, change access rules, or alter existing creation, editing, filtering, grid-state, version-selection, or status-polling behavior.
- Change or publish the external file-manager package; use its existing pane and grid styling hooks in this application.

## Capabilities

### New Capabilities

- `listing-page-layout`: Shared visual structure, actions, Help placement, and row sizing of non-Analytics listing pages, including file-manager panes.

### Modified Capabilities

- `page-layout`: Remove the shared outer gutter and distinguish the page surface from raised listing bodies.
- `app-header`: Restore contextual Help in desktop listing and System Properties headers while retaining mobile Help in the global header.
- `tabbed-asset-listings`: Move Create to the page header, remove header counts, and update the tabbed listing layout without changing source behavior.
- `asset-list-grid-state`: Keep file-manager filter and hidden-file controls in the file-manager toolbar rather than the new page header.
- `direct-core-version`: Relocate the existing Core-only and admin-backed version display to System Properties.
- `admin-api-availability`: Remove the global footer while preserving actual admin-gated status checks and Core-only version behavior.
- `system-properties`: Add the page header with version information, Save/Discard, and Help.

## Impact

- Builds on `full-height-desktop-navigation`, which changes the same header and page-layout contracts and should be archived before this change.
- Affects `Content`, `ListView/List`, `TabbedAssetList`, standalone file-manager listings, `Common/FileManager`, listing grids, `Header/HelpButton`, and `SystemProperties`; shared components also serve Analytics, dialogs, and detail views and must not change their internal layouts or row heights.
- The global footer currently exposes versions on other desktop pages; moving it removes that visibility, including for users who cannot access System Properties. Preserve the existing Core-only and admin-backed behavior where the new header is available.
- No backend API or external package changes are expected.
