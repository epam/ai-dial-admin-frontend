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
- Giving two editors on one page different Monaco themes at the same time. Monaco keeps one active theme per
  page; that limit exists today and stays.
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

### D4. `buildEditorTheme(palette, variant)` replaces the static themes

A pure function in `src/utils/themes/build-editor-theme.ts` returns the Monaco theme data. `variant` is an
`EditorThemeVariant` enum (`Editor`, `Diff`, `ReadOnly`) in `src/types/editor.ts`. `base` is `vs-dark` for a dark
palette and `vs` otherwise. `EDITOR_THEMES_CONFIG`, `EDITOR_THEME_SPECS`, `getDiffEditorTheme`,
`getReadOnlyEditorTheme`, `readOnlySchemaThemeId` and the `EDITOR_THEMES` enum are removed, along with any
fallback helper that selects one of two static themes by id.

### D5. Surfaces are chosen by brightness

| Variant    | Dark palette | Light palette |
| ---------- | ------------ | ------------- |
| `Editor`   | `bg-layer-2` | `bg-layer-3`  |
| `Diff`     | `bg-layer-3` | `bg-layer-2`  |
| `ReadOnly` | `bg-layer-4` | `bg-layer-4`  |

This is today's mapping with the theme id replaced by brightness, so the served `dark` and `light` themes look
the same.

- Alternative: one mapping for every theme. Rejected here: it would swap the editor and diff surfaces in the
  light theme, which is a visual decision of its own.

### D6. Syntax roles map to tokens in one place

| Role                  | Token                           |
| --------------------- | ------------------------------- |
| Key, variable         | `text-accent-secondary`         |
| String                | `text-accent-primary`           |
| Bracket               | `text-accent-tertiary`          |
| Number                | `text-visual-brown-2`           |
| Keyword               | `text-warning`                  |
| Comment, line number  | `controls-text-primary-disable` |
| Text, delimiter       | `text-primary`                  |

`text-visual-brown-2` joins `ThemePaletteKey` and both built-in sets. Numbers keep their look in both themes.
Keywords keep it in the dark theme and move from dark olive to the warning mustard in the light one, which the
user accepted as the closest existing token.

Number and keyword are borrowed from tokens with another meaning. Dedicated syntax tokens are requested from the
design system for these roles: number and keyword first, then key, string, bracket, comment and the selection
background. When they are served, only this map changes.

- Alternative: keep two hex pairs and pick one by brightness. Rejected: a fixed value ignores the theme, which
  is what this change removes.

### D7. The shared Monaco wrappers apply the theme

`useEditorTheme(variant)` in `src/hooks/use-editor-theme.ts` builds the theme from `useThemePalette()` and
returns it with its Monaco name. `Common/MonacoEditor/Editor.tsx` and `DiffEditor.tsx` call it, register the
theme, and set `theme` after the props spread, because the wrapper controls the theme and a caller must not
override it (components.md §3). `Editor` gets one optional prop, `themeVariant`, defaulting to `Editor`;
`SchemaViewer` passes `ReadOnly` and `LogViewer` passes `Diff`, which keeps the surface it has today.
`DiffEditor` always uses `Diff`. The nine call sites drop their `beforeMount` registration, their `theme` prop
and the `useTheme` call that only served them.

- Alternative: each call site calls the hook and passes the name. Rejected for the reason `ThemedChart` exists:
  nine sites, and every future editor, would each have to remember it.
- The new prop sits on a wrapper every editor uses and selects among looks that already exist, so it is not a
  prop added to fit one caller.

### D8. Theme name and switching

The Monaco name is derived from the theme id and the variant, with a fixed name when no theme resolves. A theme
must be defined before it is activated, and `@monaco-editor/react` activates the `theme` prop in its own effect,
which runs before the wrapper's. So the wrapper defines the theme in `beforeMount` for the first mount and, when
the built theme changes, defines it again and activates it itself. Redefining under the same name covers a theme
whose served colors changed while its id did not. The model, cursor and scroll position belong to the editor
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
- [Two editor variants on one page share the last activated Monaco theme] → unchanged from today; distinct names
  per variant keep one from overwriting the other's definition.
- [A served color in a non-hex format] → treated as missing (D1), so the builder never emits an invalid color.

## Migration Plan

Frontend-only, no data involved. It ships as two PRs in order: the palette source (D1–D3, D9), then the editor
theme (D4–D8). To roll back, revert the PRs in reverse order.

## Open Questions

- Names of the dedicated syntax tokens. They come from the design system and change only the map in D6.
