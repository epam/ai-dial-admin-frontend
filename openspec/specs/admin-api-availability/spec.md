# admin-api-availability Specification

## Purpose
The `adminApiEnabled` feature flag itself, the menu-action visibility it gates (Import/Export
config), the Footer/status-polling suppression, and the direct-URL redirect guard for every route
owned by the groups and actions the admin backend alone supports. Exists because the admin backend
(`ai-dial-admin-backend`) is being phased out, and deployments that stop configuring
`DIAL_ADMIN_API_URL` need those unsupported surfaces hidden rather than rendering broken pages or
issuing calls to a host that no longer exists. Menu-group visibility itself is covered by
`menu-group-visibility`.

## Requirements

### Requirement: `adminApiEnabled` feature flag reflects `DIAL_ADMIN_API_URL` presence

The system SHALL expose an `adminApiEnabled: boolean` field on the `FeatureFlags` object, computed at request time in the root layout by `getIsAdminApiEnabled()` as `Boolean(process.env.DIAL_ADMIN_API_URL)`. Server code that gates on the admin backend SHALL read the same helper or the same truthiness, so an empty value means no admin backend everywhere — there is no host to call with it.

#### Scenario: Flag is true when the env var is set

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is set to a non-empty value and the root layout
  initializes `FeatureFlags`
- **THEN** `featureFlags.adminApiEnabled` is `true`

#### Scenario: Flag is false when the env var is unset

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is unset
- **THEN** `featureFlags.adminApiEnabled` is `false`

#### Scenario: Flag is false when the env var is empty

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is set to an empty string
- **THEN** `featureFlags.adminApiEnabled` is `false`, and no admin-backend request is issued

### Requirement: Import/Export config menu actions stay while any source is available

The menu SHALL offer Import and Export in its expanded and collapsed actions when any of `adminApiEnabled`, `deploymentsEnabled`, or `analyticsEnabled` is true. Home Admin tools SHALL apply the same source gate and offer those actions only to full administrators outside unit mode. The source gate MUST NOT affect System properties. Each enabled source remains available for configuration transfer.

#### Scenario: No source available hides Import/Export actions

- **WHEN** `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled` and `featureFlags.analyticsEnabled` are all `false`
- **THEN** neither the "Import config" nor "Export config" action is rendered in the menu
- **AND** "System properties" is still rendered

#### Scenario: Any source available shows Import/Export actions

- **WHEN** at least one of `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled`, `featureFlags.analyticsEnabled` is `true`
- **THEN** both "Import config" and "Export config" actions are rendered in the menu

#### Scenario: Without the admin API the Configuration scope is omitted

- **WHEN** `featureFlags.adminApiEnabled` is `false` and Deployments or Analytics is enabled
- **THEN** the Import and Export pages offer only the enabled Deployments / Analytics scopes
- **AND** the first offered scope is selected initially

#### Scenario: No source available hides Import/Export quick actions on the Home page

- **WHEN** `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled` and `featureFlags.analyticsEnabled` are all `false`
- **AND** the user is a full administrator outside unit mode
- **THEN** neither the "Import config" nor "Export config" button is rendered on the Home page
- **AND** "System properties" is still rendered

#### Scenario: Any source available shows Import/Export quick actions on the Home page

- **WHEN** at least one of `featureFlags.adminApiEnabled`, `featureFlags.deploymentsEnabled`, `featureFlags.analyticsEnabled` is `true`
- **AND** the user is a full administrator outside unit mode
- **THEN** both "Import config" and "Export config" buttons are rendered in Home Admin tools

#### Scenario: Restricted administrator tools on the Home page

- **WHEN** the user is not a full administrator or is in unit mode
- **THEN** neither "Import config" nor "Export config" is rendered on the Home page

### Requirement: Footer and its polling are suppressed without the admin API

The global Footer SHALL NOT render on any page. `Content` SHALL NOT start `checkAppStatus` polling or issue its initial call when `featureFlags.adminApiEnabled` is false; it SHALL retain status polling when that flag is true. Core-version retrieval SHALL continue in both modes as specified by `direct-core-version`, without contacting the Admin backend in Core-only mode. Version information SHALL appear in the System Properties header, with editing available only in the existing admin-backed mode.

