---
# One canonical file, three consumers — each reads its own scoping key and ignores the others:
#   Claude Code (.claude/rules/ui-layout.md)                               -> `paths`
#   Cursor      (.cursor/rules/ui-layout.mdc stubs to here)                -> `globs` / `alwaysApply` / `description`
#   Copilot     (.github/instructions/ui-layout.instructions.md is a copy) -> `applyTo`
# Keep all three glob sets in sync. Edit only here — pre-commit regenerates both mirrors.
description: Page layout rules — header row, breadcrumbs, tabs, overflow menu, tree and content surface, listing grid inset, avatars and icon sizes. Use when editing page headers, listings, detail views, grids or folder trees.
paths:
  - "**/components/**/*Header*.tsx"
  - "**/components/**/View.tsx"
  - "**/components/**/*List.tsx"
  - "**/components/EntityHeaderControls/**/*.tsx"
  - "**/components/Breadcrumbs/**/*"
  - "**/components/ListView/**/*.tsx"
  - "**/components/EntityListView/**/*.tsx"
  - "**/components/Common/ListingSurface/**/*.tsx"
  - "**/components/Common/FileManager/**/*.tsx"
  - "**/components/Common/FolderList/**/*.tsx"
  - "**/components/FoldersStorage/**/*.tsx"
  - "**/components/Assets/**/*.tsx"
  - "**/components/Grid/**/*.tsx"
  - "**/constants/grid-columns/**/*"
  - "**/scss/ag-grid.scss"
globs: "**/components/**/*Header*.tsx, **/components/**/View.tsx, **/components/**/*List.tsx, **/components/EntityHeaderControls/**/*.tsx, **/components/Breadcrumbs/**/*, **/components/ListView/**/*.tsx, **/components/EntityListView/**/*.tsx, **/components/Common/ListingSurface/**/*.tsx, **/components/Common/FileManager/**/*.tsx, **/components/Common/FolderList/**/*.tsx, **/components/FoldersStorage/**/*.tsx, **/components/Assets/**/*.tsx, **/components/Grid/**/*.tsx, **/constants/grid-columns/**/*, **/scss/ag-grid.scss"
applyTo: "**/components/**/*Header*.tsx, **/components/**/View.tsx, **/components/**/*List.tsx, **/components/EntityHeaderControls/**/*.tsx, **/components/Breadcrumbs/**/*, **/components/ListView/**/*.tsx, **/components/EntityListView/**/*.tsx, **/components/Common/ListingSurface/**/*.tsx, **/components/Common/FileManager/**/*.tsx, **/components/Common/FolderList/**/*.tsx, **/components/FoldersStorage/**/*.tsx, **/components/Assets/**/*.tsx, **/components/Grid/**/*.tsx, **/constants/grid-columns/**/*, **/scss/ag-grid.scss"
alwaysApply: false
---

# Page layout

Full rules with the reasons: `docs/ui-guidelines.md`. Analytics grids are exempt from the grid rules.

## Header

- One 64px row: title or breadcrumbs left, actions right, Help last. No second row for buttons.
- Listing → `PageHeader`; detail page → `DetailHeader` through the entity header (`SimpleHeader`, `AssetHeader`, …).
- Title and tabs align by text: `px-6` on the header, `px-3` on the tab row.
- Breadcrumbs name pages and folders only. `public` and the other sources are tabs, never a crumb.
- Declare header buttons with `HeaderActions`, never as raw buttons: only declared actions collapse into the "…"
  menu when they do not fit. The JSON toggle and Help stay outside it.

## Surface

- One raised surface per page body (`ListingSurface`). A folder tree shares it with the content; the only divider is
  a 1px `border-tertiary` line — no gap, own background or shadow.

## Listing grids

- First column: 40px left inset from `.listing-page-grid`; a checkbox, drag or expander column keeps its own. Do not
  set the inset per page. A fixed-width first column needs about 32px more.
- Every row icon is 24px: avatar, folder, unit, file type. Do not pass `iconSize` in a listing.
- Entities other than files get an avatar with two initials (or their own picture), never an icon per entity type.
