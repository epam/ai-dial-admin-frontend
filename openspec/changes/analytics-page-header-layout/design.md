## Context

PR 5856 (Issue #5855) introduced the shared shell — `Common/PageHeader`, `Common/ListingSurface`,
`EntityHeaderControls/DetailHeader` — and removed the `px-4 pt-4 md:px-6 md:pt-6` padding from
`Content.tsx`, because every adopted page now owns its spacing through those components. Analytics pages
still draw their own title (`<h1 className="dial-h1-text">` inside each view) and rely on the removed padding.
`Breadcrumbs/utils.ts` keeps all Analytics routes in `NON_DETAIL_SHELL_ROUTES`, so `Content` treats their
detail pages as non-detail and shows the separate mobile breadcrumb row.

Exemplars: `EvalSystemHealth/SystemHealth.tsx` (PageHeader + `ListingSurface className="overflow-auto p-6"`)
for a non-grid page, `ListView/List.tsx` with `isListingPage` for a grid listing, and any asset `View` with
`DetailHeader` for a detail page.

## Goals / Non-Goals

**Goals:**
- Every Analytics page renders through the shared header and surface, with the spacing of Models and System
  Health on desktop.
- No Analytics grid changes its look: listing grids opt out of `listing-page-grid` styling.

**Non-Goals:**
- No new props on the shared header components (they fit as they are).
- No mobile-specific layout work beyond what the shared components already do.

## Decisions

**Listings with a grid go through `ListEntities` listing mode.** `TablesView` and `PipelinesView` already
use `ListEntities`; passing `isListingPage` gives them `PageHeader` with Help and the surface, and
`isGridUnchanged` keeps the grid frame and 56px rows out. Alternative — wrapping them in PageHeader by hand —
duplicates what `ListEntities` already does. The Tables backfill banner (`description`) stays inside the body.

**Non-grid listings wrap their content in `PageHeader` + `ListingSurface`.** Usage dashboard, custom
dashboard, telemetry `DashboardView`, Sessions, and both Queries pages: the view's root becomes the
`SystemHealth` shape, the old `<h1>` is removed, and everything that followed the title moves into the
surface with `p-6`. Page-level actions (telemetry Grafana link) go to the header; content controls
(switcher, time filter, compare, refresh, edit) stay on the surface, since they act on the content and the
specs tie them to it. The query builder's three-pane layout sits on the surface as is; `QueryHeader` stays
the heading row of the middle pane, so its `<h1>` becomes `<h2>` — the page's one level-one heading is now
in `PageHeader`.

**Detail pages use `DetailHeader`.** Remove `AnalyticsTables`, `AnalyticsPipelines` and `SessionsTrace` from
`NON_DETAIL_SHELL_ROUTES`; `isDetailPage` then reports their `[id]` routes as detail pages, which is what
`Content` uses to hide the mobile breadcrumb row. `AnalyticsQueries` and `Dashboard` stay in the list:
`/queries/[id]` and `/dashboards/[id]` keep the listing shell, as the reference design shows a saved query
under the `Queries` title. In each detail view:
- `TableDetailView`: status, restriction and identity badges go to `statusBadges`; the action group
  (change bar, JSON toggle, Delete, Add columns/rows, Connect) goes to `DetailHeader` children; the name
  `<h1>` is dropped. Content below goes onto a raised detail surface, matching other detail pages.
- `PipelineDetailFrame`: enabled and runtime badges to `statusBadges` (still hidden in JSON mode, as now),
  actions to children, name heading dropped.
- `SessionDetailView`: `DetailHeader` with no badges or actions; `SessionDetailHeader` stays at the top of the
  surface as the title + meta row, without the id entry and its copy button (the breadcrumb's copy replaces
  it). When the title role is unbound, the id `<h1>` is removed rather than kept.

Alternative — keep each view's own title row and only restore padding — fixes the spacing but leaves
Analytics looking different from the rest of the console, which the user rejected.

**Breadcrumb labels need no new config.** `breadcrumbConfig` already names the Analytics roots
(`Tables`, `Pipelines`, `Sessions`), and the final crumb is the decoded route segment: the table name, the
pipeline name, the session's `client_session_id` (the listing builds the route from that field).

## Risks / Trade-offs

- [A session id is long and the breadcrumb truncates it] → the kit breadcrumbs truncate the final crumb and
  Copy copies the full value, the same as long asset ids today.
- [Moving the table's many actions into a 64px header may overflow on narrow desktops] → `DetailHeader`
  already lets its action group shrink; check at `lg` width in tests via the existing layout specs' approach,
  and keep the change bar first so Save/Discard stay visible.
- [Session detail's trace view is a full-height overlay inside the view] → it stays inside the surface; the
  header remains above it, which also gives the reader the way back to Sessions.
- [Removing routes from `NON_DETAIL_SHELL_ROUTES` changes mobile: the separate breadcrumb row disappears on
  those detail pages] → the detail header carries the trail on mobile too, as on every other detail page;
  this is the shared components' behavior, not new mobile design.
