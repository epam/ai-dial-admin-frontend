# Analytics

## Purpose

Analytics is an experimental admin capability, gated by the `ANALYTICS_ENABLED` environment
variable, that lets an operator explore and shape analytics data held by the Analytics data-access
service (`analytics-data-access-service`, hosted at `DIAL_ANALYTICS_API_URL`). It surfaces as an
"Analytics" left-navigation group carrying a "Preview" tag.

All transport goes through a single server-side client (`AnalyticsDataApi`): server actions for prefetch
and for writes, and a route handler for the queries a mounted view issues itself, which needs to be
cancellable. Pages prefetch their initial data on the server and hand it to client views.

This file holds only what every Analytics page shares — the feature flag, the menu group, the API
layer, server-side prefetch, and the structured-query DSL primitives. Everything else lives in a
sub-capability; open the one row that answers the question rather than reading the set:

| Sub-capability | Answers |
| --- | --- |
| `analytics/query-builder` | How a query is authored — the draft and saved-query pages, the resizable builder area above the results with its two views (Builder chips, SQL), the assistant panel beside it, the chip popups, and the guarded transitions between views |
| `analytics/query-viewer` | What a run produces — execution, the result count, the result grid, table and chart views, CSV export |
| `analytics/saved-queries` | Saved queries as addressable objects — storage contract, saving a draft, Save as, edit and delete on the query page, permission gating |
| `analytics/source-panel` | The Source panel beside the Query Builder — the tables tree with columns grouped by tag, the saved-queries list, how picking a row navigates, the unsaved-work guard |
| `analytics/tables` | The tables catalog, column schema and enum columns, row writes, per-table roles, the Connect panel, backfill and ingest failures |
| `analytics/sessions-source` | The instance-wide Sessions source — base table and role binding, where it is edited and stored, the default binding, how an unbound role degrades |
| `analytics/sessions-listing` | The sessions log page — filters, provenance line, grid columns, ordering and filtering |
| `analytics/session-trace-listing` | One session's page — route and guard, header, side panels, the trace listing |
| `analytics/entity-trace-listing` | An entity's Audit Traces tab — its own calls newest first, each card above the trace it belongs to, opening that trace with the call selected |
| `analytics/session-trace-detail` | A trace opened in place — span tree, Request/Response/Chat tabs, tiered body reads |
| `analytics/pipelines` | The pipelines console — listing, registration, detail page, bindings and triggers, JSON editing |
| `analytics/dashboards` | The Dashboards page over the usage log — how it is reached, its requests, Compare, KPI row, heatmap, share donut, breakdown table |
| `analytics/custom-dashboards` | User-built dashboards of saved-query widgets — the flag, dashboard and widget model, view and edit modes, the grid, the shared time range, composite SQL widgets |
| `analytics/packages` | The built-in Packages board — its month, how allocation is counted, KPI cards, spend and risk widgets, filters, per-widget loading |
| `analytics/config-transfer` | Moving the catalog between environments — the Analytics scope of Export Config, table and pipeline selection, the export preview, the bundle download |
| `analytics/app-routes` | The instance allowlist of application routes an enrichment pipeline may call — the pair, where it is edited and stored, its validation, how a refused write is reported |
## Requirements
### Requirement: ANALYTICS_ENABLED feature flag is surfaced on FeatureFlags

The system SHALL expose an environment variable `ANALYTICS_ENABLED` whose value is surfaced at runtime on the `FeatureFlags` object as `analyticsEnabled: boolean`. The flag MUST be `true` only when `process.env.ANALYTICS_ENABLED` is present and resolves truthy per the existing `isValueTruthy` helper; otherwise it MUST be `false`. The flag SHALL be initialized in the root layout (`app/[lang]/layout.tsx`) alongside the other feature flags and added to the `FeatureFlags` model (`models/feature-flags.ts`).

#### Scenario: Flag is true when env var is explicitly truthy

- **WHEN** `process.env.ANALYTICS_ENABLED` is set to `'true'` and the root layout initializes `FeatureFlags`
- **THEN** `featureFlags.analyticsEnabled` is `true`

#### Scenario: Flag defaults to false when env var is unset

- **WHEN** `process.env.ANALYTICS_ENABLED` is not set
- **THEN** `featureFlags.analyticsEnabled` is `false`

#### Scenario: Flag is false when env var is falsy

- **WHEN** `process.env.ANALYTICS_ENABLED` is set to `'false'`, `''`, `'0'`, or any value that `isValueTruthy` treats as falsy
- **THEN** `featureFlags.analyticsEnabled` is `false`

### Requirement: Analytics menu group with Query Builder and Tables sub-items

The left-navigation menu configuration (`MENU_CONFIGURATION` in `menu-configuration.tsx`) SHALL define an "Analytics" menu group whose sub-items are, in order, "Tables" (linking to the Tables route), "Pipelines" (linking to the Pipelines route), "Queries" (linking to the Queries route), and "Conversations" (linking to the Conversations route). The group MUST use its own icon and follow the existing `MenuGroupConfiguration` shape. Routes SHALL be present in the `ApplicationRoute` enum (`types/routes.ts`) — `/queries`, `/tables`, `/pipelines`, and `/conversations-trace` — and labels SHALL exist in `MenuI18nKey` (`constants/i18n.ts`) with English strings in `locales/en.ts` ("Analytics", "Queries", "Tables", "Pipelines", "Conversations"). The Conversations label MUST be a distinct `MenuI18nKey` member from the one used by the existing DIAL Core `/conversations` item, even though both render the same English string.

