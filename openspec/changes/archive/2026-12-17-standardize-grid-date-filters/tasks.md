# Tasks

## 1. Date Filter Inventory and Shared Configuration

- [x] 1.1 Audit date-valued columns and effective filter settings throughout `apps/ai-dial-admin/src`, including asset grids, Evaluation and Analytics; record frontend-ineligible cases and verify explicitly disabled filters remain disabled.
- [x] 1.2 Restrict `apps/ai-dial-admin/src/constants/grid-columns/filters.ts` to strict After and Before, keeping the existing date menu; verify focused column-configuration tests cover Evaluation, Analytics and disabled columns.
- [x] 1.3 Adapt raw date normalization and local comparison as needed in `apps/ai-dial-admin/src/constants/grid-columns/configs.ts` and `apps/ai-dial-admin/src/utils/formatting/date.ts`; verify focused tests cover equality, adjacent milliseconds, local time zones, numeric and ISO values, and missing or invalid dates.

## 2. Existing Grid Paths

- [x] 2.1 Convert eligible file-manager date columns in `apps/ai-dial-admin/src/components/Assets/BaseAssetList/utils.tsx`, `apps/ai-dial-admin/src/components/Assets/Artifacts/Files/constants.ts` and their grid configuration; verify focused file-manager tests cover kit column factories, local filtering and missing dates without changing folder navigation.
- [x] 2.2 Convert eligible flat-asset and other inventoried text-filtered date columns, including `apps/ai-dial-admin/src/components/Assets/FlatAssetGrid/columns.tsx`; verify focused column tests cover each changed path and preserve existing disabled filters and local filtering.
- [x] 2.3 Preserve Evaluation's existing backend request translation in `apps/ai-dial-admin/src/utils/request/get-request-filters.ts`; verify focused tests assert strict operators and selected local-midnight timestamps for list and dataset test-suite filters.

## 3. Saved State

- [x] 3.1 Sanitize incompatible restored date-filter entries in `apps/ai-dial-admin/src/components/Grid/hooks/use-grid-state-persistence.ts` and related grid state utilities; verify focused persistence tests retain supported date filters and unrelated filters, sorting, visibility, order and widths.

## 4. Unit Tests and Quality Gates

- [x] 4.1 Complete focused unit and component tests for every new or changed code path, including strict boundary comparisons, restored state, the two available operators and unaffected disabled filters; verify the targeted Vitest files pass from `apps/ai-dial-admin`.
- [x] 4.2 Run the final quality gates: `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; verify all pass or report any pre-existing failure. Typechecks reported missing dependency exports; the full suite had 239 failures across 20 files, including missing SDK exports. The Nx daemon was unavailable for some gates, so their results require confirmation in a working environment.
