# Infrastructure Changelog

All notable infrastructure-relevant changes to this project will be documented in this file.

## 0.25.0

### Changed

#### Projects

- The default limits for project context files are raised to match the chat application and DIAL Core: 5 MiB per file and 63 MiB in total, which leaves 1 MiB for `PROJECT.md` below Core's 64 MiB project limit. Earlier they were 1 MiB and 10 MiB. The number of files and the allowed extensions are not changed
  - `PROJECT_CONTEXT_FILE_MAX_BYTES` (default: `5242880`) and `PROJECT_CONTEXT_TOTAL_MAX_BYTES` (default: `66060288`) still override them. Use the same values as the chat application, and keep them at or below DIAL Core's `complexResource.types.projects` limits

#### Security

- The Content-Security-Policy is enforced by default: with `CSP_MODE` unset the policy is sent as `Content-Security-Policy` and the browser blocks what it forbids. Earlier the default was report-only
  - `CSP_MODE` — set to `report-only` to send the policy as `Content-Security-Policy-Report-Only`, so the browser blocks nothing and writes violations to its console. Any other value, including `off` and `true`, enforces. Read when the server starts; no rebuild is needed
  - Under the default, an application or router editor URL on a plain `http:` origin is not loaded in the `Parameters` tab iframe, and a theme image given as an absolute URL is not shown. Set `CSP_MODE=report-only` to keep the earlier behaviour

## 0.24.0

### Added

#### Security

- Every page is served with a Content-Security-Policy. By default it is sent as `Content-Security-Policy-Report-Only`: the browser blocks nothing and writes violations to its console
  - `CSP_MODE` — set to `enforce` to send the policy as `Content-Security-Policy`, so the browser blocks what it forbids. Any other value, or no value, keeps it report-only. Read when the server starts; no rebuild is needed
  - Under `enforce`, an application or router editor URL on a plain `http:` origin is not loaded in the `Parameters` tab iframe; `https:` origins are

#### Telemetry

- Asset application pages (`/assets-applications/[id]`) show a `Traces in Grafana` dropdown with `All traces` and `Errors only` options that open Grafana Explore on the Tempo datasource, filtered to that application. They appear only when `GRAFANA_TRACES_URL` is set; the application is matched on its `dial.deployment` span attribute
  - `GRAFANA_TRACES_URL` — the Grafana root, for example `https://grafana.example.com` (a trailing slash is optional). It is separate from `GRAFANA_LINK`, which keeps opening whatever URL it holds from the Dashboard page, and `GRAFANA_LINK` is not used for these links
  - `GRAFANA_TEMPO_DATASOURCE_UID` — UID of the Tempo datasource in Grafana. Set it when it is not `tempo`, or the dropdown opens an empty Explore (default: `tempo`)
  - `GRAFANA_ORG_ID` — Grafana organization id. An empty, non-numeric or non-positive value uses the default (default: `1`)

#### Evaluation

- `EVAL_SCHEDULER_ENABLED` [Preview] — shows a `Schedule` tab on the test suite page to create, edit, pause, resume and delete cron-scheduled runs. Requires `DIAL_EVAL_API_URL`; the evaluation backend has no scheduler toggle of its own, so this is the only switch (default: `false`)

#### Governance

- `POLICY_JSON_EDITOR_ENABLED` [Preview] — a Policy Assignment gets a JSON editor, and a Platform Key's and a Policy Assignment's JSON editor shows two records side by side: the key or assignment on the left and its budget policy on the right, saved together. The policy's `priority` can be edited there. Without it, a key's JSON editor shows the key alone and a Policy Assignment has no JSON editor, as before. Read when the page is served; no rebuild is needed (default: `false`)

#### AI Gateway

- A router's Properties tab has an `Editor URL` field, and a router with one shows that UI in an iframe on its `Parameters` tab, as an application does. Saving a router with an editor URL requires a DIAL Core that includes epam/ai-dial-core#2303; an older Core answers `400` and the router view shows its message. Routers without an editor URL are unaffected
- An application's OAuth external service can be created with `Register automatically`: the admin enters a `Discovery URL` (an MCP server's URL or the identity provider's issuer URL) and DIAL Core registers the client with the provider itself. A service Core registered shows `Registered by DIAL Core` with its fields read-only, and `Use an existing client instead` turns it into a hand-registered one. Requires a DIAL Core that includes epam/ai-dial-core#2311; an older Core rejects `discovery_url`. Services with an existing client are unaffected
  - `toolsets.security.allowedRedirectUris` (DIAL Core setting) must list `<admin origin>/external-service-signin`, plus Chat's callback if users sign in from Chat. Core registers only URIs from this list and accepts the panel's sign-in callback for a registered client only through it. With the default empty list every `Register automatically` save fails with `400`. With a list that lacks the admin callback the save succeeds but signing in from the panel fails, and the service has to be deleted and added again after the list is fixed