There SHALL be no "Evaluators" item and no `/evaluators` route. The transform an evaluator used to carry is declared on the enrichment pipeline itself, so the pair the menu kept adjacent is one object; a second item would name a surface that authors nothing. `/evaluators` SHALL NOT be redirected — the pipelines listing answers a different question, and sending an old link there would misreport what was asked for.

The Pipelines route SHALL be spelled `/pipelines`, not `/rules`: `src/components/Rules/` and the `RuleFolderProvider` in the app's provider stack already denote entity **access rules**, an unrelated capability, and a `/rules` route would shadow that meaning in the menu, in breadcrumbs, and in the codebase.

The standalone `/query-builder` route SHALL NOT be present in the menu or in the `ApplicationRoute` enum. Requests to `/query-builder` SHALL redirect to `/queries` so existing links resolve.

#### Scenario: Group and sub-items render when flag enabled

- **WHEN** `featureFlags.analyticsEnabled` is `true` and the sidebar menu renders
- **THEN** an "Analytics" group is present
- **AND** expanding it shows a "Tables" sub-item linking to `/tables`
- **AND** it shows a "Pipelines" sub-item linking to `/pipelines`
- **AND** it shows a "Queries" sub-item linking to `/queries`
- **AND** it shows a "Conversations" sub-item linking to `/conversations-trace`
- **AND** no "Query Builder" sub-item is present
- **AND** no "Evaluators" sub-item is present

#### Scenario: The retired evaluators route is not offered and does not redirect

- **WHEN** the user navigates to `/evaluators`
- **THEN** the request resolves to the not-found page rather than to the pipelines listing

#### Scenario: The retired route redirects

- **WHEN** the user navigates to `/query-builder`
- **THEN** the browser is redirected to `/queries`

### Requirement: Analytics menu group is gated by the feature flag

The "Analytics" group SHALL be present in the menu only when `featureFlags.analyticsEnabled` is `true`, following the same filtering pattern used for the Deployments and Evaluation groups in `MENU_CONFIGURATION`. When the flag is `false`, the entire group and all of its sub-items MUST be absent from the sidebar, and the group's gating MUST compose independently of every other flag-gated group (disabling or enabling any other group MUST NOT affect Analytics's visibility, and vice versa).

#### Scenario: Group hidden when flag disabled

- **WHEN** `featureFlags.analyticsEnabled` is `false` and the sidebar menu renders
- **THEN** the "Analytics" group and all of its sub-items are absent from the sidebar

#### Scenario: Gating composes independently of other groups

- **WHEN** `featureFlags.analyticsEnabled` is `true` while `featureFlags.deploymentsEnabled` and `featureFlags.evaluationEnabled` are `false`
- **THEN** the "Analytics" group is present
- **AND** the Deployments and Evaluation groups are absent

### Requirement: Preview tag on the Analytics group header

The "Analytics" menu group header SHALL display the existing `PreviewTag` component. Because the preview-tag mechanism (`PREVIEW_TAG_MENU_ITEMS` in `MenuItemContent.tsx`) applies only to sub-items, the group header component (`MenuItem.tsx`) SHALL render a `PreviewTag` for groups marked as preview (an opt-in field on `MenuGroupConfiguration`). The tag MUST render only when the sidebar is expanded, and MUST NOT appear on any other group header. Sub-items ("Query Builder", "Tables", "Sessions") MUST NOT each carry their own preview tag.

#### Scenario: Preview tag shown on expanded group header

- **WHEN** the sidebar is expanded and the "Analytics" group is rendered
- **THEN** a "Preview" tag is shown on the "Analytics" group header
- **AND** no other group header shows a "Preview" tag

#### Scenario: Preview tag hidden when sidebar collapsed

- **WHEN** the sidebar is collapsed
- **THEN** the "Preview" tag is not rendered on the group header

### Requirement: Analytics data-access server API layer is configured

The server-side API layer SHALL provide a single typed client, `AnalyticsDataApi`, for the Analytics data-access service, hosted at `process.env.DIAL_ANALYTICS_API_URL`. The client instance SHALL be created and exported once from `app/api/api.ts` as `analyticsDataApi` (following the existing per-service instantiation pattern); the class SHALL extend `BaseApi` and live at `src/server/analytics/analytics-data-api.ts`. Request/response DTOs SHALL be placed in dedicated model files under `src/models/analytics/`. All requests SHALL send the standard auth/API headers via the existing helpers, and `{name}` path segments MUST be URL-encoded.

**Every call SHALL return an error envelope, reads included.** A read SHALL resolve to
`ServerActionResponse<T>` — carrying `response` on success and `errorHeader`, `errorMessage`, `requestId` and
`status` on failure — rather than to `T | null`. A bare `T | null` discards what the service said about the
failure before any caller can report it, which leaves a surface with nothing to state but a sentence this app
wrote. Where a read has no failure to report the envelope costs the caller one member; where it does, that
member is the only route the service's own words have to the operator.

