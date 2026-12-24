## Why

Design review found that listing and detail pages drift from the design: uneven insets, a folder tree that looks like
a separate card, a breadcrumb for something that is not a page, header buttons that overlap on narrow screens, and a
different icon style and size per entity. The rules were not written down, so new pages repeated the drift.

## What Changes

- Listing grids start their first column 40px from the edge unless it is a selection, drag or expander column.
- Tabs and the page title share one left edge.
- The folder tree and the content share one surface with a 1px line between them.
- The `public` root is no longer a breadcrumb.
- Header actions that do not fit collapse into one "…" menu, on every detail page.
- Every entity except files shows an avatar or its picture; all row icons are 24px. Icons per entity type are removed.
- The rules, including the single header row for breadcrumbs and buttons, are documented in `docs/ui-guidelines.md`
  and applied to the matching files by `.claude/rules/ui-layout.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `listing-page-layout`: tab alignment, shared tree and content surface, first-column inset, row icons.
- `detail-page-layout`: breadcrumbs without the `public` root, tab alignment, actions menu.
- `eval-runs-list`: the pinned Status column is wide enough to hold the first-column inset.

## Impact

- Shared layout components, name cell renderers, grid styles and all entity header wrappers.
- Analytics grids are unchanged. Analytics table and pipeline headers gain the actions menu.
- No API, configuration or dependency changes.
