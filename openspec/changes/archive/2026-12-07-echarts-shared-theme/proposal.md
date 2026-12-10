## Why

Each of the app's ECharts charts (19 render sites in 16 components) builds its whole look by hand: axis lines, grid lines, label sizes, tooltip and
series colors are copied into every option builder, and have drifted apart. Three visible problems follow from that.
Chart text is drawn in ECharts' default `sans-serif` instead of the app font (`--theme-font`, falling back to Inter),
because no chart sets a font. The Telemetry charts hardcode dark-theme hexes (`Telemetry/Dashboards/LineChart/constants.ts`,
marked `TODO: color variables`), so they look wrong in the light theme. And three unrelated series palettes are in use
(`SLICE_COLORS`, `CHART_SERIES_COLOR_CYCLE`, the latency pair). ECharts has a built-in answer: a theme registered once
(`echarts.registerTheme`) supplies the defaults every chart inherits.

## What Changes

- Add one shared chart theme in a light and a dark variant, built at runtime from the same theme palette
  `useChartColors` already reads. It is not a static JSON export from the ECharts theme builder, because fixed hex
  values would not follow the light/dark switch. The builder stays useful for trying out a look; its choices are
  copied into the code-built theme.
- The theme sets the chart font to the app's resolved font, the default series palette (the Query Builder set,
  `CHART_SERIES_COLOR_CYCLE`), and the default axis, grid line, legend and tooltip styling (the latter matching
  `CHART_TOOLTIP_STYLE`).
- Every chart render site uses the shared theme, so all charts get the app font right away and follow a theme
  switch.
- Move the Telemetry charts fully onto the theme: drop their hardcoded colors so they render correctly in both
  light and dark.
- Other charts keep their current option builders in this change; their copied styling is removed in follow-up
  changes (see Non-goals).

## Non-goals

- Removing the copied axis/grid/label styling from the Usage, Packages, Query Builder, Test Suites, Eval health and
  Deployments charts. Their explicit options keep overriding the theme, so they look the same apart from the font.
  Each area moves over in its own follow-up.
- Making charts follow custom themes from the themes service. `getThemePalette` still knows only light and dark,
  and any other theme gets the light colors. The shared theme is where that fix will land, in a separate change.
- Replacing `SLICE_COLORS` on the Usage donuts or the latency pair. Those are explicit per-chart colors and change
  with their area's follow-up.
- Any change to ECharts or echarts-for-react versions, or to chart types, data or interactions.

## Capabilities

### New Capabilities

- `chart-theme`: the shared look every ECharts chart inherits: one theme per light/dark mode built from the
  theme palette, the app font in chart text, a default series palette, and charts following a theme switch.

### Modified Capabilities

None. No existing spec describes chart styling; the Telemetry dashboards' light-theme fix is covered by `chart-theme`.

## Impact

- New: the theme builder and its registration, plus a single themed chart entry point that every render site
  uses (placement per `.claude/rules/components.md`).
- Changed: every `ReactECharts` render site (Usage charts and KPI sparkline, Packages, Query Builder result chart,
  Custom dashboard widgets, Test Suites trends, Eval health distribution, Deployments metric cards, Telemetry
  line charts) switches to the themed entry point; `Telemetry/Dashboards/LineChart/constants.ts` loses its hex
  values.
- Behavior: chart text changes font everywhere; Telemetry chart colors change in the light theme. Charts are
  recreated when the user switches light/dark (echarts-for-react re-initializes on a theme change).
- Tests: specs that assert colors in Telemetry options change; new unit tests for the theme builder.
- Shared code: `useChartColors` / `getChartColors` and `CHART_TOOLTIP_STYLE` become inputs of the theme. Their
  current callers keep working unchanged.