Queries endpoints (base path `/v1/queries`):
- `GET /v1/queries/entities` — list queryable entities
- `GET /v1/queries/entities/schema/{name}` — fetch the field schema for a named entity
- `POST /v1/queries/execute` — execute a structured query; exposed as `executeAction`, returning a `ServerActionResponse` so callers can surface an error header/message on failure
- `POST /v1/queries/execute-sql` — execute an ad-hoc SQL SELECT (body `{ sql }`); exposed as `executeSqlAction`, returning a `ServerActionResponse` with the same result envelope as `execute`
- `POST /v1/queries/translate` — translate a structured query to the external-dialect SQL subset (validation only, no execution); exposed as `translateAction`, returning a `ServerActionResponse<{ sql }>`
- `POST /v1/queries/translate-sql` — translate a SQL SELECT to the structured DSL (body `{ sql }`, validation only, no execution); exposed as `translateSqlAction`, returning a `ServerActionResponse<{ query }>`

Saved queries endpoints (base path `/v1/saved-queries`):
- `GET /v1/saved-queries?scope={personal|common}` — list the saved queries visible at that scope, each returned in full including its body, most recently updated first; the response is wrapped as `{ saved_queries: [...] }` and the client SHALL unwrap it to a bare array. There is no paging and no server-side sorting or filtering
- `POST /v1/saved-queries` — create; exposed as an `*Action` returning a `ServerActionResponse<SavedQuery>`
- `GET /v1/saved-queries/{id}` — read one in full, including its body
- `PUT /v1/saved-queries/{id}` — full replace of the caller-supplied members; exposed as an `*Action` returning a `ServerActionResponse<SavedQuery>`. The service accepts no precondition header, so no `If-Match` is sent
- `DELETE /v1/saved-queries/{id}` — delete; exposed as an `*Action` returning a `ServerActionResponse`

There SHALL be no client-side execute call for a saved query: the stored body is posted to the existing execute endpoints, so a run stays a read and no run state is written to the saved query.

Tables endpoints (base path `/v1/tables`):
- `GET /v1/tables` — list tables; the response is wrapped as `{ tables: [...] }` and the client SHALL unwrap it to a bare array
- `POST /v1/tables` — create a table or enrichment; **identity-only** (`{name, type, description?}`, plus `source_table` for an enrichment). It SHALL NOT send `columns` or any physical key; the created table is returned in `status=PENDING`
- `GET /v1/tables/{name}` — read one table by name
- `PUT /v1/tables/{name}` — update table catalog metadata (`description`, `tag_order`); exposed as `updateTable`, returning a `ServerActionResponse`
- `DELETE /v1/tables/{name}` — delete a table by name
- `POST /v1/tables/{name}/schema` — define the complete physical schema of a not-yet-materialized table (columns + physical keys) **and** materialize it in the same call (issues `CREATE TABLE`, flips to `ACTIVE`); exposed as `defineTableSchema`, returning a `ServerActionResponse`
- `PATCH /v1/tables/{name}/schema` — evolve a materialized (`ACTIVE`) table's columns; exposed as `updateTableSchema`
- `POST /v1/tables/{name}/rows` — insert rows into a table

Pipeline endpoints (base path `/v1/pipelines`), covering both kinds — `enrich` and `aggregate` — in one registry:
- `GET /v1/pipelines` — list pipelines. Deployed builds of the service answer with either a bare array or a `{ pipelines: [...] }` wrapper, so the client SHALL accept both and unwrap to a bare array; only a response that is neither SHALL be read as a failure. **Where the wrapper is used its key differs from the tables listing's `{ tables }`.** The listing accepts three optional filters — `kind`, `enabled`, and `updated_since` — which combine rather than replace one another. The client SHALL support all three on the API surface even where no screen currently drives them. `enabled` SHALL be sent only as the literal `true` or `false`; when the caller expresses no preference the parameter SHALL be **omitted from the query string entirely**, because the service rejects an empty value — along with `1`, `yes`, `on`, `TRUE`, and a repeated parameter — with HTTP 400 rather than reading it as "unfiltered". The response order is total (oldest `updated_at` first, `name` breaking ties)
- `POST /v1/pipelines` — register a pipeline. A pipeline is created **whole in a single request**; unlike a table there is no identity-then-schema split and no draft state. An `enrich` body carries its whole transform as the nested `transform` block (`type`, `model`, `preset`, `params`, `request_template`, `inputs`, `outputs`); `evaluator_name`, `evaluator_version` and a top-level `vars` are refused at the binding with HTTP 400 on either kind. Exposed as an `*Action` returning a `ServerActionResponse`
- `GET /v1/pipelines/{name}` — read one pipeline by name
- `PATCH /v1/pipelines/{name}` — apply the members the request carries: an omitted member is left alone, a presented one is replaced. Exposed as an `*Action` returning a `ServerActionResponse`
- `DELETE /v1/pipelines/{name}` — delete a pipeline by name; exposed as an `*Action` returning a `ServerActionResponse`

