## Context

See proposal.md (Why) for the problem. Current state that shapes the approach:

- Monaco takes a theme as literal colors and ECharts draws on canvas, so neither can resolve a CSS variable.
  `getThemePalette(themeId)` (`src/utils/themes/get-theme-palette.ts`) is the one source of concrete colors: it
  returns `fallbackDarkTheme` for the id `dark` and `fallbackLightTheme` for anything else. `useThemePalette()`
  wraps it. Its consumers are `src/constants/editor.ts` (at module scope), `useChartTheme`, `useChartColors` and
  the two Test Suite trend charts.
- `ThemeProvider` already holds the served themes (`themes`) and the active id (`currentTheme`).
  `applyThemeColors` writes every served color to a CSS variable, and `newTokensMap` makes a legacy key carry
  the value of the token it points at. The built-in sets are a hand copy of the served `dark` and `light`
  themes with that mapping applied, and nothing keeps the copy in step.
- When the stored theme id is not served, the page applies `fallbackLightTheme` while `currentTheme` keeps the
  stored id (`initial-theme-rendering`).
- Nine call sites call `monaco.editor.defineTheme` in `beforeMount` and pass `theme={currentTheme}`. The theme is
  defined only when an editor mounts. `DiffField`, `LogViewer` and `FullscreenDiffViewer` register the diff
  surface under the same name the plain editors use; `SchemaViewer` registers the read-only surface under its
  own name.
- A Monaco theme has a `base` (`vs` or `vs-dark`) that supplies every color the theme does not set, which is
  what the context menu, find widget and scrollbars use. Today `base`, the editor and diff surfaces, and the
  number and keyword colors are picked per theme id in `EDITOR_THEME_SPECS`.
- `JsonataEditor` and `SqlCodeEditor` render through `JsonEditorBase`, so they have no theme code of their own.
- The archived `2026-12-07-echarts-shared-theme` change solved the same problem for charts with a pure builder
  (`buildChartTheme`), a hook (`useChartTheme`) and one wrapper (`ThemedChart`). This design follows that shape.

## Goals / Non-Goals

**Goals:**

- One source of concrete colors, and it is the active theme as served.
- The editor theme is a pure function of that palette and the kind of editor.
- One place applies the editor theme, so a new editor gets it by rendering the shared wrapper.

**Non-Goals:**

- Reading colors back from the rendered page.
- A separate look per kind of editor. Monaco keeps one active theme per page, so every editor shares one theme.
- Guarding a custom theme against low-contrast syntax colors.

## Decisions

### D1. The palette is built from the active theme object

`getThemePalette` takes the active `Theme` (or nothing) instead of an id and returns, for every
`ThemePaletteKey`, the served value: the value of the token `newTokensMap` points the key at, else the value
under the key itself, else the built-in value (D2). The lookup that `applyThemeColors` does today moves into one
helper both use, so the page and the palette cannot resolve a key differently. `useThemePalette()` finds the
active theme in `ThemeContext` by `currentTheme` and memoizes the palette on that theme object.

A served value that is not a hex color is treated as missing: Monaco rules accept only hex, and the builders
append an alpha suffix to some colors.

- Alternative: read each value with `getComputedStyle` from the document root. Rejected: it depends on when the
  variables were applied, it cannot be a pure function, and it has no server value. The font is read that way in
  `useChartTheme` only because no served field carries it.
- Alternative: add a built-in copy for each new theme. Rejected: the two existing copies already drifted, and a
  theme added on a stand would need a release.

### D2. Missing colors and a missing theme

With no resolvable theme the palette is `fallbackLightTheme`, the same set the page applies in that case. For a
theme that lacks a key, the value comes from the built-in set that matches the theme's brightness (D3), so a
dark custom theme never gets a light value for a single missing color.

### D3. Brightness comes from the theme's surface

`isDarkColor(hex)` is a pure util in `src/utils/themes/`: a color is dark when white has a higher contrast ratio
against it than black (WCAG relative luminance). The theme is dark when its base surface (`bg-layer-1` after the
legacy mapping) is. A theme whose base surface is missing counts as light.

- Alternative: a `dark` flag in the served theme. Rejected for now: it needs a themes service change, and the
  surface color already answers the question. It can replace the computation later without touching callers.
- Alternative: keep deciding by id. Rejected: it is the cause of the current behavior.

### D4. `buildEditorTheme(palette)` replaces the static themes

A pure function in `src/utils/themes/build-editor-theme.ts` returns the Monaco theme data. `base` is `vs-dark`
for a dark palette and `vs` otherwise. `EDITOR_THEMES_CONFIG`, `EDITOR_THEME_SPECS`, `getDiffEditorTheme`,
`getReadOnlyEditorTheme` and `readOnlySchemaThemeId` are removed, along with any fallback helper that selects
one of two static themes by id. The `EDITOR_THEMES` enum stays: the logo path, the grid, the color scale and the
trend tags name the two built-in themes through it, and none of them is an editor.

### D5. One surface for every editor

Every editor sits on the surface the editable editor has today: `bg-layer-2` (`bg-layer-raised`) on a dark
palette and `bg-layer-3` (`bg-layer-sunken`) on a light one. The diff surface and the read-only layer-4 surface
are dropped, so the diff views, the log viewer and the schema viewer take the editable editor's background.
`SchemaViewer`'s wrapper drops its own layer-4 background so the padding around the editor matches it.

