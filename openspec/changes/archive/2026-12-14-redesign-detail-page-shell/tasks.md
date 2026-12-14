# Tasks

## 1. Breadcrumbs and shared header

- [x] 1.1 Adapt `src/components/Breadcrumbs/Breadcrumbs.tsx` and its route utilities for the detail header, retaining folder links and collapsed segments and copying the displayed final breadcrumb; confirm the behavior with targeted breadcrumb tests.
- [x] 1.2 Update `src/components/Content/Content.tsx` to suppress the separate mobile breadcrumb only for non-Analytics detail pages; confirm detail, listing and Analytics behavior with targeted tests.
- [x] 1.3 Compose the 64px header in `src/components/EntityHeaderControls/SimpleHeader.tsx` and `AssetHeader.tsx`, placing Copy, existing status badges and desktop read-only indicator in order, with desktop Help last; confirm order and responsive behavior with targeted tests.
- [x] 1.4 Add or update dedicated unit and component tests for every new or changed breadcrumb and shared-header behavior, including encoded IDs, folder navigation, ellipsis, badge states, read-only access, Help and JSON mode; run the affected Vitest files.

## 2. Header variants and actions

- [x] 2.1 Apply the shared header to `ContainersHeader.tsx`, `ImagesHeader.tsx`, `SkillHeader.tsx`, `ConversationHeader.tsx` and `PublicationsHeader.tsx` under `src/components/EntityHeaderControls/`; preserve desktop actions, mobile bottom bars, permission gating and JSON behavior, and confirm with targeted tests.
- [x] 2.2 Adapt specialized Audit and deployment detail views, including `src/components/ActivityAudit/View/Header/Header.tsx`, to the same shell without changing their actions or status logic; confirm representative views with targeted tests.
- [x] 2.3 Add or update dedicated unit and component tests for every changed header variant and specialized view, covering action callbacks, mobile placement, read-only state and status behavior; run the affected Vitest files.

## 3. Detail surface and content

- [x] 3.1 Update `src/components/EntityHeaderControls/Tabs/HeaderTabs.tsx` and detail view containers so tabs and raised surfaces meet the layout contract without gaps; preserve single-tab and JSON visibility and confirm with targeted tests.
- [x] 3.2 Scope the metadata divider and separate section padding in `src/components/EntityHeaderControls/Info/InfoHeader.tsx`, `src/components/Assets/Resources/ResourceInfoHeader.tsx` and their detail callers; preserve embedded and non-detail uses, and confirm with targeted tests.
- [x] 3.3 Apply the surface and content spacing across remaining non-Analytics detail views, preserving Properties-tab status banners, scrolling and mobile action clearance; confirm representative tabbed, untabbed, asset, Audit and deployment views with targeted tests.
- [x] 3.4 Add or update dedicated unit and component tests for every new or updated surface, metadata and view behavior, including excluded shared-component consumers and status banners; run the affected Vitest files.
- [x] 3.5 Remove detail-surface padding around the page JSON editor while retaining normal and embedded editor spacing; confirm both modes with targeted tests.

## 4. Final quality checks

- [x] 4.1 Run `node .claude/skills/ui-kit-review/scan-diff.mjs`, `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck` and `npm run typecheck:specs`; resolve or report failures and justify any UI-kit scan findings.

## Workflow follow-up

- Archive `full-height-desktop-navigation`, then `redesign-listing-page-shell`, before archiving this change so overlapping deltas apply in order.
