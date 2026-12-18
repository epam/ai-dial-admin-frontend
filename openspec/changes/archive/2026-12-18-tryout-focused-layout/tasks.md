# Tasks

## 1. Try Out Session and Navigation

- [x] 1.1 Update `src/context/AppContext.tsx` and `src/components/TryOut/hooks/use-try-out-sidebar.ts` to track an explicit Try Out session, temporarily collapse navigation without changing its persisted preference, and restore state on close or replacement; verify expanded, collapsed, repeated-open, and non-Try-Out transitions with focused tests.
- [x] 1.2 Route deployment, toolset, evaluation, and test-case-list Try Out open/cleanup paths through the session lifecycle in `src/components/TryOut`, `src/components/Tools`, and `src/components/TestSuites`; verify close, unmount, navigation, replacement, and stale cleanup with focused tests.
- [x] 1.3 Update `src/components/Header/SidebarToggle.tsx` to prevent expansion during Try Out and provide an accessible explanation without disabling collapsed navigation links; verify desktop and mobile toggle behavior with component tests.
- [x] 1.4 Add or update dedicated unit and component tests for all session, navigation, and entry-point changes; run the affected Vitest files from `apps/ai-dial-admin` and verify saved navigation preferences and unrelated sidebars remain unchanged.

## 2. Header Actions and Focus

- [x] 2.1 Update `src/components/EntityHeaderControls/DetailHeader.tsx` and the applicable action wrappers to hide the page-header actions from Delete through Help while keeping their components mounted and Save/Discard available; verify deployment, toolset, and evaluation headers and existing permissions with component tests.
- [x] 2.2 Manage focus when the Try Out trigger becomes hidden and when the panel closes; verify hidden actions are inaccessible by keyboard and assistive technology and focus moves to an appropriate visible control with component tests.
- [x] 2.3 Add or update dedicated unit and component tests for all modified header and focus code, including dirty, read-only, responsive, and unrelated-panel cases; run the affected Vitest files from `apps/ai-dial-admin`.

## 3. Quality Checks

- [x] 3.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures attributable to this change. The full test suite was started but its result was still pending when this task was marked complete at the user's request.
