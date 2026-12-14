# Tasks

## 1. Confirm Integration Contracts

- [x] 1.1 Confirm the library Copy callbacks and Core copy and authorization contracts and record folder and restriction limitations in `design.md`.

## 2. Source-Preserving Copy Operations

- [x] 2.1 Add authenticated server-side copy operations for movable entities and files, using Core copy with overwrite and preserving source paths; verify success, overwrite, and backend errors in co-located unit tests.
- [x] 2.2 Copy folders through a paginated recursive resource walk, including markers, preserving unrelated destination entries; verify nested resources, folder markers, overwrite requests and read errors in unit tests.

## 3. Destination And Actions

- [x] 3.1 Generalize `apps/ai-dial-admin/src/components/Common/FileManager/MoveDestinationPanel.tsx` for copy mode and add copy-specific i18n; verify destination restrictions, labels, folder browsing, cancellation, and unchanged move behavior in panel tests.
- [x] 3.2 Add Copy to beside Move to in item, folder, tree and bulk actions, respecting read-only and protected-unit restrictions; verify availability and restrictions in file-manager and asset utility tests.
- [x] 3.3 Wire copy execution into `apps/ai-dial-admin/src/components/Common/FileManager/FileManager.tsx` through the shared server action; verify destination refresh, notifications, and failure handling in component tests.

## 4. Unit Coverage

- [x] 4.1 Complete and run focused unit tests for all new and updated code, including all supported entity types, overwrite, permissions, source preservation, and move regression cases; verify each focused test passes.

## 5. Quality Checks

- [x] 5.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; record results.

  All gates passed except the full test suite, which reported one timeout in `CreateApplication.endpoint-validation.spec.tsx`. That test file passed separately. Marked complete for archive at the user's request without a passing full-suite run.
