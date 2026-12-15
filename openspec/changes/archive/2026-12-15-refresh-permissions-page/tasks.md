# Tasks

## 1. Permissions shell and details

- [x] 1.1 Update `FoldersStorage/FoldersStorage.tsx` and shared layout components to match the asset tree/detail presentation without collapse-all; verify `FolderList` and rule-context tests cover selection, caret expansion, loading, keyboard navigation, and deep links.
- [x] 1.2 Change `MenuI18nKey.FoldersStorage` in `src/locales/en.ts` to Permissions, preserving the route; verify page, menu, and breadcrumb label tests.
- [x] 1.3 Update `FolderInfoHeader.tsx`, `UnitInfo.tsx`, `FolderInfo.tsx`, and `RulesList.tsx` to remove heading icons and show the supplied `public/images/locker.svg` with the existing message only at the public root; verify root, non-root single-entry, unit, ownership, and header-action tests.
- [x] 1.4 Update `NewUnitButton.tsx` and its localized label to Add unit with a plus icon; verify creation, authorization, and disabled-reason tests retain their behavior.
- [x] 1.5 Update the destructive action in `UnitInfo.tsx` to Delete with a trash icon; verify authorization, confirmation, recursive deletion, blocked-content handling, and success tests remain intact.

## 2. Shared unit marker

- [x] 2.1 Replace `Common/UnitFolderIcon/UnitFolderIcon.tsx` with the supplied `public/images/unit.svg` marker, preserving decorative semantics and sizing; verify folder-list and file-manager tree/grid tests distinguish units and ordinary folders.

## 3. Role subjects and presentation

- [x] 3.1 Adapt `use-unit-roles-draft.ts` and `utils/org-units/role-subjects.ts` so empty specified subjects represent no assignments without a spurious dirty draft; verify load, no-op, clear, save, discard, reload, unknown subjects, and partial-failure tests.
- [x] 3.2 Update `Common/SubjectControl/SubjectControl.tsx` and localized role-specific labels so unit roles offer only the two requested choices without changing policy-assignment validation or labels; verify subject-control, unit-role, and policy-assignment tests.
- [x] 3.3 Update `UnitInfo.tsx` and `UnitRolesCard.tsx` for the Roles heading, unboxed capitalized role titles, and draft-derived EVERYONE, NO ONE, and all-claim-count ASSIGNED badges; verify initial states, count, updates, discard, read-only, and foreign-subject tests.

## 4. Folder and publication rules

- [x] 4.1 Extract or extend the claim-entry and assigned-values pieces of `Common/SubjectControl` for free-text claim, operation, values and Add; verify parsing, duplicate suppression, validation, entry removal, Clear all, focus, and unchanged role/policy behavior in focused tests.
- [x] 4.2 Replace the editable `Rules/Value` flow used by `FoldersStorage/FolderInfo.tsx` and `Publications/View/Permissions.tsx`; verify equal, contain, raw regex with commas, mixed operations, legacy claim names, inherited and read-only rules, draft/save/discard, and publication comparison tests.
- [x] 4.3 Remove `PUBLICATION_FILTERS` and available-attribute plumbing from `src/app/[lang]/layout.tsx` and `RuleFolderContext.tsx`, and remove its entries from `.env.template` and `README.md`; verify both rule editors accept arbitrary claim names without the setting and unaffected provider tests pass.
- [x] 4.4 Align folder connectors with their headings and rule-editor connectors with the input row, recalculating vertical endpoints as panels and assigned values resize; cover collapsed, expanded, editable, and inherited rules.
- [x] 4.5 Show accessible operation icons between claim names and values in assigned rule tags, retaining existing subject tags and remove/clear behavior.

## 5. Unit-test coverage and final checks

- [x] 5.1 Complete focused unit and component tests for all new and updated code, including shared-component regressions, and run the affected Vitest files from `apps/ai-dial-admin`.
- [x] 5.2 Run final quality checks: `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck`, and `npm run typecheck:specs`; resolve change-related failures.