A pipeline is addressed by its `name`, which is its identity and is never reassigned; there is no separate id.

Resolution is **kind-scoped**. A listing narrowed to one `kind` carries each pipeline's resolved members — for an enrichment pipeline the composed `response_schema`, the derived `outputs` mapping, the `grain_key` derived from the target enrichment, and the read source's `version_column`, which is absent when that source declares no scan metadata. No `evaluator` object is inlined in any projection; the service no longer serves one. A listing across both kinds omits every resolved member, so a cross-kind grid SHALL render only the flat members every pipeline carries — the authored `transform` among them, since it is declared rather than derived. A disabled pipeline is resolved exactly like an enabled one. `generation` is bumped on every accepted mutation and is the change signal; the service exposes no `ETag`, so no precondition header is sent.

Both pipeline reads SHALL keep a refusal distinct from a failure, and SHALL carry that distinction through the
read envelope's `status` rather than through a dedicated result type. A caller SHALL read a refusal as
`status: 403` on an unsuccessful envelope; every other failure SHALL carry the service's own status and
message. A separate `{ data, isForbidden }` shape is not kept alongside the envelope: it answers one question
the envelope already answers and discards the message the envelope carries.

**No evaluator endpoint SHALL be exposed on the client.** `POST /v1/evaluators` is removed from the
service; `GET /v1/evaluators` and `GET /v1/evaluators/{name}/versions/{version}` survive as a read-only
archive of definitions as they stood before the fold, and `PUT`/`DELETE` on a version still answer HTTP 409
`evaluator_immutable`. The console calls none of them, so `AnalyticsDataApi` SHALL carry no evaluator
method and no evaluator URL builder at all. A client method for a surface that authors nothing is a way to
reintroduce one by accident.

The accepted transform shape depends on `transform.type` and is enforced imperatively by the service rather than by schema validation: `llm` requires `model` and gives every output prose or nothing at all; `sql` forbids `preset`, `model`, `params`, `request_template` and `inputs`, and requires every output to carry an expression. A member belonging to the other branch is rejected, not ignored.

#### Scenario: Client targets the Analytics data-access host

- **WHEN** `analyticsDataApi` is instantiated in `app/api/api.ts`
- **THEN** it is constructed with `host: process.env.DIAL_ANALYTICS_API_URL`

#### Scenario: Client covers the queries endpoints

- **WHEN** `analyticsDataApi` is used
- **THEN** it can issue `GET /v1/queries/entities`, `GET /v1/queries/entities/schema/{name}`, `POST /v1/queries/execute` via `executeAction`, `POST /v1/queries/execute-sql` via `executeSqlAction`, `POST /v1/queries/translate` via `translateAction`, and `POST /v1/queries/translate-sql` via `translateSqlAction`

#### Scenario: Client covers the saved-queries endpoints

- **WHEN** `analyticsDataApi` is used
- **THEN** it can issue `GET /v1/saved-queries` for a given scope (unwrapping `{ saved_queries }`), `POST /v1/saved-queries`, `GET /v1/saved-queries/{id}`, `PUT /v1/saved-queries/{id}`, and `DELETE /v1/saved-queries/{id}`

#### Scenario: Client covers the tables endpoints

- **WHEN** `analyticsDataApi` is used
- **THEN** it can issue `GET /v1/tables` (unwrapping `{ tables }`), `POST /v1/tables` (identity-only), `GET /v1/tables/{name}`, `PUT /v1/tables/{name}` via `updateTable`, `DELETE /v1/tables/{name}`, `POST /v1/tables/{name}/schema` via `defineTableSchema`, `PATCH /v1/tables/{name}/schema` via `updateTableSchema`, and `POST /v1/tables/{name}/rows`

#### Scenario: Client covers the pipelines and evaluators endpoints

- **WHEN** `analyticsDataApi` is used
- **THEN** it can issue `GET /v1/pipelines` (unwrapping `{ pipelines }`), `POST /v1/pipelines`, `GET /v1/pipelines/{name}`, `PATCH /v1/pipelines/{name}`, and `DELETE /v1/pipelines/{name}`
- **AND** it offers no evaluator call: an enrichment pipeline's whole transform travels on the pipeline request

#### Scenario: The client exposes no way to change or delete a registered version

- **WHEN** `analyticsDataApi` is used
- **THEN** it offers no call against any `/v1/evaluators` path, the archive reads included
- **AND** no evaluator write exists to expose

#### Scenario: The pipelines listing omits an unset enabled filter

- **WHEN** the pipelines listing is requested with no preference on `enabled`
- **THEN** the query string carries no `enabled` parameter at all
- **AND** it is not sent as an empty value, which the service rejects with HTTP 400

#### Scenario: The pipelines listing sends every filter together

- **WHEN** the pipelines listing is requested for one kind, enabled only, updated since a given instant
- **THEN** the query string carries `kind`, `enabled=true`, and `updated_since` with that instant
- **AND** the three narrow the result together rather than one replacing another

#### Scenario: A refused read is not reported as a failed one

- **WHEN** the service answers a pipelines listing or a single pipeline read with HTTP 403
- **THEN** the client returns an unsuccessful envelope carrying `status: 403` and no value
- **AND** any other failed read returns an unsuccessful envelope carrying that response's own status

