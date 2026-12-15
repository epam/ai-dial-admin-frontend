# Tasks

## 1. Warning and regression tests

- [x] 1.1 Update `apps/ai-dial-admin/src/locales/en.ts` `ResourceDependencies.StarApproveWarning` to describe access within the declaration, caller rights including administrators, and approval for all users; verify the locale assertion in task 1.2.
- [x] 1.2 Extend `apps/ai-dial-admin/src/locales/tests/en.spec.ts` to assert the actual English warning and `apps/ai-dial-admin/src/components/Assets/Entities/Apps/ResourceDependencies/AdminConsent/tests/AdminConsent.spec.tsx` to cover a saved read-only star; run both focused Vitest files from `apps/ai-dial-admin` and verify they pass.

## 2. Quality checks

- [x] 2.1 Run `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck`, and `npm run typecheck:specs` from the workspace root; verify all pass.
