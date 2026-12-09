## 1. Theme builder

- [x] 1.1 Add `buildChartTheme(palette, fontFamily)` in `apps/ai-dial-admin/src/utils/themes/build-chart-theme.ts`, a pure function returning the ECharts theme object described in design D6: `color` from `CHART_SERIES_COLOR_CYCLE`, transparent background, `textStyle`, all four axis types, legend and its page controls, `tooltip` from `CHART_TOOLTIP_STYLE` with the axis pointer color. The `ChartTheme` types live next to `ThemePalette` in `src/models/theme.ts`.
- [x] 1.2 Add `useChartTheme()` in `apps/ai-dial-admin/src/hooks/use-chart-theme.ts`. It reads `useThemePalette()`, resolves the font from `getComputedStyle(document.body).fontFamily` on the client on every render (falling back to `sans-serif` on the server), and returns the `buildChartTheme` result memoized on the palette and the font string (design D5).

## 2. Themed entry point

- [x] 2.1 Add `apps/ai-dial-admin/src/components/Common/Chart/ThemedChart.tsx`. It renders `ReactECharts` with every caller prop and `ref` passed through, and sets `theme={useChartTheme()}` after the spread (design D3).
- [x] 2.2 Switch the Analytics render sites from `ReactECharts` to `ThemedChart`, changing nothing else: `Analytics/CustomDashboards/Widget/WidgetResult.tsx`, `Analytics/QueryBuilder/Result/SeriesChart.tsx`, `Analytics/Usage/Charts/DonutFigure.tsx`, `Analytics/Usage/Charts/TimeSeries.tsx`, `Analytics/Usage/Kpi/Sparkline.tsx`, and `Analytics/Usage/Packages/PackagesBurnUp.tsx`, `PackagesDailySpend.tsx`, `PackagesLimitUse.tsx`, `PackagesRiskChart.tsx`. The four Packages charts are not on `development` yet, so this branch leaves them out; they switch over in the Packages change.
- [x] 2.3 Switch the remaining render sites the same way: `Deployments/Common/MetricCard/DistributionCard.tsx`, `Deployments/Common/MetricCard/GaugeCard.tsx`, `EvalSystemHealth/HealthDistributionChart.tsx`, `TestSuites/Trends/MetricTrends/MetricTrendCard.tsx`, `TestSuites/Trends/OverallScoreTrend/OverallScoreTrend.tsx`, `TestSuites/Trends/TestCases/LatestRunCard.tsx`. Keep `use-sticky-echarts-tooltip.ts` on its type-only `ReactECharts` import.

## 3. Telemetry onto the theme

- [x] 3.1 Remove every color from `apps/ai-dial-admin/src/components/Telemetry/Dashboards/LineChart/constants.ts`: the axis, split line, axis label, axis name, legend and page-icon hexes, the axis pointer color, both `color` keys, and `MULTI_SERIES_COLORS`. Turn the single-series area fill into an opacity-only `areaStyle`. Keep layout, formatters and `smooth` unchanged (design D7). Drop `MULTI_SERIES_COLORS` from anything else that imports it.
- [x] 3.2 Render `ThemedChart` in `Telemetry/Dashboards/LineChart/LineChart.tsx`.

## 4. Unit tests

- [x] 4.1 `utils/themes/tests/build-chart-theme.spec.ts`: for both `fallbackLightTheme` and `fallbackDarkTheme`, check that the series palette equals `CHART_SERIES_COLOR_CYCLE` in order, that the font family is passed through to `textStyle`, that axis labels, grid lines and legend use the given palette's colors, and that the light theme output contains no dark-palette color and vice versa.
- [x] 4.2 `hooks/tests/use-chart-theme.spec.ts`: the theme follows a `currentTheme` switch through the mocked `ThemeContext`, the font comes from the body's computed font family, and the result keeps the same object identity across re-renders with the same theme. Restore any `getComputedStyle` spy through Vitest (testing.md §10).
- [x] 4.3 `components/Common/Chart/tests/ThemedChart.spec.tsx`: using the global `echarts-for-react` mock's calls, check that caller props (`option`, `opts`, `notMerge`, `style`, `className`, `onEvents`, `ref`) arrive unchanged and that `theme` is the hook's output even when a caller passes its own `theme`.
- [x] 4.4 Update the Telemetry specs that assert option colors, and add assertions that `lineChartDefaultOptions` and `multiSeriesLineChartOptions` contain no hex color values.

No browser-verification task: the user chose to check the charts visually after implementation, because chart text and colors are drawn as pixels that the role-based verification gate cannot address.

## 5. Quality checks

- [x] 5.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and `npm run lint:specs`, and fix everything they report.
- [x] 5.2 Run `npm run test` as the final gate and confirm it passes with no test files failing.
