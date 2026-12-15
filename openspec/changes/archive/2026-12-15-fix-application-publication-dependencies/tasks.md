# Tasks

## 1. Publication Preparation

- [x] 1.1 Verify the Core review-copy read, conditional update, approval and consent contracts in `src/server/core/asset-api.ts` and `src/server/entities/core-publications-api.ts`; document the supported sequencing and concurrency protection in `design.md` before implementing it.
- [x] 1.2 Implement the eligible-application preparation and approval flow in `src/server/entities/core-publications-api.ts` and its publication helpers, reusing `DEFAULT_STAR_DEPENDENCY`; verify it preserves the current declaration and skips existing `all` IDs and stars.
- [x] 1.3 Add dedicated unit tests in `src/server/entities/tests/core-publications-api.spec.ts` and any new helper spec for empty and populated declarations, ID and star skips, the 100-entry limit, concurrent updates, failures, retries, consent, other resource types and unpublish; run those tests.
- [x] 1.4 Update `src/components/EntityHeaderControls/Wrappers/PublicationsButtonsWrapper.tsx` as needed to report preparation or approval errors and refresh the review after partial success; add and run component tests for the resulting notifications and navigation.

## 2. Request Row Actions

- [x] 2.1 Update `src/components/Assets/Entities/Apps/ResourceDependencies/Requests.tsx` to use stable current-state handlers and `link_id` matching like `DelegatedLinks.tsx`; verify edits, duplicates and removals preserve current requests and links.
- [x] 2.2 Add dedicated regression tests in `src/components/Assets/Entities/Apps/ResourceDependencies/tests/ResourceDependencies.spec.tsx` retaining grid callbacks and row objects across save and rerender; run them for edit, duplicate, remove, limits and star restrictions.

## 3. Quality Checks

- [x] 3.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures attributable to this change.
