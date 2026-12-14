# Tasks

## 1. Shared shell and page header

- [x] 1.1 Update `src/components/Content/Content.tsx` and `src/app/[lang]/layout.tsx` to remove shared outer padding on every route and add the desktop 1px navigation gap, preserving mobile breadcrumbs, side panels, scroll containment and floating-action clearance; verify with `Content.spec.tsx` and relevant layout tests.
- [x] 1.2 Add reusable non-Analytics page-header and listing-surface components using the agreed dimensions, tokens, title and action layout; test their rendering, accessibility, responsive behavior and surface variants.
- [x] 1.3 Reuse `Header/HelpButton/HelpButton.tsx` and provide its normalized documentation URL to page headers; test topic/link gating, actions-before-Help ordering, desktop placement and the single mobile global Help control.

## 2. Tabbed asset listings

- [x] 2.1 Update `src/components/Assets/TabbedAssetList/TabbedAssetList.tsx` to use the shared header and immediate 40px source tabs, remove title counts, retain tab badges and move source-appropriate Create into the page header; update and run `TabbedAssetList.spec.tsx` for Public, Platform, config.json, flat Public, single-source, read-only and unit-mode cases.
- [x] 2.2 Update `src/components/Assets/FlatAssetGrid/FlatAssetGrid.tsx` and its listing callers to use the raised listing surface and 56px listing rows without changing picker or dialog grids; test row height, selection, filters, sorting and source-specific behavior.

## 3. File-manager listings

- [x] 3.1 Update `src/components/Common/FileManager/FileManager.tsx` and its options in `utils.ts` to configure separate raised tree/content panes, both shadows, a 1px split, tree-only 12px top-left radius and 56px listing-grid rows using the installed package's existing class hooks; preserve tree sizing and test the passed options.
- [x] 3.2 Scope `src/scss/ag-grid.scss` file-manager styling so the new listing panes are not overridden or clipped while picker and dialog appearances remain unchanged; verify with `FileManager.spec.tsx`, `utils.spec.ts` and affected grid tests.
- [x] 3.3 Add the new single-title page header to standalone Files, Prompts, Conversations, Skills and Projects listings through their existing `Assets/Artifacts/*/List.tsx` and `Assets/BaseAssetList/BaseAssetList.tsx` paths; keep file-manager actions in its toolbar and test each listing's title, controls and permissions.

## 4. Other non-Analytics listings

- [x] 4.1 Adapt page-level uses of `src/components/ListView/List.tsx` and `EntityListView/EntityListView.tsx` to the new header and raised surface, preserving existing Create, Columns and Reset filters behavior; test entity and image listing headers and grid state.
- [x] 4.2 Apply the same page-level treatment and 56px rows to all other non-Analytics listing pages, including Containers, Images, Evaluation, Publications, Activity Audit and Usage Log as applicable; test representative page-specific actions, tab layouts and selection behavior.
- [x] 4.3 Add dedicated unit/component tests for all new and changed listing code, covering both themes, empty/loading states, 56px listing rows and unchanged Analytics, detail and modal grid sizing; run the affected spec files from `apps/ai-dial-admin` with `npx vitest run <file>`.
- [x] 4.4 Make listing-page grids transparent and remove their outer borders and rounded corners while retaining the raised parent surfaces and existing row interactions; verify non-Analytics listings, file-manager grids, and unchanged Analytics, detail and dialog grids with targeted tests.
- [x] 4.5 Remove the file-manager listing grid's own box shadow while preserving the tree and content pane shadows; verify the package props and scoped grid styling.

## 5. System Properties and versions

- [x] 5.1 Add the 64px System Properties page header in `src/components/SystemProperties/SystemProperties.tsx` and `Header.tsx`, moving active-tab Save/Discard controls into it and placing Help last on desktop; test dirty, validation, tab-switch and mobile states.
- [x] 5.2 Move FE, BE and Core version presentation and the existing Core-version editor from `src/components/Footer/Footer.tsx` into the System Properties header; retain Core-only display-only behavior, admin-backed editing and feature-gated data access; test version display and editor flows.
- [x] 5.3 Remove the global footer while preserving `Content` app-status notifications and Core-version refresh behavior; test admin-enabled and Core-only requests and confirm other pages no longer show versions.

## 6. Final quality checks

- [x] 6.1 Run `node .claude/skills/ui-kit-review/scan-diff.mjs` and resolve or justify findings; run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; confirm all gates pass.
  - The UI-kit scan flagged the relocated version-status text as a possible form caption; it is not field helper text and keeps the existing version-display typography.

## Workflow follow-up

- Archive `full-height-desktop-navigation` before syncing or archiving this change so the later `page-layout` and `app-header` requirements remain authoritative.
