## Context

See proposal.md (Why) for the problem. Current state that shapes the approach:

- 19 `ReactECharts` render sites in 16 component files import `echarts-for-react` directly. None passes a
  `theme`.
- Chart colors already come from the theme in concrete form: `useThemePalette()` → `getThemePalette(currentTheme)`
  returns `fallbackLightTheme` / `fallbackDarkTheme` (`src/utils/themes/`), and `useChartColors()` maps that to
  `ChartColors`. ECharts draws on canvas (or SVG for `DonutFigure`) and cannot resolve CSS variables, which is why
  this mapping exists. The tooltip is the exception: it is a DOM node, so `CHART_TOOLTIP_STYLE` uses CSS variables
  directly.
- The app font is `var(--theme-font, var(--font-inter))` (`app-theme.css`), where `--font-inter` is the hashed
  family name `next/font` generates in `src/app/layout.tsx`. ECharts needs a concrete family string, not a
  variable.
- `echarts.init(el, theme)` accepts either a registered theme name or a theme object, and echarts-for-react
  deep-compares its `theme` prop, re-initializing the chart only when the value actually changes.
- Tests stub `echarts-for-react` globally in `test-setup.tsx` (`vi.fn` rendering a `div`), so the props a chart
  receives, `theme` included, can be asserted from the mock's calls.

## Goals / Non-Goals

**Goals:**

- One place that defines the chart defaults (font, text, axes, grid lines, legend, tooltip, series palette), built
  from the same palette the rest of the chart code reads.
- One entry point for rendering a chart, so a new chart gets the theme just by using it.
- Telemetry line charts carry no colors of their own.

**Non-Goals:**

- Series-type defaults (line width, smoothing, symbols, bar width, gauge styling). Charts differ legitimately
  there, and the follow-up area clean-ups decide which of them to share.
- Changing `useChartColors` / `ChartColors` or their callers.

## Decisions

### D1. Build the theme in code from the palette, not from a theme-builder JSON

`buildChartTheme(palette, fontFamily)` is a pure function in `src/utils/themes/build-chart-theme.ts` that returns
an ECharts theme object. It takes the same `ThemePalette` that `useThemePalette()` returns.

- Alternative: export two JSON files from the ECharts theme builder (light and dark) and register them. Rejected:
  it duplicates hex values that already live in `fallbackLightTheme` / `fallbackDarkTheme`, which will drift.
  It also fixes the set at two modes, so the later custom-theme change would have to throw it away.
- The theme builder is still the place to try out a look. Its choices get copied into `buildChartTheme`.

### D2. Pass the theme object to each chart, don't register it by name

The themed entry point passes the theme object straight to the chart's `theme` prop. `echarts.registerTheme` is
not used.

- Alternative: call `registerTheme('dial-light' | 'dial-dark', …)` once at startup and pass the name. Rejected:
  - it needs a startup hook that is guaranteed to run before the first chart initializes;
  - it binds the theme to two fixed names, while the palette is really a function of the current theme;
  - it adds module-global state, which test files sharing one environment (`isolate: false`) would have to reset.
- Passing the object is the same ECharts theme feature without the registry. Because echarts-for-react
  deep-compares the prop, the chart re-initializes only when the palette or font really changes.

### D3. A `useChartTheme` hook and a `ThemedChart` wrapper

- `src/hooks/use-chart-theme.ts`: `useChartTheme()` reads `useThemePalette()` and the resolved app font, and
  returns `buildChartTheme(palette, fontFamily)`, memoized on the palette and the font.
- `src/components/Common/Chart/ThemedChart.tsx`: the single place that renders `ReactECharts`. It accepts the
  same props and a `ref`, so the code that reaches the chart instance (through a `ref` or `onChartReady`) keeps
  working: `SeriesChart`, `TimeSeries`, `use-sticky-echarts-tooltip`, and `OverallScoreTrend` with its threshold
  hover. Caller props are
  spread first and `theme` is set after the spread, because the wrapper controls the theme and a caller must not
  override it (components.md §3). It is domain-free, so it belongs in `Common/`.
