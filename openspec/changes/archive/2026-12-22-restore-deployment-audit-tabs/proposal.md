## Why

`2026-09-10-hide-ui-without-admin-api` and `2026-09-13-close-admin-api-availability-gaps` hid every
audit surface when `DIAL_ADMIN_API_URL` is unset, including the Audit tab of Deployments Containers,
Model Servings and Images. That tab never needed the admin backend: its list, details, revision
snapshots and rollback are all served by the deployment manager (`DIAL_DEPLOYMENTS_API_URL`). An
installation without the admin backend therefore lost a history it could still show.

## What Changes

- The Audit tab of Containers, Model Servings and Images follows `featureFlags.deploymentsEnabled`
  instead of `featureFlags.adminApiEnabled`.
- `/activity-audit/[id]` also renders without the admin API while `DEPLOYMENTS_ENABLED` is `true`, so
  `Open in new tab` on a row of that tab works. The system-rollback id still redirects home.
- The Global Firewall popup omits its `View in Activity Audit` link without the admin API, because the
  list it opens redirects home.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `admin-api-availability`: the deployment Audit tab and the activity detail route no longer depend on
  the admin API alone.
- `global-firewall-audit-shortcut`: the link renders only with the admin API.

## Impact

- `src/utils/tabs/utils.ts` (`getDeploymentsViewTabs`), `src/app/[lang]/activity-audit/[id]/page.tsx`,
  `src/components/Deployments/Modals/GlobalWhitelist.tsx`.
- New `src/utils/env/get-deployments-toggle.ts`, also read by `src/app/[lang]/layout.tsx`.
- No API contract changes and no new environment variables.

## Non-goals

- Showing the Audit menu group or the shared `/activity-audit` list without the admin API.
- Restoring audit of entities owned by the admin backend (models, roles, keys and others).
- A separate place for Global Firewall history without the admin API.
