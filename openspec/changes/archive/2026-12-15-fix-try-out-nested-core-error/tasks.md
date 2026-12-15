# Tasks

## 1. Core failure message and regression tests

- [x] 1.1 Update `apps/ai-dial-admin/src/components/TryOut/Deployment/utils/get-core-failure-message.ts` to prefer a usable nested `error.display_message`, falling back to the supported top-level field, and verify the focused utility tests in task 1.2.
- [x] 1.2 Extend `apps/ai-dial-admin/src/components/TryOut/Deployment/utils/tests/try-out-utils.spec.ts` with nested, top-level, precedence, malformed, missing, blank, and non-string cases; run the focused Vitest file from `apps/ai-dial-admin` and verify it passes.
- [x] 1.3 Extend `apps/ai-dial-admin/src/components/TryOut/Deployment/tests/DeploymentTryOut.spec.tsx` with a nested 403 `no_budget` body, response-body preservation, existing fallbacks, and nested proxy-error suppression; run the focused Vitest file from `apps/ai-dial-admin` and verify it passes.

## 2. Quality checks

- [x] 2.1 Run `npm run lint`, `npm run format`, `npm run test`, `npm run typecheck`, and `npm run typecheck:specs` from the workspace root; verify all pass.
