# Tasks

## 1. Access-aware destinations

- [x] 1.1 Update `apps/ai-dial-admin/src/components/WelcomeView/WelcomeView.tsx` to derive its available groups from the existing menu configuration, disabled-item filtering, and unit-mode filter; verify with focused `WelcomeView.spec.tsx` cases for disabled features, menu items, and unit permissions.
- [x] 1.2 Add deterministic, route-based shortcut selection from those available groups and verify focused tests cover duplicate labels, inaccessible destinations, and absent shortcuts.

## 2. Homepage presentation and search

- [x] 2.1 Adapt `WelcomeView.tsx`, `MenuGroup.tsx`, `i18n.ts`, and `src/locales/en.ts` to the mockup's welcome, shortcut, workspace-card, and tools hierarchy using existing shell and theme tokens; verify focused component tests cover the rendered sections and links.
- [x] 2.2 Add localized, accessible workspace filtering and its empty state to `WelcomeView.tsx`; verify focused tests cover group, description, and destination matches, case-insensitive search, no results, clearing, and preservation of available links.
- [x] 2.3 Preserve configured external links, custom Chat label, the read-only banner, and administrator tool visibility in `WelcomeView.tsx`; verify focused tests cover roles, unit mode, all config-transfer source combinations, optional URLs, and navigation.

## 3. Unit tests

- [x] 3.1 Extend `apps/ai-dial-admin/src/components/WelcomeView/WelcomeView.spec.tsx` and add co-located tests for any new helpers or components, covering every new and updated code path; run `npx vitest run src/components/WelcomeView/WelcomeView.spec.tsx` and any additional focused files from `apps/ai-dial-admin/`.
- [x] 3.2 Split `WelcomeView.tsx` into focused components, restore the original welcome copy and documentation button, return Chat to Quick Actions, and rewrite workspace descriptions; verify the focused welcome and shortcut tests cover the restored controls, group descriptions, and access restrictions.
- [x] 3.3 Restore the separate Admin tools section and make long `MenuGroup.tsx` link lists expandable, with search revealing all links; verify focused component tests cover expansion, search, and action placement.
- [x] 3.4 Replace expansion with single-row workspace carousels and style Admin tools like common-destination cards; verify focused tests cover overflow, navigation, search positioning, and existing access gates.
- [x] 3.5 Animate and align carousel pages to whole link labels, respecting reduced motion, and move Chat beside documentation in `WelcomeHeader.tsx`; verify focused carousel and welcome tests.
- [x] 3.6 Extract `WorkspaceLinkCarousel.tsx`, compact links into measured pages, and place navigation beside the links; verify focused paging, search, and accessibility tests.
- [x] 3.7 Replace homepage surface borders with shadows and verify the welcome, shortcut, workspace, and Admin tools surfaces.
- [x] 3.8 Use one theme accent color for workspace icons and verify it across workspace groups.

## 4. Quality checks

- [x] 4.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures introduced by the change and report any unrelated failures.
