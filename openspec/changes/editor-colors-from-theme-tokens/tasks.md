## 1. Palette from the active theme

- [x] 1.1 Add `isDarkColor(hex)` and a hex-color check as pure utils under
      `apps/ai-dial-admin/src/utils/themes/` (design D3, D1)
- [x] 1.2 Extract the served-color lookup (`newTokensMap` target, then the key itself) from
      `src/utils/themes/apply-theme-colors.ts` into one helper and use it in `applyThemeColors`
- [x] 1.3 Add `text-visual-brown-2` to `fallbackDarkTheme` and `fallbackLightTheme` in
      `src/utils/themes/constant.ts`
- [x] 1.4 Change `getThemePalette` in `src/utils/themes/get-theme-palette.ts` to take the active `Theme` and
      build the palette per design D1–D2: served value, else the built-in value of the set that matches the
      theme's brightness, else `fallbackLightTheme` when no theme resolves
- [x] 1.5 Make `useThemePalette` in `src/hooks/use-theme-palette.ts` resolve the active theme from
      `ThemeContext` (`themes` + `currentTheme`) and memoize the palette on that theme object

## 2. Tests for the palette

- [x] 2.1 Unit-test `isDarkColor`, the hex check and the lookup helper in `src/utils/themes/tests/`
- [x] 2.2 Extend `src/utils/themes/tests/` for `getThemePalette`: a theme with another id, a legacy key resolved
      through `newTokensMap`, a missing key on a dark and on a light theme, a non-hex value, and no theme
- [x] 2.3 Add a spec for `useThemePalette` in `src/hooks/tests/`: active theme resolved by id, stored id that is
      not served, stable palette object across re-renders
- [x] 2.4 Extend `src/hooks/tests/use-chart-theme.spec.ts` with a custom-id theme and a stable theme object
      across re-renders
- [x] 2.5 Make the shared `ThemeContext` mock in `test-setup.tsx` serve the two built-in themes from
      `test-mocks/themes.ts`, so a spec that does not set a theme still gets the dark palette

## 3. Editor theme from the palette

- [x] 3.1 Remove `EditorThemeSpec` from `src/types/editor.ts`; `EDITOR_THEMES` stays (design D4)
- [x] 3.2 Add `buildEditorTheme(palette)` in `src/utils/themes/build-editor-theme.ts` per design D4–D6: `base`
      from brightness, the one surface from D5, syntax roles from the D6 map
- [x] 3.3 Remove `EDITOR_THEMES_CONFIG`, `EDITOR_THEME_SPECS`, `getDiffEditorTheme`, `getReadOnlyEditorTheme`,
      `readOnlySchemaThemeId` and any two-theme fallback helper from `src/constants/editor.ts`
- [x] 3.4 Add `useEditorTheme()` in `src/hooks/use-editor-theme.ts` returning the built theme and its Monaco
      name (design D7–D8)
- [x] 3.5 Make `src/components/Common/MonacoEditor/Editor.tsx` and `DiffEditor.tsx` register and activate the
      theme per design D8 through a shared `use-monaco-theme.ts`, without a new prop
- [x] 3.6 Remove the `beforeMount` theme registration, the `theme` prop and the now-unused `useTheme` call from
      `Common/JsonEditorBase/JsonEditorBase.tsx`, `Common/CodeViewer/CodeViewer.tsx`,
      `Common/DiffField/DiffField.tsx`, `Common/FullscreenViewer/FullscreenViewer.tsx`,
      `Common/LogViewer/LogViewer.tsx`, `Runs/Details/ValuePopups/HighlightedEditor.tsx`,
      `Runs/Details/BottomDrawer/FullscreenDiffViewer.tsx`,
      `TestSuites/Metrics/AddMetric/Values/SchemaViewer.tsx` and
      `Analytics/QueryBuilder/Result/ResultValueDialog.tsx`
- [x] 3.7 Remove the layer-4 background from the wrapper in
      `TestSuites/Metrics/AddMetric/Values/SchemaViewer.tsx` so it matches the editor surface (design D5)
- [x] 3.8 Set Monaco's six bracket-pair colors to the bracket color and the unmatched-bracket color to
      `text-error` in `buildEditorTheme` (design D6)

## 4. Tests for the editor theme

- [x] 4.1 Add `src/utils/themes/tests/build-editor-theme.spec.ts`: `base` and the surface for a dark and a light
      palette under a custom id, every syntax role reading its token, and every JSONata token the tokenizer
      emits having a rule (moved from `src/constants/tests/editor.spec.ts`)
- [x] 4.2 Add a spec for `useEditorTheme` in `src/hooks/tests/`: one Monaco-safe name across themes, the
      built-in light colors for an id that is not served, a new theme object only when the palette changes
- [x] 4.3 Extend `src/components/Common/MonacoEditor/tests/` for `Editor` and `DiffEditor`: theme defined before
      mount, redefined and activated on a theme switch, a caller's `theme` prop not overriding the wrapper's
- [x] 4.4 Update the specs of the nine call sites that assert `defineTheme` or the `theme` prop, and trim
      `src/constants/tests/editor.spec.ts` to what remains in `src/constants/editor.ts`
- [x] 4.5 Extend `src/utils/themes/tests/build-editor-theme.spec.ts`: bracket pairs of every depth and the
      unmatched bracket read their tokens in a dark and a light palette

## 5. Documentation

- [x] 5.1 Add a section to `docs/THEME-CUSTOMIZATION.md` listing the tokens code editors and charts read, the
      brightness rule, and what a missing token falls back to

## 6. Quality checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`,
      `npm run lint:specs` and `npm run test`, and fix what they report