#### Scenario: Admin API disabled hides Footer and stops polling

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **THEN** the global Footer is absent and `getAppProcessStatus` is not called
- **AND** Core-version retrieval uses the direct Core path specified by `direct-core-version`

#### Scenario: Admin API enabled renders Footer and polling as today

- **WHEN** `featureFlags.adminApiEnabled` is `true`
- **THEN** the global Footer is absent and status and Core-version polling continue
- **AND** the System Properties header offers the existing admin-backed version display and editing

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

### Requirement: The Activity Audit breadcrumb is not a link without the admin API

The system SHALL render the `Activity Audit` crumb of an `/activity-audit/[id]` page as plain text, with no link, when `featureFlags.adminApiEnabled` is `false`, because its target `/activity-audit` redirects home without the admin API. Every other crumb keeps its link.

#### Scenario: Detail page crumb without the admin API

- **WHEN** `featureFlags.adminApiEnabled` is `false`
- **AND** a user opens `/<lang>/activity-audit/<activityId>`
- **THEN** the `Activity Audit` crumb renders without a link

#### Scenario: Detail page crumb with the admin API

- **WHEN** `featureFlags.adminApiEnabled` is `true`
- **AND** a user opens `/<lang>/activity-audit/<activityId>`
- **THEN** the `Activity Audit` crumb links to `/<lang>/activity-audit`

### Requirement: Assets ▸ Applications list and detail pages skip admin-backend calls without the admin API

The Assets ▸ Applications list page (`assets-applications/page.tsx`) and detail page (`assets-applications/[id]/page.tsx`) SHALL NOT call `applicationRunnersApi.getApplicationSchemesList` or `applicationsApi.getApplicationsList` when `process.env.DIAL_ADMIN_API_URL` is unset, and SHALL still render using their Core-direct data (`assetRunners`, `getModelsList`, `getApps`/`getPlatformApplication`, `readConfigEntities`), with `applicationSchemes`/`applications` resolving to an empty list.

#### Scenario: Admin API disabled skips admin-backend calls on the Assets Applications list page

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is unset
- **AND** a user navigates to the Assets ▸ Applications list page
- **THEN** `applicationRunnersApi.getApplicationSchemesList` is never called
- **AND** the page renders using only Core-direct runner options

#### Scenario: Admin API disabled skips admin-backend calls on the Assets Applications detail page

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is unset
- **AND** a user navigates to an Assets ▸ Applications detail page
- **THEN** neither `applicationRunnersApi.getApplicationSchemesList` nor
  `applicationsApi.getApplicationsList` is called
- **AND** the page renders with `applicationSchemes` and `applications` as empty lists

#### Scenario: Admin API enabled preserves existing Assets Applications behavior

- **WHEN** `process.env.DIAL_ADMIN_API_URL` is set
- **THEN** the Assets ▸ Applications list and detail pages call the admin-backend APIs and render as
  they do today

### Requirement: Container detail pages skip admin-backend calls without the admin API

The `/containers/[id]` and `/model-servings/[id]` pages SHALL NOT issue any admin-backend request
when `DIAL_ADMIN_API_URL` is unset. This includes the existing-entity name lists the admin-backend
create option uses. Their Deployment Manager and Core requests SHALL be unaffected.

#### Scenario: Container page without the admin API

- **WHEN** `DIAL_ADMIN_API_URL` is unset and a user opens `/<lang>/containers/<id>` for an adapter,
  interceptor, application or MCP container
- **THEN** the page renders and no request is sent to the admin backend

#### Scenario: Model Serving page without the admin API

- **WHEN** `DIAL_ADMIN_API_URL` is unset and a user opens `/<lang>/model-servings/<id>`
- **THEN** the page renders and no request is sent to the admin backend

#### Scenario: Container page with the admin API

- **WHEN** `DIAL_ADMIN_API_URL` is set and a user opens a container detail page
- **THEN** the admin-backend entity name list is fetched as today
