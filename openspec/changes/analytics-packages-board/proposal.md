## Why

Admins who hand out model packages to people, groups and API keys cannot see from the admin console how the
money allocated through those packages is being spent within the month, who is about to run out of a limit, and
whether packages are sized right. The usage log already records which package paid for each request, and Core
holds the packages themselves, so the answer can be built from data that exists today.

## What Changes

- A second built-in board, **Packages**, on the Dashboards page, reached through the dashboard switcher and
  addressed by a query parameter, so a link opens it directly.
- The board covers one month at a time, counted as Core's spending limits count it (Core's reset time and time zone), (current month by default, earlier months selectable) and the
  whole organization.
- Four KPI cards: spent so far, monthly forecast, allocation, and consumers that hit their limit — the last with
  the current spending-limit mode in its hint.
- Four widgets: spend against allocation over the month, spend by day, who runs out of the limit and when, and
  how much of their limit consumers use.
- Filters by cost object, package, consumer type, harness and model.
- Each widget loads on its own and shows a loading shimmer while its data is on the way; a reload keeps the
  previous figures visible until the new ones arrive.

## Capabilities

### New Capabilities

- `analytics/packages`: the built-in Packages board — how it is reached, its month, the allocation it counts,
  its KPI cards, widgets, filters and per-widget loading.

### Modified Capabilities

None. The analytics index gains a routing row for the new sub-capability.

## Non-goals

- Drill-down by person, cost object or package beyond what the filters give; the board is an organization-wide view.
- Editing packages or limits from the board.
- Counting refused requests that Core never writes to the usage log.

## Impact

- New feature folder `apps/ai-dial-admin/src/components/Analytics/Usage/Packages/`.
- `app/[lang]/dashboards/page.tsx` and `DashboardSwitcher` gain the built-in board option; the usage dashboard
  is unchanged.
- Three new server actions in `app/[lang]/dashboards/actions.ts` read the package catalog, the spending-limit
  mode and the limit reset schedule from Core.
- The KPI card width logic moves out of `KpiRow` into a hook both boards share; `KpiRow` behaves as before.
- A `shimmer-cards` utility is added to the app theme.
- New i18n section `AnalyticsPackages`.
