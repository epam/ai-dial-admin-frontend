## MODIFIED Requirements

### Requirement: Charts take their default look from the active theme

Every chart SHALL take its default text color, axis label color, grid line color, legend text color and tooltip
style from the colors of the active theme as the themes service serves them, whatever the theme's id. A color the
active theme does not carry SHALL fall back to the built-in value for that color only, and with no usable theme
charts SHALL use the built-in light colors. When the user switches the theme, every chart on the page SHALL switch
to the new look without a page reload.

#### Scenario: Light theme

- **WHEN** the light theme is active and a chart is shown
- **THEN** its axis labels, grid lines and legend text use the light theme's colors, and none of them use a
  dark-theme color

#### Scenario: Theme with another id

- **WHEN** the themes service serves a theme under an id other than `dark` or `light`, that theme is active, and
  a chart is shown
- **THEN** its axis labels, grid lines and legend text use that theme's own colors
- **AND** none of them use a color of the built-in light or dark set that the theme itself defines differently

#### Scenario: Switching theme

- **WHEN** a page with charts is open and the user switches from dark to light (or back)
- **THEN** every chart on the page redraws in the new theme's colors and keeps showing the same data

#### Scenario: Tooltip matches the app's tooltips

- **WHEN** the user hovers a data point on any chart that shows a tooltip
- **THEN** the tooltip has the same background, text color and rounded corners as the app's other tooltips
