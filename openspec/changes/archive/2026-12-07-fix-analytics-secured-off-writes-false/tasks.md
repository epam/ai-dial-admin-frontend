# Tasks

## 1. Off writes false

- [x] 1.1 In `AnalyticsSecuredField`'s six call sites (`Assets/Platform/Models/Properties.tsx`, `Assets/Platform/Interceptors/Properties.tsx`, `Assets/Platform/Routers/Properties.tsx`, `Assets/Entities/Apps/Properties.tsx`, `Assets/Entities/Toolsets/View/Properties.tsx`, `Assets/Entities/Aliases/View/Properties.tsx`) replace `isOn ? true : undefined` with `isOn`. Verify with `grep -rn "isOn ? true : undefined" apps/ai-dial-admin/src` returning nothing and `npm run typecheck` at zero.
- [x] 1.2 Update the "drops the field, not writes false" cases in the six `tests/Properties.spec.tsx` files to assert the off payload has `false` (`analyticsSecured` or `analytics_secured`), and add to `AnalyticsSecured/tests/AnalyticsSecuredField.spec.tsx` a case that rendering alone never calls `onChange`. Verify with `npx vitest run` on those seven files.

## 2. Quality gate

- [x] 2.1 Run `openspec validate fix-analytics-secured-off-writes-false --strict`, then `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, and `npm run test` as the final gate. Verify all exit zero (a failure outside this change is re-run in isolation first).