#### Analytics

- The Preview tab of an LLM enrichment pipeline has a `Run with model` control. It sends the newest sampled row, or the newest group, to the model through the enrichment runner's `POST /v1/pipelines/{name}/try` and shows the reply without writing anything. Requires an enrichment runner that includes epam/ai-dial-analytics-enrichment-runner#16, deployed together with an Analytics service that includes epam/ai-dial-analytics#97: the two moved to contract `7`, and a mismatched pair stalls all enrichment work. With an older runner the control disables itself. Each run calls the model and counts toward the pipeline's daily spend budget
  - A model run can take several minutes (up to 60 s twice for a chat completion, or 180 s for an application route, plus the sample read). Any ingress or proxy in front of the admin panel or the runner (`DIAL_ANALYTICS_RUNNER_API_URL`) must allow a request that long, or the run fails with a gateway timeout while the call is still made and billed
- `ANALYTICS_CSV_STREAMING_ENABLED` — Export CSV in the Query Builder offers every matching row or a chosen number of rows, and the file downloads through the browser as the Analytics service streams it. Requires an Analytics service that includes epam/ai-dial-analytics#112 (ADAS 0.24) running with `QUERY_CSV_STREAMING=true`. The service does not report its mode, so set both together: with the panel on and the service capped, "All rows" exports only the service's default of 100 rows (default: `false`)
  - An export starts only once the service has its first rows ready and can run up to the service's `QUERY_CSV_STREAM_TIMEOUT` (1 h by default). Any ingress or proxy in front of the admin panel must allow a response that starts late and runs that long, and must not buffer it whole

### Changed

#### Infrastructure

- Next.js proxy buffers request bodies up to 67 MiB per request so supported asset imports reach server actions and the 66 MiB action limit can reject oversized requests. Allow for the memory cost of concurrent large imports when sizing the admin service

#### Analytics

- The Sessions pages read ratings from enrichments instead of the `response_ratings` table. An enrichment counts as a rating enrichment when it carries `rate_pos_count`, `rate_zero_count` and `rate_neg_count`; its name and how it is built are up to the instance. One on the Sessions base table (`sessions` by default) feeds the rating pills, the feedback filter and the Rating column; one on `dial_usage_log`, grained by `response_id`, feeds the span and trace ratings and the feedback panel's list. Mark `comment_sample` sensitive and keep the counts non-sensitive, as in `response_ratings`. Without them the ratings are hidden rather than failing
- The Sessions source — the base table and the fields that play the session id, time, project, title, cost and turns roles — is set on a new `Sessions source` tab of System Properties and stored by the Analytics service under `/v1/settings/sessions-source`. Requires an Analytics service that serves that endpoint. Reading it needs `SETTINGS_READ`, which every read-only bundle carries; a `roles-mapping` that names raw privileges must add it, or the Sessions pages show an error instead of sessions. Saving needs `SETTINGS_WRITE` (`FULL_ADMIN`). Without a stored setting the pages use the default binding (`sessions`, `client_session_id`, `last_request_time`, `project_id`, `session_insights.title`, `total_price`, `turn_count`), so an instance that never saves it behaves as before. An instance with no stored setting and no `sessions` table hides the Sessions menu item until a table is saved on that tab

### Removed

#### Security

- `ALLOWED_IFRAME_ORIGINS` and `ALLOWED_IMAGE_ORIGINS` are no longer read. They fed a policy that was never sent, so they had no effect. Remove them from deployment values; if they are left in place they are ignored

#### Governance

- `ORG_UNITS_GROUP_CLAIM` is no longer read. Role holders on an org unit are now added as a `Custom claim`, where the admin enters the claim name and value, so no deployment-level claim name is needed. Remove the variable from deployment values; if it is left in place it is ignored. Existing assignments on that claim keep working and show as `<claim>=<value>`

## 0.23.0

