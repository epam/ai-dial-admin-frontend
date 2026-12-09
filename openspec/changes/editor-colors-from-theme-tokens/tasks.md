## 1. Palette from the active theme (PR 1)

- [ ] 1.1 Add `isDarkColor(hex)` and a hex-color check as pure utils under
      `apps/ai-dial-admin/src/utils/themes/` (design D3, D1)
- [ ] 1.2 Extract the served-color lookup (`newTokensMap` target, then the key itself) from
      `src/utils/themes/apply-theme-colors.ts` into one helper and use it in `applyThemeColors`
- [ ] 1.3 Add `text-visual-brown-2` to `fallbackDarkTheme` and `fallbackLightTheme` in
      `src/utils/themes/constant.ts`
- [ ] 1.4 Change `getThemePalette` in `src/utils/themes/get-theme-palette.ts` to take the active `Theme` and
      build the palette per design D1–D2: served value, else the built-in value of the set that matches the
      theme's brightness, else `fallbackLightTheme` when no theme resolves
- [ ] 1.5 Make `useThemePalette` in `src/hooks/use-theme-palette.ts` resolve the active theme from
      `ThemeContext` (`themes` + `currentTheme`) and memoize the palette on that theme object
- [ ] 1.6 Keep `src/constants/editor.ts` compiling on the new signature without changing editor behavior yet
      (it still builds its two static themes from the built-in sets)

## 2. Tests for the palette (PR 1)

- [ ] 2.1 Unit-test `isDarkColor`, the hex check and the lookup helper in `src/utils/themes/tests/`
- [ ] 2.2 Extend `src/utils/themes/tests/` for `getThemePalette`: a theme with another id, a legacy key resolved
      through `newTokensMap`, a missing key on a dark and on a light theme, a non-hex value, and no theme
- [ ] 2.3 Add a spec for `useThemePalette` in `src/hooks/tests/`: active theme resolved by id, stored id that is
      not served, stable palette object across re-renders
- [ ] 2.4 Extend `src/hooks/tests/use-chart-theme.spec.ts` with a custom-id theme and a stable theme object
      across re-renders

## 3. Editor theme from the palette (PR 2)

- [ ] 3.1 Add the `EditorThemeVariant` enum to `src/types/editor.ts` and remove `EDITOR_THEMES` and
      `EditorThemeSpec`
- [ ] 3.2 Add `buildEditorTheme(palette, variant)` in `src/utils/themes/build-editor-theme.ts` per design D4–D6:
      `base` from brightness, surfaces from the D5 table, syntax roles from the D6 map
- [ ] 3.3 Remove `EDITOR_THEMES_CONFIG`, `EDITOR_THEME_SPECS`, `getDiffEditorTheme`, `getReadOnlyEditorTheme`,
      `readOnlySchemaThemeId` and any two-theme fallback helper from `src/constants/editor.ts`
- [ ] 3.4 Add `useEditorTheme(variant)` in `src/hooks/use-editor-theme.ts` returning the built theme and its
      Monaco name (design D7–D8)
- [ ] 3.5 Make `src/components/Common/MonacoEditor/Editor.tsx` and `DiffEditor.tsx` register and activate the
      theme per design D8, with the optional `themeVariant` prop on `Editor`
- [ ] 3.6 Remove the `beforeMount` theme registration, the `theme` prop and the now-unused `useTheme` call from
      `Common/JsonEditorBase/JsonEditorBase.tsx`, `Common/CodeViewer/CodeViewer.tsx`,
      `Common/DiffField/DiffField.tsx`, `Common/FullscreenViewer/FullscreenViewer.tsx`,
      `Runs/Details/ValuePopups/HighlightedEditor.tsx`, `Runs/Details/BottomDrawer/FullscreenDiffViewer.tsx` and
      `Analytics/QueryBuilder/Result/ResultValueDialog.tsx`
- [ ] 3.7 Pass `themeVariant` from `Common/LogViewer/LogViewer.tsx` (`Diff`) and
      `TestSuites/Metrics/AddMetric/Values/SchemaViewer.tsx` (`ReadOnly`) and remove their own registration

## 4. Tests for the editor theme (PR 2)

- [ ] 4.1 Add `src/utils/themes/tests/build-editor-theme.spec.ts`: `base` for a dark and a light palette under a
      custom id, the three surfaces per brightness, every syntax role reading its token, and every JSONata token
      the tokenizer emits having a rule (moved from `src/constants/tests/editor.spec.ts`)
- [ ] 4.2 Add a spec for `useEditorTheme` in `src/hooks/tests/`: name per theme id and variant, the fixed name
      with no theme, a new theme object only when the palette changes
- [ ] 4.3 Extend `src/components/Common/MonacoEditor/tests/` for `Editor` and `DiffEditor`: theme defined before
      mount, redefined and activated on a theme switch, a caller's `theme` prop not overriding the wrapper's
- [ ] 4.4 Update the specs of the nine call sites that assert `defineTheme` or the `theme` prop, and trim
      `src/constants/tests/editor.spec.ts` to what remains in `src/constants/editor.ts`

## 5. Documentation

- [ ] 5.1 Add a section to `docs/THEME-CUSTOMIZATION.md` listing the tokens code editors and charts read, the
      brightness rule, and what a missing token falls back to

## 6. Quality checks

- [ ] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`,
      `npm run lint:specs` and `npm run test`, and fix what they report