The three surfaces were neighbouring layers that differ by a contrast ratio of about 1.1 to 1.3. The diff
surface was a hand-picked value from the first diff view and the log viewer copied it; only the read-only
surface came from a mockup. The user chose one surface, and the schema viewer's departure from its mockup goes
to the designers.

- Alternative: keep three surfaces behind a variant on the shared wrapper. Rejected: Monaco applies one theme to
  the whole page, so two variants on one page already show whichever was activated last, and the variant would
  be a new prop on a wrapper every editor uses.
- Alternative: one surface token for dark and light alike. Rejected here: it would move the editable editor
  itself in one of the two themes.

### D6. Syntax roles map to tokens in one place

| Role                 | Palette key                     | Design-system token it resolves to |
| -------------------- | ------------------------------- | ---------------------------------- |
| Key, variable        | `text-accent-secondary`         | `text-accent-secondary`            |
| String               | `text-accent-primary`           | `text-accent`                      |
| Bracket              | `text-accent-tertiary`          | `text-visual-violet-1`             |
| Number               | `text-visual-brown-2`           | `text-visual-brown-2`              |
| Keyword              | `text-warning`                  | `text-warning`                     |
| Comment, line number | `controls-text-primary-disable` | `text-control-disable-primary`     |
| Text, delimiter      | `text-primary`                  | `text-primary`                     |

`text-visual-brown-2` joins `ThemePaletteKey` and both built-in sets. Numbers keep their look in both themes.
Keywords keep it in the dark theme and move from dark olive to the warning mustard in the light one. The user
reviewed the current and the token values side by side and accepted the differences as minimal.

Number and keyword are borrowed from tokens with another meaning. Dedicated syntax tokens are requested from the
design system for these roles: number and keyword first, then key, string, bracket, comment and the selection
background. When they are served, only this map changes.

Monaco colors bracket pairs by nesting depth with its own six colors, and that layer paints over the bracket
token rule. All six depths are set to the bracket color, and an unmatched bracket to `text-error`, so brackets
follow the theme at any depth.

- Alternative: switch bracket-pair coloring off in the editor options. Rejected: options are set per call site,
  the theme is the one place every editor reads.

- Alternative: keep two hex pairs and pick one by brightness. Rejected: a fixed value ignores the theme, which
  is what this change removes.

### D7. The shared Monaco wrappers apply the theme

`useEditorTheme()` in `src/hooks/use-editor-theme.ts` builds the theme from `useThemePalette()` and returns it
with its Monaco name. `Common/MonacoEditor/Editor.tsx` and `DiffEditor.tsx` share one hook next to them,
`use-monaco-theme.ts`, that registers the theme, and they set `theme` after the props spread, because the
wrapper controls the theme and a caller must not override it (components.md §3). Neither wrapper gets a new prop. The nine call sites drop their `beforeMount` registration,
their `theme` prop and the `useTheme` call that only served them.

- Alternative: each call site calls the hook and passes the name. Rejected for the reason `ThemedChart` exists:
  nine sites, and every future editor, would each have to remember it.

### D8. Theme name and switching

The Monaco name is one fixed name for every theme. Monaco accepts only letters, digits and hyphens in a name,
and a theme id is free text set by whoever configures the themes service, so a name derived from the id could be
rejected. Monaco also holds one active theme per page, so a name per theme buys nothing. A theme
must be defined before it is activated, and `@monaco-editor/react` activates the `theme` prop in its own effect,
which runs before the wrapper's. So the wrapper defines the theme in `beforeMount` for the first mount and, when
the built theme changes, defines it again under the same name and activates it itself. The model, cursor and scroll position belong to the editor
instance, which is not remounted.

### D9. Charts need no code of their own

`useChartTheme`, `useChartColors` and the two trend charts read `useThemePalette()` and follow the new source.
Both chart hooks memoize on the palette's identity, so D1's memoization is what keeps a chart from
re-initializing on every render.

## Risks / Trade-offs

- [Colors shift on a stand where the built-in copy had drifted from the served theme] → intended; the editor and
  charts move to what the page already shows.
- [Light-theme keywords change color] → accepted (D6); they return to a dedicated color when the design system
  serves one.
- [`text-visual-brown-2` sits just under 4.5:1 on the editor surfaces of the served themes] → the current
  light-theme number color has the same ratio; a dedicated number token is the fix, not a local override.
- [A custom theme can produce low-contrast syntax] → out of scope; the theme author owns the token values.
- [An unstable palette object would re-create every chart on each render] → the palette is memoized on the theme
  object, and `use-chart-theme.spec.ts` asserts the theme object is stable across re-renders.
- [Diff views, the log viewer and the schema viewer change background, and the schema viewer no longer matches
  its mockup] → accepted (D5); the difference is one neighbouring layer, and the schema viewer is shown to the
  designers.
- [A served color in a non-hex format] → treated as missing (D1), so the builder never emits an invalid color.

## Migration Plan

Frontend-only, no data involved. It ships as one PR: the editor's static themes are the only callers of the old
id-based palette, so the palette source cannot change without them. To roll back, revert the PR.

## Open Questions

- Names of the dedicated syntax tokens. They come from the design system and change only the map in D6.
