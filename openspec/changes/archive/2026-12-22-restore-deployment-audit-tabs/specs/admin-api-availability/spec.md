## MODIFIED Requirements

### Requirement: Direct navigation to admin-API-only routes redirects home

The system SHALL redirect to `ApplicationRoute.Home`, before issuing any admin-backend request, when `process.env.DIAL_ADMIN_API_URL` is unset and a user navigates directly to any route owned exclusively by the Entities group (`/models`, `/applications`, `/interceptors`, `/toolsets`, `/routes`), the Builders group (`/adapters`, `/application-runners`, `/interceptor-templates`), the Access Management group (`/roles`, `/keys`), the Audit group (`/activity-audit`, `/usage-log`), or the Import/Export actions (`/import-config`, `/export-config`, which redirect only when Deployments and Analytics are also off, and otherwise omit the Configuration scope) — including every `[id]` and `[id]/[subId]` sub-route under them — **except** the `[id]` detail route of `/models`, `/applications`, `/interceptors`, `/routes`, `/roles`, and `/toolsets`, which SHALL render instead of redirecting when the request carries a `configFile=true` query parameter, per `config-file-entity-views`, and **except** the `/activity-audit/[id]` detail route, which SHALL render instead of redirecting when `DEPLOYMENTS_ENABLED` or `ANALYTICS_ENABLED` is `true` and the id is not the system-rollback id — a deployment Audit tab, an analytics Audit tab and the analytics view of the shared list open their rows there — and SHALL then issue no admin-backend lookup for the activity. The Dashboards route is not in this list: `/dashboard` redirects to `/dashboards`, which serves the analytics page when both analytics flags are on and otherwise answers as not found without the admin API, per `analytics/dashboards`.

#### Scenario: Bookmarked entity URL redirects when the admin API is disabled

- **WHEN** a user navigates directly to `/<lang>/models`, `/<lang>/models/<id>`, `/<lang>/roles`, `/<lang>/import-config`, or any other route listed above
- **AND** `DIAL_ADMIN_API_URL` is unset
- **THEN** the server issues a redirect to `ApplicationRoute.Home`
- **AND** no admin-backend call is made for that page

#### Scenario: Deployment activity renders when the admin API is disabled

- **GIVEN** `DIAL_ADMIN_API_URL` is unset and `DEPLOYMENTS_ENABLED` is `true`
- **WHEN** a user opens `/<lang>/activity-audit/<activityId>` of a deployment activity
- **THEN** the page renders the activity served by the deployment manager
- **AND** no admin-backend call is made for that page

#### Scenario: Activity Audit list redirects without the admin API

- **GIVEN** `DIAL_ADMIN_API_URL` is unset, whether or not `DEPLOYMENTS_ENABLED` is `true`
- **WHEN** a user navigates to `/<lang>/activity-audit`
- **THEN** the server issues a redirect to `ApplicationRoute.Home`

#### Scenario: Analytics activity detail renders when the admin API is disabled

- **GIVEN** `DIAL_ADMIN_API_URL` is unset and `ANALYTICS_ENABLED` is `true`
- **WHEN** a user opens `/<lang>/activity-audit/<activityId>` from a pipeline or table Audit tab
- **THEN** the page renders the activity resolved from the analytics backend
- **AND** no admin-backend call is made for that page

#### Scenario: System rollback still redirects when the admin API is disabled

- **GIVEN** `DIAL_ADMIN_API_URL` is unset and `DEPLOYMENTS_ENABLED` or `ANALYTICS_ENABLED` is `true`
- **WHEN** a user navigates to the system-rollback id under `/<lang>/activity-audit`
- **THEN** the server issues a redirect to `ApplicationRoute.Home`

#### Scenario: Routes render normally when the admin API is enabled

- **WHEN** a user navigates to any of those routes
- **AND** `DIAL_ADMIN_API_URL` is set
- **THEN** the page renders as it does today

#### Scenario: A covered detail route with `configFile=true` renders instead of redirecting

