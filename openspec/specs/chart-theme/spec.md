# chart-theme Specification

## Purpose

Gives every chart in the admin console one shared default look, taken from the active light or dark theme, so
charts match the rest of the app and stay consistent as new charts are added.

## Requirements

### Requirement: Charts use the app font

Every chart SHALL draw its text (axis labels, axis names, legend, titles and labels inside the plot) in the font
the rest of the app uses: the font served by the active theme when it sets one, and Inter otherwise. No chart text
SHALL fall back to the browser's generic sans-serif font while the app font is available.

#### Scenario: Default app font

- **WHEN** any chart is shown and the active theme sets no font of its own
- **THEN** its axis labels and legend text are drawn in Inter, the same font as the page text around the chart

#### Scenario: Theme sets its own font

- **WHEN** the active theme sets a font and a chart is shown
- **THEN** the chart's text is drawn in that font

### Requirement: Charts take their default look from the active theme

Every chart SHALL take its default text color, axis label color, grid line color, legend text color and tooltip
style from the active light or dark theme. When the user switches between light and dark, every chart on the page
SHALL switch to the new look without a page reload.

#### Scenario: Light theme

- **WHEN** the light theme is active and a chart is shown
- **THEN** its axis labels, grid lines and legend text use the light theme's colors, and none of them use a
  dark-theme color

#### Scenario: Switching theme

- **WHEN** a page with charts is open and the user switches from dark to light (or back)
- **THEN** every chart on the page redraws in the new theme's colors and keeps showing the same data

#### Scenario: Tooltip matches the app's tooltips

- **WHEN** the user hovers a data point on any chart that shows a tooltip
- **THEN** the tooltip has the same background, text color and rounded corners as the app's other tooltips

### Requirement: Charts share one default series palette

A chart that does not assign its own colors to its series SHALL color them from one shared palette of six colors,
in a fixed order, and SHALL start again from the first color after the sixth series.

#### Scenario: Several series without own colors

- **WHEN** a chart shows three series and does not assign them colors
- **THEN** they get the first, second and third colors of the shared palette, in that order

#### Scenario: More series than palette colors

- **WHEN** a chart shows seven series and does not assign them colors
- **THEN** the seventh series gets the same color as the first

### Requirement: A chart's own styling overrides the shared look

When a chart sets a color, font size or other style of its own, that setting SHALL win over the shared default for
that chart only. Other charts SHALL keep the shared default.

#### Scenario: Chart with its own series colors

- **WHEN** a chart assigns its own colors to its series (for example, a donut with its own slice colors)
- **THEN** it shows its own colors, while the rest of its text still uses the app font

### Requirement: Telemetry charts follow the active theme

The line charts on the Telemetry dashboards SHALL take all their colors (series, grid lines, axis labels, axis
names, legend and its page controls, hover line) from the active theme and the shared palette. They SHALL render
correctly in both light and dark themes.

#### Scenario: Telemetry dashboard in the light theme

- **WHEN** the light theme is active and a Telemetry dashboard with request charts is opened
- **THEN** the charts' grid lines, axis labels and legend use the light theme's colors, and no dark-theme grid
  lines or labels appear

#### Scenario: Telemetry multi-series chart colors

- **WHEN** a Telemetry chart shows several series
- **THEN** the series are colored from the shared palette in its fixed order
