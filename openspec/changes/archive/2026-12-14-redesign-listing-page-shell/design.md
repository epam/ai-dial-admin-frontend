# Design

## Context

See the proposal and specs for scope. `Content` applies the current outer gutter to every route and owns version/status polling. `TabbedAssetList` combines the tabbed sources, while `ListEntities` is also used in Analytics, detail panes and dialogs. Standalone file-manager pages bypass both. The completed but unarchived `full-height-desktop-navigation` change modifies the same page-layout and Help contracts.

## Goals / Non-Goals

**Goals:** Share the new page chrome without changing the behavior of embedded components. Preserve existing accessibility, feature flags, permissions, grid state, and version/status flows.

**Non-Goals:** Redesign Analytics internals, implement future detail-page headers, alter data contracts, or modify the installed file-manager package.

## Decisions

### Shared shell and page chrome

Remove the outer padding from `Content` for all routes, retaining `overflow-clip`, mobile breadcrumbs, and side-panel layout. Add the 1px separation where desktop navigation and content are adjacent, rather than adding padding around each page. Keep page-owned internal spacing and the existing floating-action clearance.

Provide a reusable page header and listing surface for actual non-Analytics listing pages, composed by `TabbedAssetList`, page-level `ListEntities` uses, and standalone file-manager listings. The header owns one title, page actions, and Help; tabs sit between it and the listing surface. Preserve page-specific actions and selection controls, and remove title-adjacent count rendering while retaining tab badges.

Do not restyle all `ListEntities` or `GridView` uses indiscriminately: those components also serve Analytics, dialogs, and detail sections. Use explicit page-level composition or an opt-in variant so excluded instances keep their existing layout and row height. Prefer the existing UI-kit tabs and buttons over bespoke controls.

### Help configuration and responsive placement

Reuse `Header/HelpButton` and its topic resolution. Supply the existing normalized documentation URL to page headers through an appropriate shared provider or explicit props, without exposing a new environment variable or duplicating URL logic. Only desktop page headers show it; mobile retains the existing global control. Keep Help last after page actions and omit it when no link or topic is available. Preserve its accessible name, focus, expanded state, menu and current-topic behavior.

### File-manager panes and row heights

The installed file manager exposes `treeOptions.containerClassName`, `contentClassName`, `gridClassName` on the tree/content split wrapper, and grid `additionalGridOptions.rowHeight`. Configure these through `Common/FileManager` for listing contexts: individual raised backgrounds and shadows, a 1px split gap, and a 12px top-left radius on the tree only. The tree's container class replaces the library default, so retain its sizing and flex behavior. Scope or adjust the app's existing `.file-manager-grid` border and `!shadow-none` override without changing picker or dialog appearances.

Use 56px for listing grid rows through the relevant page/listing configuration, including Public and flat Applications sources. Do not globally replace `ASSETS_ROW_HEIGHT` or the grid defaults where they also govern pickers, embedded grids, variable-height rows or Analytics. Retain the file manager's own toolbar, navigation, selection and persisted grid state.

Apply a listing-only grid treatment to make the grid background transparent and remove its outer border, radius and shadow; the raised color and shadow remain on the surrounding listing surface or file-manager pane. Keep grid row, selection and hover affordances and do not apply the treatment to Analytics, detail or dialog grids.

### Version information and System Properties

Move the existing version display and Core-version editor from `Footer` into the new System Properties header, alongside the active tab's Save/Discard actions and desktop Help last. Keep the existing Core-only display-only path and admin-backed editor, including their current APIs and failure handling. Separate version presentation from `Content`'s app-status polling: keep status notifications and the existing Core-version refresh behavior, and avoid introducing requests to the Admin backend in Core-only mode. Preserve each System Properties tab's independent dirty state, validation, save and discard actions.

Users without access to System Properties lose the globally visible version footer, as agreed. Removing the footer must not inadvertently remove global app-status notifications.

## Risks / Trade-offs

- [Global padding removal affects non-listing and Analytics pages] → Cover shell behavior across routes and viewports while leaving page-internal Analytics styling and grids unchanged.
- [Shared list or file-manager styling leaks into pickers, modals or details] → Scope styles and 56px row height to page-level listings; cover excluded contexts and stored grid state.
- [Library defaults or clipping conceal the 1px gap or shadows] → Retain tree sizing when replacing its class, use the supported split/content hooks, and ensure the shadow is not clipped by ancestor overflow.
- [Moving Help or versions duplicates mobile controls, breaks context or drops permissions] → Reuse the existing topic and version flows, condition desktop/mobile rendering, and test full-admin, restricted and Core-only modes.
- [The navigation change and this change both modify durable specs] → Archive `full-height-desktop-navigation` first, then sync/archive this change so the newer page-layout and Help deltas win.

## Migration Plan

Apply the shell, all non-Analytics listing page variants, and the System Properties version relocation together so no pages are left with half of the new layout. No backend migration is needed; rolling back restores the previous chrome and footer. Archive the preceding navigation change before this change.
