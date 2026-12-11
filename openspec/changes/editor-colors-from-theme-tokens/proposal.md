## Why

Code editors and charts cannot read CSS variables, so they draw from a hand-copied set of colors for two themes,
`dark` and `light`. The colors the themes service actually serves never reach them: a theme with any other id is
drawn as the built-in light one, and the copy has already drifted from the served `dark` and `light` themes, so an
editor does not match the page around it even on a standard theme.

## What Changes

- The concrete colors that editors and charts read come from the **active theme as served**, using the same
  legacy-token mapping the page uses. A color the theme does not carry falls back to the built-in value for that
  color only. With no usable theme, the built-in light set is used, as the page already does.
- Code editors build their theme from those colors at runtime, for any theme id. The static two-theme editor
  configuration is removed.
- Whether an editor uses the dark or the light editor chrome (context menu, find widget, scrollbars) is decided
  by the brightness of the theme's own surface, not by the theme id.
- Number and keyword colors stop being fixed values: they take the closest existing tokens
  (`text-visual-brown-2`, `text-warning`). Dedicated syntax tokens are requested from the design system and
  replace them in one place when they exist.
- Every code editor — editable, diff, log viewer, read-only schema viewer — sits on one theme surface, the one
  the editable editor has today. The separate diff and read-only surfaces are dropped, so those three views
  change background slightly.
- One place applies the editor theme. The nine call sites stop registering it themselves.
- An open editor follows a theme switch without a reload.
- Charts follow the active theme's served colors through the same source, with no chart-specific change.

## Capabilities

### New Capabilities

- `code-editor-theme`: how code editors take their surface, text and syntax colors from the active theme, how
  they pick dark or light chrome, what they fall back to, and how they react to a theme switch.

### Modified Capabilities

- `chart-theme`: charts take their default look from the active theme's served colors, whatever its id, instead
  of from one of two built-in sets.

## Non-goals

- New tokens in the design system. This change uses existing tokens only; the request for dedicated syntax
  tokens is tracked outside it.
- A minimum-contrast guard for syntax colors of a custom theme.
- Moving the editable editor to another surface. It keeps the surface it has today in a dark and in a light
  theme.
- Changing how the page itself applies theme colors, or what the themes service serves.
- Series-type chart defaults and the shared series palette.

## Impact

- `src/utils/themes/get-theme-palette.ts`, `src/hooks/use-theme-palette.ts`, `src/models/theme.ts`,
  `src/utils/themes/constant.ts` — the palette becomes a function of the active theme object.
- `src/constants/editor.ts`, `src/types/editor.ts` — static editor themes go away.
- `src/components/Common/MonacoEditor/Editor.tsx`, `DiffEditor.tsx` — become the place that applies the theme.
- Nine editor call sites: `Common/JsonEditorBase`, `Common/CodeViewer`, `Common/DiffField`,
  `Common/FullscreenViewer`, `Common/LogViewer`, `Runs/Details/ValuePopups/HighlightedEditor`,
  `Runs/Details/BottomDrawer/FullscreenDiffViewer`, `TestSuites/Metrics/AddMetric/Values/SchemaViewer`,
  `Analytics/QueryBuilder/Result/ResultValueDialog`.
- Every chart, through `useThemePalette`: `useChartTheme`, `useChartColors`, and the two Test Suite trend charts
  that read the palette directly. Their colors shift to the served values on stands where the copy had drifted.
- `docs/THEME-CUSTOMIZATION.md` — lists the tokens editors and charts read.
- No API, dependency or environment variable changes.
