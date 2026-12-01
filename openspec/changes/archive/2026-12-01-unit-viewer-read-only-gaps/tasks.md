# Tasks

## 1. File-manager Create menu

- [x] 1.1 In `components/Common/FileManager/FileManager.tsx`, pass the unit-aware `isReadOnly` (not `isReadOnlyAdmin`) to `getToolbarOptions` and update the `useMemo` dependencies. Verify with the "Create menu" cases in `Common/FileManager/tests/FileManager.spec.tsx`: a read-only owning unit yields empty `newActions`, a writable unit keeps them, and a full admin is unchanged.

## 2. Detail views

- [x] 2.1 Call `useEntityReadOnlyAt(ApplicationRoute.AssetsApplications, originalApp.folderId || originalApp._metadata?.folderId)` in `Assets/Entities/Apps/View.tsx`. Verify with the "in unit mode" cases in `Assets/Entities/Apps/tests/View.spec.tsx`: read-only without write, editable with write, folder resolved from `_metadata`.
- [x] 2.2 Call `useEntityReadOnlyAt(ApplicationRoute.AssetsToolsets, originalToolset.folderId || originalToolset._metadata?.folderId)` in `Assets/Entities/Toolsets/View/View.tsx`. Verify with the matching cases in `Assets/Entities/Toolsets/View/tests/View.spec.tsx`.
- [x] 2.3 Call `useEntityReadOnlyAt(ApplicationRoute.Projects, project.folderId)` in `Assets/Artifacts/Projects/View/View.tsx`. Verify with the "in unit mode" cases in `Projects/View/tests/View.spec.tsx`.
- [x] 2.4 Call `useEntityReadOnlyAt(ApplicationRoute.Conversations, conversation.folderId || conversation._metadata?.folderId)` in `Assets/Artifacts/Conversations/View/View.tsx`. Verify with the new `Conversations/View/tests/View.spec.tsx`: read-only, editable, `_metadata` folder, and cleared on unmount.
- [x] 2.5 Add the `_metadata?.folderId` fallback to the existing call in `Assets/Artifacts/Prompts/View/View.tsx`. Verify that the existing Prompts view specs still pass.
- [x] 2.6 In `EntityHeaderControls/Wrappers/ConversationButtonsWrapper.tsx`, read `useIsReadOnlyAdmin` and render no Delete button or `children` when true. Verify with the new `Wrappers/tests/ConversationButtonsWrapper.spec.tsx`: Delete and children are present for a writer and absent when read-only.

## 3. Org-units wording (report item 7)

- [x] 3.1 Reword the `member` mentions in the comments of `utils/auth/user-access.ts` and `models/user-access.ts` to describe a unit seen only as an ancestor or through `read org-units/**`. Verify that no `member` remains in those two files.
- [x] 3.2 Update `utils/auth/tests/user-access.spec.ts`: ancestor units with empty permissions are denied, an org-units read alone is denied, and either beside a unit with `applications: [read]` is unit mode. Verify the spec passes.

## 4. Quality checks

- [x] 4.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test` from the repo root; verify all pass with no new errors. Result: lint and format clean; the only type errors and the 12 failing test files are in `components/Runs/` and come from `@epam/ai-dial-attachment-canvas` and `pdfjs-dist` not being installed locally (22206 other tests pass).

## Workflow follow-up

- Archive the change after review; the `user-org-units-access` delta folds into `openspec/specs/user-org-units-access/spec.md`.
- No browser-verification task, by the user's choice: the scenarios are covered by component tests.