#### Scenario: A failed read carries the service's own words

- **WHEN** any Analytics read fails and the service's response carries an error header, a message, or both
- **THEN** the envelope the caller receives carries them as `errorHeader` and `errorMessage`
- **AND** it carries the `requestId` of the failed request

#### Scenario: A successful read carries its value and no error members

- **WHEN** any Analytics read succeeds
- **THEN** the envelope reports success and carries the value as `response`
- **AND** it carries no `errorHeader` and no `errorMessage`

### Requirement: SDK-backed analytics calls keep the envelope contract
The server API layer SHALL be able to reach the Analytics data-access service through the analytics client of `@epam/ai-dial-typescript-sdk`, via a single client instance per service host, created without any default token. Each call SHALL carry the caller's JWT as its own `authorization` header, taken from the API method's `token` argument, and SHALL send no `authorization` header for a caller without a token. Every SDK request SHALL be registered in the shared request registry for its duration, so that cancelling all requests on logout aborts it, and SHALL be sent with `cache: 'no-store'`. A host that is not an absolute http(s) URL SHALL be refused on first use with an error naming `DIAL_ANALYTICS_API_URL`.

An SDK-backed method SHALL resolve to the same `ServerActionResponse` the hand-written client produces for the same HTTP response: success is decided by the HTTP status alone; `etag` comes from the `etag` header and `requestId` from `traceparent`; a failure carries the service's own `error` as `errorHeader` and `message` as `errorMessage`; a 2xx body carrying an `error` field is a failure; a `text/plain` success body is returned as text; and a cancelled request resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }`. One known difference: a non-JSON success body that is not `text/plain` SHALL be returned as its raw text, while the hand-written client resolves it to `''`.

Every call to the service SHALL be SDK-backed: queries and their CSV exports, saved queries, tables with their schema, rows and access, pipelines, the catalog export and import, data sync and backfill (`AnalyticsDataApi`), dashboards (`DashboardsApi`), the sessions-source setting (`SessionsSourceApi`), the app-routes allowlist (`EnrichmentRoutesApi`), and the activity list and a single activity (`AnalyticsAuditApi`). One call SHALL stay on the hand-written client: the read of a revision snapshot, whose address is a service-relative URL taken from an activity record. The enrichment runner is a different service with no SDK client and is not covered by this requirement.

A method that takes a table, pipeline, saved-query or dashboard identifier SHALL URL-encode it before handing it to the SDK, which places a path parameter in the address as given. A caller's abort signal SHALL abort the SDK request, alongside the logout cancellation.

Three result shapes other than the parsed envelope SHALL match the hand-written client:

- a delete SHALL return its success body as text, unparsed;
- a file download (a query result as CSV, a catalog export) SHALL resolve to an envelope whose value holds the body as a blob, the file name from `content-disposition` (an empty string when the header is absent) and the total from the total-count header only when the service reports one;
- the activity list read for a page render SHALL resolve to the parsed body, to `undefined` when the service answers 403, and to `null` on any other failure or on cancellation.

#### Scenario: Clients for the same host share one SDK instance
- **WHEN** two analytics API clients are constructed for the same host
- **THEN** both use the same SDK instance

#### Scenario: Each call is authorized with its caller's token
- **WHEN** an SDK-backed analytics method is called with a user's token
- **THEN** the request carries `authorization: Bearer <that token>`

#### Scenario: Logout aborts an in-flight analytics call
- **WHEN** the request registry cancels all requests while an SDK call is in flight
- **THEN** the call is aborted

#### Scenario: A failure carries the service's own words
- **WHEN** the service answers an SDK-backed call with 422 and the body `{ "error": "validation_error", "message": "Unknown field" }`
- **THEN** the envelope has `success: false`, `status: 422`, `errorHeader: "validation_error"` and `errorMessage: "Unknown field"`

#### Scenario: Empty-body failure is still a failure
- **WHEN** the service answers an SDK-backed call with a non-2xx status and an empty body
- **THEN** the envelope has `success: false` and that status

