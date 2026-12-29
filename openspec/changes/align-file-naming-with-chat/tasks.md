# Tasks

## 1. Naming Policy

- [x] 1.1 Add Files-specific Chat-aligned naming and validation helpers under `apps/ai-dial-admin/src/utils/files/`; cover punctuation, extensions, dotfiles, UTF-8 limits, invalid fallback names and Core restrictions with focused unit tests.
- [x] 1.2 Apply Files-only folder create/rename validation in `apps/ai-dial-admin/src/components/Common/FileManager/utils.ts` and `FileManager.tsx`; verify messages, valid names and unchanged other asset views in component and utility tests.

## 2. Plain Uploads

- [x] 2.1 Sanitize plain upload names before conflict detection and preserve the chosen destination through `FileManager.tsx`, `apps/ai-dial-admin/src/components/Assets/Artifacts/Files/List.tsx`, and multipart submission; test dialog and drag-and-drop behavior and unchanged contents.
- [x] 2.2 Enforce the same resulting-name validation in `apps/ai-dial-admin/src/server/files/import.ts` and the Files import route, and test skip/overwrite, invalid names, per-file results and errors.

## 3. ZIP Imports

- [x] 3.1 Update `apps/ai-dial-admin/src/server/files/import.ts` to sanitize safe ZIP path segments while retaining `zip-import.ts` safety checks, relative paths, flat import and the selected existing-file conflict policy; test resulting paths and unchanged existing original names.
- [x] 3.2 Detect normalized file and directory collisions before any conflicting entry can overwrite or merge another, and report invalid or changed entries; test duplicate targets, aliased folders, flat import, failures, and skip/overwrite against Core.

## 4. Existing File Access

- [x] 4.1 Enable applicable file-manager actions for Core-valid existing names in `FileManager.tsx` without relaxing creation rules or other views; verify punctuation, permissions, file-type restrictions and unaffected views in component tests.
- [x] 4.2 Audit and correct path encoding in `apps/ai-dial-admin/src/app/api/files/preview/route.ts`, `download/route.ts`, `stat/route.ts` and the Files action/Core client paths as needed; test exact `%`, `%20`, punctuation and nested paths through preview, download, export, move and delete.

## 5. Test Coverage

- [x] 5.1 Add or complete unit and component tests for all new and updated code across the naming, upload, ZIP and existing-file paths; run the focused affected test files and confirm their coverage of the spec scenarios.

## 6. Quality Checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures attributable to this change.

Browser verification was offered and declined by the user.
