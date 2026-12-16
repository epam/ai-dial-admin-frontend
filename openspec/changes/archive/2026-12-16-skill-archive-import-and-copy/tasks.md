# Tasks

## 1. Safe skill archive import

- [x] 1.1 Add bounded ZIP extraction and archive-relative path validation using the security controls in `apps/ai-dial-admin/src/server/zip/zip-safety.ts` at an appropriate trusted boundary; verify valid nested entries and rejected unsafe, corrupt, empty and oversized archives with focused unit tests.
- [x] 1.2 Extend `Skills/Explorer/models.ts`, `use-skill-upload-candidates.ts` and `SkillUploadDialog.tsx` to review extracted files with explicit paths, existing size/manifest validation and conflict resolution; verify focused candidate and dialog tests.
- [x] 1.3 Add archive actions to `Skills/Explorer/add-menu-items.tsx`, `SkillAddMenu.tsx` and `SkillExplorer.tsx`, preserving target folders, staged Save/Discard, read-only restrictions and localized errors; verify focused explorer/menu tests.
- [x] 1.4 Add dedicated unit and component tests for all new and updated archive code, including publication save order, cancellation, root manifest, collision handling, limits and traversal; run the affected Vitest files from `apps/ai-dial-admin`.

## 2. Copy skills and grouping folders

- [x] 2.1 Extend `apps/ai-dial-admin/src/server/folders/folders-core.ts` and `src/app/[lang]/folders-storage/actions.ts` for whole-skill resource copy and paginated recursive skill-folder enumeration; verify focused tests for nested paths, overwrite, errors and partial writes.
- [x] 2.2 Update `apps/ai-dial-admin/src/components/Common/FileManager/FileManager.tsx` and `src/components/Assets/constants.ts` to offer skill row, folder-tree and bulk Copy to without enabling Move or changing Projects; verify focused file-manager and action-allowlist tests.
- [x] 2.3 Ensure `MoveDestinationPanel.tsx` and the copy flow support authorized organization-unit destinations while retaining protected-source, same-folder and descendant restrictions; verify focused picker and file-manager tests.
- [x] 2.4 Add dedicated unit tests for all new and updated copy code, including whole-bundle URLs, multiple metadata pages, unit permissions, destination collision, read-only behavior, errors, partial results and refresh; run the affected Vitest files from `apps/ai-dial-admin`.

## 3. Final quality checks

- [x] 3.1 Run `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck` and `npm run typecheck:specs`; resolve failures caused by this change and report any unrelated failures.