### Added

#### Analytics

- `ANALYTICS_CUSTOM_DASHBOARDS_ENABLED` [Preview] — custom dashboards on the analytics Dashboards page, at `/dashboards/<id>`, stored by the Analytics service under `/v1/dashboards`. Requires an Analytics service that serves that endpoint, widget `settings` included. Takes effect only when `ANALYTICS_ENABLED` and `ANALYTICS_USAGE_ENABLED` are both `true` (default: `false`)

### Removed

#### Menu

- The `catalog` token of `DISABLE_MENU_ITEMS` no longer has an effect. It used to hide every Core-direct (`Platform*`) menu item and the `platform` bucket root of the Assets lists; both are now always shown (the `platform` root is still withheld in unit mode). Remove `catalog` from `DISABLE_MENU_ITEMS` — it is ignored, and other tokens such as `models` or `roles` behave as before

## 0.22.0

### Added

#### Analytics

- `ANALYTICS_USAGE_ENABLED` [Preview] — serves the analytics Dashboards page, over the usage log, at `/dashboards`, and moves the `Dashboards` menu item from the `Audit` group to the top of the `Analytics` group. Takes effect only when `ANALYTICS_ENABLED` is `true`; otherwise `/dashboards` serves the telemetry dashboard, as `/dashboard` did, while `DIAL_ADMIN_API_URL` is set (default: `false`)

#### Files import

- `ZIP_IMPORT_MAX_ENTRIES`, `ZIP_IMPORT_MAX_ENTRY_SIZE_MB`, `ZIP_IMPORT_MAX_TOTAL_SIZE_MB` — limits applied to uploaded zip archives (entry count, inflated size of one entry, inflated size of the whole archive); an archive over a limit is rejected with a 400. Invalid or non-positive values fall back to the defaults (default: `500`, `100`, `1024`)

#### Projects

- `PROJECT_CONTEXT_ALLOWED_EXTENSIONS`, `PROJECT_CONTEXT_FILE_MAX_BYTES`, `PROJECT_CONTEXT_TOTAL_MAX_BYTES` — limits applied when adding context files to a project (allowed extensions, size of one file, total size of the context); a file over a limit is rejected before it is staged. Use the same values as the chat application. Extensions are comma-separated, case-insensitive, with an optional leading dot; unset or empty values, and invalid or non-positive byte values, fall back to the defaults (default: `csv,pdf,xlsx`, `1048576`, `10485760`)

### Changed

#### Access control

- Who is an admin, and what a non-admin may do, now comes from DIAL Core's `GET /v1/user/role-assignments` (`adminAccess` plus the units the caller works in), not from the admin backend's `/security-info`. `DIAL_CORE_API_URL` is therefore required for access decisions, and the admin backend's `FULL_ADMIN` / `READ_ONLY_ADMIN` roles are no longer read: a caller who was only a read-only admin there is now treated as having no admin access. A caller with `adminAccess: NONE` who holds a role in at least one org unit gets a unit-scoped panel (menu sections, write actions and the role-assignments tab follow the roles' permissions); a caller with neither sees the 403 page. A Core with authentication on and no admin rules configured answers `NONE` for everyone, so configure Core's admin rules before upgrading
- With authentication off, or when Core answers `404` because org units are switched off (`orgUnits.enabled`), the caller is treated as a full admin and Core still refuses what it does not allow. `DIAL_ADMIN_API_URL` keeps gating import/export, config sync and the version footer, and no longer affects roles

#### Navigation

- The telemetry dashboard moves from `/dashboard` to `/dashboards`, and its menu item is renamed `Dashboards`; `/dashboard` redirects to the new path. The `dashboard` token of `DISABLE_MENU_ITEMS` still hides the item, in whichever group it sits

#### Theming

- The themes config served at `THEMES_CONFIG_URL` must define the ui-kit 2.0 color tokens (`bg-layer-base`, `bg-layer-raised`, `bg-layer-sunken`, the `bg-control-*`, `text-control-*` and `stroke-*` families, `bg-gradient-*`, `shadow-*`) in every theme. The app no longer ships dark defaults for them, so a config that carries only the legacy set (`bg-layer-0`…`bg-layer-4`, `controls-*`) renders ui-kit controls with ui-kit's own light fallbacks. The current [default themes config](https://github.com/epam/ai-dial-chat-themes/blob/development/static/config.json) already defines them; a custom config derived from an older copy must be updated