- **WHEN** `DIAL_ADMIN_API_URL` is unset
- **AND** a user navigates to `/<lang>/models/<id>?configFile=true` (or the equivalent `/applications/<id>`, `/interceptors/<id>`, `/routes/<id>`, `/roles/<id>`, or `/toolsets/<id>` route)
- **THEN** the server does not redirect, and the page renders the config-file-sourced entity read-only

#### Scenario: The same detail route without the query flag still redirects

- **WHEN** `DIAL_ADMIN_API_URL` is unset
- **AND** a user navigates to `/<lang>/models/<id>` with no `configFile` query parameter
- **THEN** the server issues a redirect to `ApplicationRoute.Home`, unchanged from before this change

#### Scenario: Keys and App Runners are unaffected

- **WHEN** `DIAL_ADMIN_API_URL` is unset and a user navigates to `/<lang>/keys/<id>` or `/<lang>/application-runners/<id>` with any query parameters
- **THEN** the server redirects to `ApplicationRoute.Home`, since neither route is part of the `configFile=true` exception

### Requirement: The per-entity Audit tab is hidden without the admin API

The system SHALL omit the per-entity Audit tab whenever `featureFlags.adminApiEnabled` is `false`, wherever that tab is added (`auditTab()` in `getRouteTabs`, `getApplicationTabs`, `getModelsTabs`, `getAdapterTabs`, `getAppRunnerTabs`, `getRoleTabs`, `getInterceptorTabs`, `getToolsetTabs`, `getInterceptorTemplateTabs`, `getKeyTabs`, and the `AssetsToolsets`/`PlatformModels` branches of `getTabsForAsset`), regardless of the state of any other feature flag that governs the surface it appears on (`dashboardEnabled`, `deploymentsEnabled`, or an evaluation flag) and independent of whether the surface's own route is already redirect-guarded by the existing admin-API route guard — **except** the `AssetsApplications`, `AssetsToolsets` and `PlatformModels` branches of `getTabsForAsset`, which SHALL add the Audit tab whenever `featureFlags.analyticsUsageEnabled` is `true`, because every sub-tab they then offer (`Dashboard`, and `Traces` for toolsets and models) reads the analytics service and none reads the admin backend. The Audit tab of Deployments Containers, Model Servings and Images (`getDeploymentsViewTabs`) reads the deployment manager alone, so it SHALL follow `featureFlags.deploymentsEnabled` and not the admin API.

#### Scenario: Admin API disabled hides the Audit tab on a redirect-guarded entity

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **AND** a Models, Applications, Routes, Roles, Keys, Interceptors, InterceptorTemplates, Adapters,
  ApplicationRunners, or Toolsets entity view renders its tab list
- **THEN** the Audit tab is absent from that tab list

#### Scenario: Admin API disabled keeps the Audit tab on Deployments Containers and Images

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **AND** `featureFlags.deploymentsEnabled` is `true`
- **AND** a Deployments Containers, Model Servings or Images entity view renders its tab list
- **THEN** the Audit tab is present, last in that tab list

#### Scenario: Admin API disabled hides the Audit tab on Assets Platform Models and Toolsets

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **AND** `featureFlags.dashboardEnabled` is `true`
- **AND** `featureFlags.analyticsUsageEnabled` is `false`
- **AND** an Assets ▸ Platform Models or Assets ▸ Toolsets entity view renders its tab list
- **THEN** the Audit tab is absent from that tab list

#### Scenario: Analytics usage keeps the Audit tab on AI Gateway assets without the admin API

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **AND** `featureFlags.analyticsUsageEnabled` is `true`
- **AND** an Assets ▸ Applications, Assets ▸ Toolsets or Assets ▸ Platform Models entity view renders its tab list
- **THEN** the Audit tab is present, and opening it on a toolset or a model offers `Dashboard` and `Traces`, both served by the analytics service

#### Scenario: Admin API enabled leaves the Audit tab unaffected

- **WHEN** `featureFlags.adminApiEnabled` is `true`
- **THEN** each entity view's Audit tab renders exactly as it does today, governed only by that
  view's own other feature-flag checks (if any)
