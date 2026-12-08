No browser-verification task: the user checks the board UI themselves (standing decision for analytics boards);
the logic is covered by unit tests.

## 1. Data

- [x] 1.1 Add `getPackageCatalog` (with issue times) and `getSpendingLimitMode` to `app/[lang]/dashboards/actions.ts`
- [x] 1.2 Build grants, holder limits and group counts in `components/Analytics/Usage/Packages/grants.ts`
- [x] 1.3 Add the usage-log queries in `Packages/queries.ts` with harness, model and consumer filters
- [x] 1.4 Load the board in parts with per-part pending state in `Packages/use-packages-data.ts`
- [x] 1.5 Build the view parts, filter options and per-widget loading in `Packages/view.ts`
- [x] 1.6 Count the month and its days by Core's reset schedule (`getRateLimitSchedule`, `Packages/utils.ts`)
- [x] 1.7 Count refused apps by the project of their key and show their cost objects (`queries.ts`, `view.ts`)

## 2. Board

- [x] 2.1 Add the Packages option to `DashboardSwitcher` and route it in `app/[lang]/dashboards/page.tsx`
- [x] 2.2 Add `PackagesDashboard` with month picker, filter bar and refresh
- [x] 2.3 Add the KPI cards (`PackagesKpis`), sharing card widths with `KpiRow` through `useKpiCardBasis`
- [x] 2.4 Add the widgets: `PackagesBurnUp`, `PackagesDailySpend`, `PackagesRiskChart`, `PackagesLimitUse`
- [x] 2.5 Add per-widget loading: `PackagesLoadingShimmer`, `PackagesChartLoading`, `shimmer-cards` theme utility
- [x] 2.6 Put every board text in the `AnalyticsPackages` i18n section
- [x] 2.7 Name the cost-object filter "Cost object", as the admin names it elsewhere

## 3. Tests and checks

- [x] 3.1 Unit tests for `utils.ts`, `grants.ts`, `view.ts` and `queries.ts` under `Packages/tests/`
- [x] 3.2 Run typecheck, spec typecheck, lint and the affected tests
