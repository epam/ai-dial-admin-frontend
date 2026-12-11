# Tasks

## 1. Alias duplication

- [x] 1.1 Update `apps/ai-dial-admin/src/components/Assets/Modals/DuplicatePlatformAsset.tsx` to read and submit alias `displayName` while retaining other entity field mappings; verify with the targeted duplicate-popup tests in 1.2.
- [x] 1.2 Extend `apps/ai-dial-admin/src/components/Assets/Modals/tests/DuplicatePlatformAsset.spec.tsx` and the flat-grid action tests as needed to cover Public and Platform aliases, edited and unchanged display names, required validation, payload preservation, and application/toolset regressions; run the affected Vitest files.

## 2. Alias topics

- [x] 2.1 Update `apps/ai-dial-admin/src/components/BaseControls/Topics.tsx` to map `AssetsAliases` to `descriptionKeywords`, and add it to alias `View/Properties.tsx` without changing the create wizard; verify with the targeted tests in 2.2.
- [x] 2.2 Extend `BaseControls/tests/Topics.spec.tsx` and `Assets/Entities/Aliases/View/tests/Properties.spec.tsx` and `View.spec.tsx` to cover existing topics, add/remove and clear, validation, save/discard and failure, JSON state, read-only access, and regression of other route mappings; run the affected Vitest files.

## 3. Final quality checks

- [x] 3.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run test`, and `node .claude/skills/ui-kit-review/scan-diff.mjs`; resolve failures or report blockers and justify scan findings.
