# Tasks

## 1. Publication spacing (#5863)

- [x] 1.1 Update `Publications/View/InfoHeader.tsx`, `TabsContent.tsx`, and `ComplexResourceTabsContent.tsx` to apply the shared metadata and content section contract to publication details.
- [x] 1.2 Adjust `Publications/Properties/BaseProperties.tsx` and the relevant publication property and reused asset-property composition so standard-width fields, including Folder Storage and its button, align without nested padding across resource types.

## 2. Listing filters (#5860)

- [x] 2.1 Inspect the actual listing-grid filter popup parent and theme inheritance, then update `src/scss/ag-grid.scss` or the appropriately scoped grid theme to make filter popups opaque in both themes without changing listing surfaces or other grids.

## 3. Evaluation page layout

- [x] 3.1 Apply the shared page-header and raised-surface layout to Run Comparison and System Health without changing tab behavior.

## 4. Unit tests

- [x] 4.1 Add or update unit/component tests for publication alignment and Evaluation page surfaces.

## 5. Quality checks

- [x] 5.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures caused by this change.
