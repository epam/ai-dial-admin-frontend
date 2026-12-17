## 1. Listing pages with a grid

- [x] 1.1 `Analytics/Tables/TablesView.tsx`: pass `isListingPage` and `isGridUnchanged` to `ListEntities`, so the title, table-level actions and Help render in `PageHeader` and the grid sits on `ListingSurface` with its existing frame
- [x] 1.2 `Analytics/Pipelines/PipelinesView.tsx`: same as 1.1, keeping the Columns button and Create pipeline in the header

## 2. Listing pages without a grid

- [x] 2.1 `Analytics/Usage/UsageDashboard.tsx`: replace the `<h1>` with `PageHeader` (`Dashboards` title, `HelpButton isPageHeader`) and move controls and widgets into `ListingSurface` (`overflow-auto p-6`)
- [x] 2.2 `Analytics/CustomDashboards/CustomDashboardView.tsx`: same shape as 2.1; switcher, time filter, compare, refresh and edit controls stay at the top of the surface
- [x] 2.3 `Telemetry/DashboardView.tsx`: `PageHeader` with the Grafana link as a header action, `Dashboard` on the surface
- [x] 2.4 `Analytics/SessionsTrace/SessionsTraceView.tsx`: `PageHeader` with the Sessions title; provenance line, summary, toolbar and grid on the surface
- [x] 2.5 Queries draft and saved-query pages (`Analytics/QueryBuilder` page components used by `app/[lang]/queries/page.tsx` and `queries/[id]/page.tsx`): `PageHeader` with the `Queries` title, the three-pane layout on the surface; `QueryBuilder/Layout/QueryHeader.tsx` heading becomes `<h2>`

## 3. Detail pages

- [x] 3.1 `Breadcrumbs/utils.ts`: remove `AnalyticsTables`, `AnalyticsPipelines` and `SessionsTrace` from `NON_DETAIL_SHELL_ROUTES`; update `Breadcrumbs/tests/utils.spec.ts` for `isDetailPage` on those routes
- [x] 3.2 `Analytics/Tables/TableDetailView.tsx`: render `DetailHeader` with the table badges as `statusBadges` and the action group as children; drop the name `<h1>`; content on the raised detail surface
- [x] 3.3 `Analytics/Pipelines/Common/PipelineDetailFrame.tsx`: `DetailHeader` with enabled and runtime badges (hidden in JSON mode as now) and the pipeline actions; drop the name heading; content on the raised detail surface
- [x] 3.4 `Analytics/SessionsTrace/Detail/SessionDetailView.tsx` and `SessionDetailHeader.tsx`: `DetailHeader` above; title + meta row at the top of the surface; remove the id meta entry and its copy button, and the id heading when the title role is unbound

## 4. Tests

- [x] 4.1 Update the component specs of every view touched in 1–3 to assert the shared header (level-one title or breadcrumb, Help last, actions in the header) and the moved content; add cases where a view had none
- [x] 4.2 Update `SessionDetailHeader` specs for the removed id entry and the unbound-title case

## 5. Browser verification

- [x] 5.1 Run the `spec-browser-verify` skill for this change against the local app (analytics enabled, auth disabled, desktop width): it builds a VerificationRequest from the delta scenarios and spawns `spec-verification-gate` through the Playwright MCP; resolve every `fail` verdict before continuing

## 6. Quality checks

- [x] 6.1 Run `node .claude/skills/ui-kit-review/scan-diff.mjs` and resolve every hit
- [x] 6.2 Run `npm run lint`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`; all pass