### Removed

#### Providers

- `NIM_ENABLED` — NIM Model Serving is no longer supported. The variable is ignored and can be removed from the deployment configuration; the Model Servings tab now depends on `HF_ENABLED` alone. Existing NIM deployments are no longer listed, `NimDeployment` rows are hidden from audit lists, and NIM entries in the import/export format are not recognized

## 0.21.0

### Added

#### Analytics

- `ANALYTICS_PUBLIC_URL` [Preview] — the REST endpoint of the Analytics data-access service as an _external_ client would reach it, used to prefill the copyable snippets in a table's Connect panel. Distinct from `DIAL_ANALYTICS_API_URL`, which is how this app reaches the service and is commonly an in-cluster address a user's machine cannot resolve. When unset the snippets show a `<analytics-base-url>` placeholder (default: unset)
- `ANALYTICS_FLIGHT_SQL_PUBLIC_URL` [Preview] — the Arrow Flight SQL endpoint as an external client would reach it, e.g. `grpc://analytics.example.com:32010`, used to prefill the Flight SQL snippets in the Connect panel. Not derived from `ANALYTICS_PUBLIC_URL`: it is a separately exposed gRPC port with a different scheme and commonly a different host. When unset the snippets show a `grpc://<analytics-host>:32010` placeholder (default: unset)
- `ANALYTICS_SESSIONS_ENABLED` [Preview] — enables the Sessions sub-item in the Analytics section. Takes effect only when `ANALYTICS_ENABLED` is `true`; when disabled, the sub-item is hidden and the rest of the Analytics section stays available, so Analytics can be rolled out without the session trace view (default: `false`)

#### Core API Migration

- Full DIAL Core API migration [Preview] — the `Catalog` menu group (Platform Models, Interceptors, Translators, Routes, App Runners, Roles, Keys on the `/platform-*` routes) reads and writes DIAL Core config resources directly instead of proxying through the admin backend, which is being phased out
- `DIAL_CORE_API_URL` — required since 0.19.0, and the Core-direct `Catalog` views additionally depend on it; the migration cannot be exercised while it is unset. The variable itself is not Preview — the migration is
- `DISABLE_MENU_ITEMS` — recommended to include `catalog` while the migration is Preview. The `Catalog` group is not behind a feature flag (unlike `DEPLOYMENTS_ENABLED` / `ANALYTICS_ENABLED`), so it renders for every user unless disabled here; keep `DIAL_ADMIN_API_URL` set so the admin-backend-backed `Entities`, `Builders`, `Access Management`, and `Audit` groups remain available as the supported path

## 0.19.0

### Added

#### Analytics

- `ANALYTICS_ENABLED` [Preview] — enables the Analytics section (menu group with Query Builder and Tables sub-items); when disabled, the group and its routes are hidden (default: `false`)
- `DIAL_ANALYTICS_API_URL` [Preview] — AI DIAL Analytics data-access service API url
- `DIAL_QUERY_ASSISTANT_DEPLOYMENT` [Preview] — deployment id (resource URL, e.g. `applications/<bucket>/<app>__<version>`) of the DIAL application backing the Query Builder AI view; when set (and Analytics is enabled) the AI view is shown and requests go to this deployment via `DIAL_CORE_API_URL`, otherwise the AI view is hidden

#### Configuration Management

- `DIAL_CORE_API_URL` — DIAL Core API url (**required**); Publications and other Core-direct clients (buckets, files, assets, toolset ops, external-service sign-in, query assistant) call DIAL Core directly forwarding the user JWT. These features fail if unset.
- `CODE_APP_EDITOR_URL` — editor URL for Code App applications; when an Endpoints application's `endpoint` and `editorUrl` both equal this value, it is shown as the `Code App` source type

## 0.16.0

### Added

#### Providers

- `NIM_ENABLED` — enables the NIM Model Serving option in the Deployments section; when both this and `HF_ENABLED` are disabled, the Model Servings tab is hidden
- `HF_ENABLED` — enables the HF Model Serving option in the Deployments section; when both this and `NIM_ENABLED` are disabled, the Model Servings tab is hidden

---

### Changed

#### Configuration Management

- `MCP_REGISTRY_ENABLED` — documented as a preview feature for MCP Registry integration
- `DIAL_EVAL_API_URL` — documented as a preview feature for Evaluation API integration