#### Scenario: Cancelled call
- **WHEN** an SDK-backed call is aborted
- **THEN** it resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }` instead of throwing

#### Scenario: A name that is not a path segment is encoded
- **WHEN** an SDK-backed method is called for a table or pipeline whose name contains a slash or a space
- **THEN** the request address carries the name percent-encoded as one path segment

#### Scenario: The caller's signal reaches the request
- **WHEN** a query is run with an abort signal and the signal aborts
- **THEN** the signal the request was sent with is aborted

#### Scenario: A delete returns its body as text
- **WHEN** the service answers a delete with a 2xx status and a body
- **THEN** the envelope has `success: true` and the body as an unparsed string

#### Scenario: A download carries the file name and the total
- **WHEN** the service answers a CSV export with a `content-disposition` file name and a total-count header
- **THEN** the envelope's value holds the body as a blob, that file name and that total

#### Scenario: A download without a file name or a total
- **WHEN** the service answers a CSV export with neither header
- **THEN** the file name is an empty string and the value has no total

#### Scenario: A forbidden activity list read
- **WHEN** the service answers the activity list read for a page render with 403
- **THEN** the method resolves to `undefined`

#### Scenario: A failed activity list read
- **WHEN** the service answers the activity list read for a page render with any other non-2xx status, or the call is aborted
- **THEN** the method resolves to `null`

#### Scenario: A revision snapshot is read by the hand-written client
- **WHEN** a revision snapshot is read by the service-relative URL an activity record carries
- **THEN** the request goes to that URL under the service's `v1` segment, not through the SDK

#### Scenario: Settings calls are sent by the SDK
- **WHEN** the sessions-source setting or the app-routes allowlist is read or replaced
- **THEN** the request is sent by the SDK to `/v1/settings/sessions-source` or `/v1/settings/app-routes` on the service host, with the caller's token

#### Scenario: A setting that is not stored is still a success with no value
- **WHEN** the service answers the read of either setting with 404
- **THEN** the method resolves to `{ success: true }` with no value, as before

#### Scenario: A relative host names the variable
- **WHEN** an SDK-backed method runs on a client whose host is empty or not an absolute http(s) URL
- **THEN** it throws an error naming `DIAL_ANALYTICS_API_URL`

### Requirement: Analytics pages fetch initial data server-side

The Analytics pages SHALL be `async` server components (`export const dynamic = 'force-dynamic'`) that fetch their initial data on the server via server actions delegating to `analyticsDataApi`, and pass that data to a client view as props; the client view SHALL own all subsequent interactive state and re-fetching. Fetch failures SHALL be logged (`errorObjLog`); a page whose required single entity is missing SHALL call `notFound()`. Pages SHALL NOT fetch their initial data from a client-side effect.

**A page that renders despite a failed read SHALL hand the client view the failure itself, not a flag.** The
prop SHALL carry the service's `errorHeader`, `errorMessage` and `requestId` where the response supplied them,
so the client view can report what the service said. A boolean prop is not sufficient: it tells the view that
something failed and nothing about what, which leaves the view with only a fixed sentence to show for a
failure the service described.

#### Scenario: Tables catalog data is fetched on the server

- **WHEN** the user navigates to `/tables`
- **THEN** the page awaits the tables list on the server and renders the catalog view seeded with it
- **AND** if the list request fails the page resolves to a not-found result

#### Scenario: Table detail data is fetched on the server

- **WHEN** the user navigates to `/tables/{name}`
- **THEN** the page awaits that table on the server and renders the detail view seeded with it
- **AND** if the table is missing the page resolves to a not-found result

#### Scenario: The pipelines listing is fetched on the server

- **WHEN** the user navigates to `/pipelines`
- **THEN** the page awaits the unfiltered pipelines list on the server and renders the listing view seeded with it
- **AND** if the list request fails the page renders the console rather than a not-found result, handing the view the failure's own header, message and request id

#### Scenario: The queries list is fetched on the server

- **WHEN** the user navigates to `/queries`
- **THEN** the page awaits the saved queries for both the personal and the common scope on the server and renders the grid seeded with them

#### Scenario: A query's data is fetched on the server

- **WHEN** the user navigates to `/queries/{id}`
- **THEN** the page awaits that saved query, the queryable entities, the function catalog, and the schema of the query's primary source on the server
- **AND** if the saved query cannot be read the page resolves to a not-found result

### Requirement: An Analytics read failure is reported by notification, in the service's own words

Where an Analytics surface renders despite a failed read, that failure SHALL be reported by an error
notification rather than by text inserted into the page. A sentence placed in the page's own column flow
reports the same class of event in a different place from the rest of the console — where a failed save, a
failed table read and a failed sessions page all raise a notification — and it shifts the content it sits
above as it arrives and leaves.

**The notification SHALL name the failed action and carry what the service said.** Its title SHALL be this
app's own translated string for the action that failed — "Query not saved", "Could not load pipelines" — and its
body the service's `errorMessage`, and it SHALL carry the failed request's `requestId`. The service's
`errorHeader` SHALL NOT be the title: the analytics service puts a machine code there (`bad_request`,
`rule_validation_failed`), which names no action and reads as noise to an operator. The app's own string SHALL
NOT replace a message the service did supply; where the service's message is withheld on purpose — an identity
or visibility refusal that could disclose whether an object exists — the body MAY be this app's guidance for
that code instead. An operator who cannot quote a request id cannot ask the team running the service about the
failure.

**The report SHALL persist until dismissed.** An error notification SHALL NOT auto-dismiss, because a failure
an operator did not happen to be looking at is a failure they never saw.

**A failure SHALL be reported once.** A surface SHALL raise the notification when the failure first reaches it
and again only when the failure changes — not on every re-render, and not once per row, cell or offered value.

**A statement of absence MAY remain in place, and states only the absence.** Where the notification appears
away from what the operator is looking at — inside a popup, a panel, or a cell — the surface MAY keep a short
statement that there is nothing to show. That statement SHALL NOT be the report of the failure: the cause,
the service's message and the request id belong to the notification.

This requirement does NOT apply where:

- **the failure text is the whole content.** A surface whose entire content is replaced by the failure — an
  empty-state panel standing in for a grid, a page that could not read the one entity it exists to show, a
  grid already rendering its own error state — SHALL keep that statement. Moving it to a notification would
  leave a blank surface with nothing to explain it once the notification is dismissed.
- **the message is form validation.** A rejected field value is not a failed request.
- **the message is a value the service returned.** A recorded error on a pipeline's runtime state, or an
  error message recorded in the usage log for a failed hop, is data this console displays. It is not a
  failure the console suffered, and it stays where it is rendered.

#### Scenario: A degraded surface reports the failure as a notification

- **WHEN** a surface renders its content while one of its reads has failed
- **THEN** an error notification reports the failure
- **AND** no sentence reporting that failure is inserted into the page's content flow

#### Scenario: The notification names the failure and states the service's message and request id

- **WHEN** a read fails and the response carries an error header, an error message and a request id
- **THEN** the notification's title is this app's own string for that failure, not the header
- **AND** its body is the service's message, and it carries that request id

#### Scenario: A response with no header is titled the same way

- **WHEN** a read fails and the response carries a message but no error header
- **THEN** the notification's title is this app's own string for that failure
- **AND** its body is still the service's message

#### Scenario: The report does not disappear on its own

- **WHEN** an Analytics read failure raises its notification
- **THEN** the notification remains until the operator dismisses it

#### Scenario: Re-rendering does not re-raise the report

- **WHEN** a surface holding a failed read re-renders without the failure changing
- **THEN** no further notification is raised

#### Scenario: A replaced surface keeps its statement

- **WHEN** a read fails and the surface has no content to render without it
- **THEN** the surface states that in place, as it did before
- **AND** dismissing any notification leaves that statement on screen

### Requirement: Analytics chips come in two kinds of one size

Every Analytics page SHALL draw a short categorical value as one of two chips. A **status pill** — round, on a
tinted background — states something that changes: a table's lifecycle status, a pipeline's enabled flag or
runtime state, a group's state, a backfill run's status. An **identity tag** — square, on the neutral layer,
with a coloured or secondary label — states what something is: a field type, a table's kind or system flag, a
pipeline's kind, trigger or transform type, a preview column's role, a trace that is Core internal. Both SHALL share one height,
padding and typography, and SHALL size to their label rather than to their container. A value of either kind
SHALL be drawn as a chip wherever it is shown outside a control that edits it, not as a chip on one page and
plain text on another.

This requirement does NOT apply where:

- the value is free text an admin types, such as a column's tag, whose case and length a chip would not keep;
- the value is a metric — a count with its caption, a KPI or a delta — rather than a category;
- the chip is the kit's own `Tag`: a removable filter, or the rows-restricted marker with its icon;
- the Usage breakdown names a route's kind, which it states as text.

#### Scenario: A chip in a grid cell keeps to its label

- **WHEN** a grid column renders a status pill or an identity tag
- **THEN** the chip is as wide as its label, not as wide as the cell

#### Scenario: A pill and a tag side by side line up

- **WHEN** a header shows a status pill beside an identity tag
- **THEN** both are the same height and use the same typography

#### Scenario: A table's kind and system flag read the same in the listing and on the table

- **WHEN** the Tables listing shows a table's type and system flag
- **THEN** each is an identity tag, as it is in the table's own header

### Requirement: Analytics structured-query builder primitives

The system SHALL provide pure builder primitives for the analytics structured-query DSL in
`src/utils/analytics/query-build.ts`, typed exclusively against the enums in
`src/models/analytics/query.ts` (`QueryMode`, `QueryOperator`, `QueryValueType`, `QueryExprType`,
`QuerySortDirection`, `QueryPageType`). The primitives SHALL cover field and value expressions, the
`and`/`or`/`le`/`ne`/`gt`/`ico`/`in`/`is not null` nodes, function expressions with an optional `distinct`
flag, aliased output columns, sort items, an offset page, and **both** query envelopes — aggregate and row
mode. It SHALL provide no lower-bound primitive of its own: the only lower bound these queries need arrives
from `timeRangePredicates`, which builds both range bounds together.

Each envelope SHALL set `mode` explicitly, because the service requires `mode` and never infers it. The
offset page SHALL carry `include_total` as a caller-supplied value rather than a fixed one: the service
populates `totalCount` for row-mode queries and returns none for aggregate mode, so whether a total is worth
requesting is a property of the query being built.

The builder SHALL encode the backend's literal rules so callers do not have to remember them: a timestamp
value SHALL serialize as a decimal epoch-millisecond string with `value_type: 'timestamp'`, because the
service parses timestamp literals as longs and rejects ISO-8601 strings. The epoch-millisecond rule has a
single source of truth — the builder SHALL reuse `timeRangePredicates` from
`components/Analytics/QueryBuilder/utils/time.ts` rather than re-deriving the `ge`/`le` pair.

The `ico` primitive (case-insensitive contains, SQL `ILIKE`) SHALL take the search term as a plain string
and construct the literal itself, rather than accepting a caller-built value expression: the service rejects
a non-string or null right operand for the contains operators with HTTP 400, so the literal type is not the
caller's to choose. The term SHALL be passed through verbatim — the service wraps it in `%…%` and escapes
`%`, `_` and `\` itself, so adding wildcards in the builder would search for them literally.

The builder MUST NOT reuse `src/utils/structured-query/build.ts`; that module targets the evaluation DSL
(`models/evaluation/structured-query.ts`) whose enums are structurally different, so sharing it would be a
type error rather than a simplification.

#### Scenario: Timestamp literal serializes as epoch milliseconds

- **WHEN** a timestamp value expression is built from a `Date`
- **THEN** its `value_type` is `timestamp` and its `value` is the decimal epoch-millisecond count as a
  string, containing no ISO-8601 date punctuation

#### Scenario: Comparison predicate carries a field and a typed literal

- **WHEN** an `le`, `ne`, or `gt` predicate is built for a field and a literal
- **THEN** the node is `{ op, args: [fieldExpr, valueExpr] }` with the field expression first

#### Scenario: Each envelope sets its mode explicitly

- **WHEN** an aggregate query envelope and a row-mode query envelope are built
- **THEN** the first sets `mode: 'aggregate'` and the second sets `mode: 'row'`
- **AND** neither leaves `mode` to be inferred from `group_by` or `select`

#### Scenario: The offset page carries the caller's total request

- **WHEN** an offset page is built requesting a total, and again not requesting one
- **THEN** `include_total` is `true` in the first and `false` in the second

#### Scenario: Contains predicate always carries a string literal

- **WHEN** an `ico` predicate is built for any term, including one that looks numeric or boolean
- **THEN** its right operand is a value expression with `value_type: 'string'`

#### Scenario: Contains predicate adds no wildcards of its own

- **WHEN** an `ico` predicate is built for a term containing `%` or `_`
- **THEN** the literal is the term exactly as supplied, with no surrounding `%` and no escaping applied

### Requirement: A client-issued analytics query is cancellable and its cancellation reaches the service

A page that issues analytics queries from the client SHALL be able to cancel them, and a cancelled query
SHALL stop the work behind it rather than only stopping the caller from listening.

Client-issued queries SHALL therefore go through a **route handler**, `POST /api/analytics/query`, and not
through a server action. A server action carries no `AbortSignal`: the client cannot call it off, so a page
left mid-load keeps its reads running and receives, from the framework rather than from the service, an
error it then reports as a failed load. The handler SHALL delegate to the same `analyticsDataApi` method as
the equivalent server action and SHALL return the same `ServerActionResponse<T>` envelope, so nothing but
the transport differs.

The handler SHALL **refuse a caller it cannot authenticate** while authentication is enabled, rather than
passing the request on without an authorization header. The app's middleware does not cover `/api`, whereas
a server action posts to a page path it does cover, so the guard the action inherited has to be stated here
— and what is behind this endpoint is read-only SQL against the analytics service.

Every answer SHALL be that same envelope, failures included: a request carrying neither a query nor a
statement, and a transport error the client throws, both reach the caller as an envelope rather than as a
framework error page, which the caller cannot parse and would report as a parser fault.

The handler SHALL pass the **incoming request's abort signal** through to the data-access call, and
`BaseApi` SHALL honour an external signal alongside the one it already keeps for logout. A client that
aborts therefore ends the service request too.

Server-side prefetch SHALL continue to use server actions: a page's initial data is fetched before anything
is on screen, so there is no caller to cancel it. This requirement governs queries a mounted view issues
for itself.

Cancellation SHALL be handled in **one place**: a shared hook that owns the controllers for the view using
it and aborts them when that view unmounts. Every client caller of the analytics query endpoint SHALL use
it rather than issuing its own request.

A cancelled query SHALL NOT be reported as a failure — no error state, no notification. Nothing is waiting
for the answer, and a page the operator has left is not a page to raise an alarm on. A failure the service
did report SHALL be surfaced as before, carrying the service's own message.

#### Scenario: Leaving a page cancels the queries it started

- **GIVEN** a view whose queries are still in flight
- **WHEN** the operator navigates away before they resolve
- **THEN** each in-flight query is aborted
- **AND** the service request behind it is ended rather than left running

#### Scenario: A cancelled query raises nothing

- **GIVEN** a view whose queries are still in flight
- **WHEN** the operator navigates away and a cancellation reaches the caller
- **THEN** no error notification is raised
- **AND** no widget records a load failure

#### Scenario: A real failure is still reported

- **WHEN** the service refuses a client-issued query
- **THEN** the caller receives the envelope's `errorMessage` or `errorHeader`
- **AND** the failure is reported as it was before

#### Scenario: An unauthenticated caller is refused

- **GIVEN** authentication is enabled and the caller carries no session
- **WHEN** it posts a query to the route handler
- **THEN** the handler answers 401 and issues no request to the analytics service

#### Scenario: A transport failure reaches the caller as an envelope

- **WHEN** the call to the analytics service throws rather than answering
- **THEN** the caller receives a failure envelope carrying the thrown message
- **AND** no framework error page reaches it in place of one

#### Scenario: Server-side prefetch is unchanged

- **WHEN** an Analytics page prefetches its initial data
- **THEN** it does so through a server action delegating to `analyticsDataApi`, not through the route
  handler

