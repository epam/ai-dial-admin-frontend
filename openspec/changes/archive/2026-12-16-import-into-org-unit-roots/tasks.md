# Tasks

## 1. Destination contract

- [x] 1.1 Check the Core resource and file write contracts used by `src/server/assets/exim.ts` and `src/server/files/import.ts` for direct unit-root writes; record the evidence in `design.md` and identify any blocking backend dependency rather than redirecting the destination.
- [x] 1.2 Add focused tests in `src/server/assets/tests/import-destination.spec.ts` and `src/server/files/tests/import.spec.ts` for nested unit-root destinations and existing hierarchy/flat-import behavior; run those tests.

## 2. Create menu and import flows

- [x] 2.1 Update `src/components/Common/FileManager/FileManager.tsx` to expose the existing route-specific upload actions at unit roots without weakening `isReadOnly`; verify the four requested routes, writable and read-only callers, ordinary folders, and unaffected views in `src/components/Common/FileManager/tests/FileManager.spec.tsx`.
- [x] 2.2 Add component tests for `src/components/Assets/BaseAssetList/BaseAssetList.tsx` and `src/components/Assets/Artifacts/Files/List.tsx` that exercise the menu callback and submission using an exact nested unit-root destination, existing import options, and result notifications; run the focused tests and adjust the existing handlers only if necessary.
- [x] 2.3 Add unit tests for any other new or updated code and run the affected test files; ensure existing import formats, access checks, and folder restrictions remain unchanged.

## 3. Quality checks

- [x] 3.1 Run `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck`, and `npm run typecheck:specs`; resolve failures caused by this change.

Quality checks were run. Lint and formatting passed; the full suite reported 239 failures and both typechecks reported missing exports in installed dependencies. Focused tests for this change passed. The user requested completion and archive with these failures unresolved.
