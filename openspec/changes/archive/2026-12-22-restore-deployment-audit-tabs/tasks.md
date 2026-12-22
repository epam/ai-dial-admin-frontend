## 1. Gating

- [x] 1.1 Add `getIsDeploymentsEnabled` in `src/utils/env/get-deployments-toggle.ts` and use it in `src/app/[lang]/layout.tsx`
- [x] 1.2 Gate the Audit tab in `getDeploymentsViewTabs` on `deploymentsEnabled`
- [x] 1.3 Render `/activity-audit/[id]` without the admin API while deployments are enabled, except the system-rollback id
- [x] 1.4 Omit the `View in Activity Audit` link in `GlobalWhitelist.tsx` without the admin API

## 2. Tests

- [x] 2.1 Update `src/utils/tabs/tests/utils.spec.ts` and `GlobalWhitelist.spec.tsx`; add `src/app/[lang]/activity-audit/tests/page-gating.spec.tsx`

## 3. Quality checks

- [x] 3.1 Run lint, format, both typechecks and the test suite