- Every render site swaps `ReactECharts` for `ThemedChart` and changes nothing else.
- Alternative: have each site pass `theme={useChartTheme()}` itself. Rejected: 19 sites, and every future
  chart, would each have to remember the theme call.

### D4. No lint guard on the entry point

Using `ThemedChart` stays a convention, the same way other Common components are used.

- Alternative: a `no-restricted-imports` rule allowing a value import of `echarts-for-react` only in
  `ThemedChart.tsx`. Rejected as too much policing for one import. A chart that imports the library directly
  still works; it only misses the shared defaults, which shows up in review or on the light theme.

### D5. Resolve the font from the rendered page

The hook reads `getComputedStyle(document.body).fontFamily` on the client. That already folds
`--theme-font` and the hashed Inter family into one concrete string. It reads the value on every render and
memoizes the theme on the resulting string. `ThemeProvider` applies a theme's CSS variables synchronously
before it updates `currentTheme`, so the re-render after a theme switch already sees a theme's own
`--theme-font`. An equal string keeps the same theme object, so charts are not re-initialized. On the server it
falls back to `sans-serif`. Nothing in
the server markup depends on it, because echarts-for-react renders only an empty container on the server and
initializes in an effect, so there is no hydration mismatch.

- Alternative: hardcode `Inter`. Rejected: canvas would not match the hashed `next/font` family name, and a
  theme's own font would be ignored.

### D6. What the theme sets

These are kept to what the charts already agree on most, so non-migrated charts barely change:

- `color`: `CHART_SERIES_COLOR_CYCLE` (the six Query Builder colors).
- `backgroundColor`: transparent, so cards keep their own layer color.
- `textStyle`: the resolved font family, `text-secondary` color, size 12.
- Every axis type (`categoryAxis`, `valueAxis`, `timeAxis`, `logAxis`):
  - `axisLabel` and `nameTextStyle` in `text-secondary`;
  - `splitLine` in `text-primary` at the low alpha the Usage charts use today (`gridLineColor`);
  - `axisLine` in the same grid line color;
  - `axisTick` hidden.
- `legend.textStyle`, plus `pageIconColor`, `pageIconInactiveColor` and `pageTextStyle`, from `text-secondary` and
  `stroke-secondary`.
- `tooltip`: `CHART_TOOLTIP_STYLE`, plus `axisPointer.lineStyle` in `text-secondary`.

### D7. Telemetry moves onto the theme

`Telemetry/Dashboards/LineChart/constants.ts` drops every color. That covers the axis/split-line/label/legend
hexes, `MULTI_SERIES_COLORS`, the `color` keys, and the axis pointer blue. The single-series area fill becomes
`areaStyle: { opacity }`, which inherits the series color. Layout and behavior stay as they are: grid margins,
scroll legend and its icons, label formatters, tooltip formatters, and `smooth`. `LineChart.tsx` renders
`ThemedChart`.

## Risks / Trade-offs

- [The app font is wider or narrower than the old fallback, so axis labels may crowd or clip, especially on
  Telemetry's fixed `grid.left: 30`] → the axes keep `hideOverlap` where they have it. The user checks the
  dashboards visually after implementation, and any margin fix stays inside the affected chart's options.
- [Switching light/dark re-creates every chart, so a zoomed range or toggled legend entry resets] → accepted. A
  theme switch is rare and the data is unchanged.
- [Telemetry series colors change, e.g. `#5C8DEA` → `#7DA4FF`] → intended. The colors now come from the shared
  palette.
- [`ThemedChart` must pass through everything callers use today: `ref`, `onEvents`, `opts` (`renderer: 'svg'`),
  `notMerge`, `style`, `className`] → it forwards all props unchanged except `theme`, and its spec asserts that.
- [Specs that assert Telemetry option colors will fail] → update them in the same change. Theme defaults are not
  part of a chart's option object, so other charts' option specs are unaffected.

## Migration Plan

Frontend-only and no data involved. It ships in one PR. To roll back, revert the PR.
