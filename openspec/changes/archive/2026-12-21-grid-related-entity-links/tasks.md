## 1. Grid helpers

- [x] 1.1 Add `withColumnLink` to `Grid/columns/name-link-column.ts`, with tests
- [x] 1.2 Add `MultiLinkCellRenderer` and its `EntityLink` / `MultiLinkCellRendererParams` models, with tests

## 2. Related-entity columns

- [x] 2.1 Runs list Test Suite ID (`ListView/Evaluation/List.tsx`), with tests
- [x] 2.2 Analytics Tables source table and Pipelines target and inputs, with tests
- [x] 2.3 Activity Audit resource identifier (analytics and deployment-manager resources only) and parent activity, new tab, with tests
- [x] 2.4 Container source image (`Containers/List/source-image-href.ts`, internal images only) and the image Containers tab, new tab, with tests

## 3. Verification

- [x] 3.1 Run the `spec-browser-verify` skill for this change against the local app: the runs list's test suite link, a pipeline's input links, a container's source image link, the image Containers tab link in a new tab, a dataset's Test Suites tab in the same tab; resolve every `fail` verdict

## 4. Quality checks

- [x] 4.1 Run the touched specs, `npm run typecheck`, `npm run typecheck:specs`, lint and `lint:specs`
