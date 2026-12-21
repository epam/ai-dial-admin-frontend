## Why

The admin console moved every non-Analytics page onto a shared page shell — a 64px header, a raised content
surface, breadcrumbs on detail pages — and in the same step dropped the global padding the content area used
to give every page. Analytics pages were left out of the shell but lost the padding with everyone else, so
their titles and header actions now sit against the top edge of the content area (Issue #5884). Bringing
Analytics onto the same shell fixes the spacing and makes Analytics look like the rest of the console.

## What Changes

- Analytics listing pages — Dashboards (usage, custom and the telemetry fallback), Queries (draft and saved
  query), Sessions, Tables and Pipelines — get the shared listing header: one level-one title in a 64px row
  with 24px side padding, page actions on the right, contextual Help last at `lg` and wider.
- Their body moves onto the shared raised surface (`bg-layer-raised-subtle`, `shadow-md`, 12px top-left
  corner) directly under the header. Controls that sat beside the old title — the Sessions provenance line
  and summary, the dashboard switcher and filters, the query heading row — stay with the content, on the
  surface.
- Analytics detail pages — a session, a table, a pipeline — get the shared detail header: route breadcrumbs
  (`Tables > <name>`) with a copy control for the final crumb, applicable status badges after it, and the
  page's actions at the right with Help last. The entity name heading the old in-page header is dropped,
  since the final breadcrumb states it.
- The session detail keeps the session's title as the heading of its content; its id leaves the meta row,
  because the breadcrumb now states it and offers the copy.
- Analytics grids keep their own frame and row height.

## Non-goals

- No mobile-specific redesign of Analytics pages: no new mobile bottom bar, no mobile-only header layout.
  Mobile gets only what the shared header components already do.
- No change to Analytics grid styling, row height or grid behavior.
- No change to what any page shows or does beyond where its title, badges and actions sit.
- No change to the shared header components themselves.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `listing-page-layout`: the header, Help and content-surface requirements extend to Analytics listing
  pages; the Analytics grid exclusion stays.
- `detail-page-layout`: the header, actions and surface requirements extend to Analytics detail pages.
- `analytics/session-trace-listing`: the session detail header no longer states the session id in its meta
  row; the breadcrumb states and copies it.
- `analytics/custom-dashboards`: the dashboard switcher is placed with the dashboard controls on the page,
  not in the page header.

## Impact

- Analytics page components under `apps/ai-dial-admin/src/components/Analytics/` (`Usage`,
  `CustomDashboards`, `QueryBuilder`, `SessionsTrace`, `Tables`, `Pipelines`) and
  `components/Telemetry/DashboardView.tsx`.
- `components/Breadcrumbs/utils.ts`: Analytics routes stop being excluded from the detail shell, which also
  hides the separate mobile breadcrumb row on those detail pages (the detail header carries the trail).
- Reuses `Common/PageHeader`, `Common/ListingSurface`, `EntityHeaderControls/DetailHeader` and
  `ListView/List` (`isListingPage`, `isGridUnchanged`) without changing them.
- Component tests of the touched Analytics views.
