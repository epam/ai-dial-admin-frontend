import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getLoadedMonaco } from '@/src/components/Common/MonacoEditor/load-monaco';
import type { BundledMonaco } from '@/src/components/Common/MonacoEditor/models';
import { useMonacoTheme } from '@/src/components/Common/MonacoEditor/use-monaco-theme';
import { useTheme } from '@/src/context/ThemeContext';
import { buildEditorTheme } from '@/src/utils/themes/build-editor-theme';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { FALLBACK_THEMES } from '@/test-mocks/themes';

vi.mock('@/src/components/Common/MonacoEditor/load-monaco', () => ({
  getLoadedMonaco: vi.fn(),
  loadMonaco: vi.fn(),
  setMonacoTranslate: vi.fn(),
}));

const setTheme = (currentTheme: string) =>
  vi.mocked(useTheme).mockReturnValue({ currentTheme, themes: FALLBACK_THEMES, setTheme: vi.fn(), images: null });

describe('useMonacoTheme', () => {
  const defineTheme = vi.fn();
  const activateTheme = vi.fn();
  const monaco = { editor: { defineTheme, setTheme: activateTheme } } as unknown as BundledMonaco;

  beforeEach(() => {
    setTheme('dark');
    vi.mocked(getLoadedMonaco).mockReturnValue(monaco);
  });

  test('defines and activates the editor theme once Monaco is ready', () => {
    const { result } = renderHook(() => useMonacoTheme(true));

    expect(defineTheme).toHaveBeenCalledWith(result.current.theme, buildEditorTheme(fallbackDarkTheme));
    expect(activateTheme).toHaveBeenCalledWith(result.current.theme);
  });

  test('leaves Monaco alone until it is ready', () => {
    renderHook(() => useMonacoTheme(false));

    expect(defineTheme).not.toHaveBeenCalled();
    expect(activateTheme).not.toHaveBeenCalled();
  });

  test('redefines and activates the theme when the active theme changes', () => {
    const { result, rerender } = renderHook(() => useMonacoTheme(true));
    defineTheme.mockClear();
    activateTheme.mockClear();

    setTheme('light');
    rerender();

    expect(defineTheme).toHaveBeenCalledWith(result.current.theme, buildEditorTheme(fallbackLightTheme));
    expect(activateTheme).toHaveBeenCalledWith(result.current.theme);
  });

  test('does not touch Monaco again on a re-render with the same theme', () => {
    const { rerender } = renderHook(() => useMonacoTheme(true));
    defineTheme.mockClear();

    rerender();

    expect(defineTheme).not.toHaveBeenCalled();
  });

  test('defines the theme before mount and then runs the caller’s beforeMount', () => {
    const beforeMount = vi.fn();
    const { result } = renderHook(() => useMonacoTheme(false, beforeMount));

    result.current.onBeforeMount(monaco);

    expect(defineTheme).toHaveBeenCalledWith(result.current.theme, buildEditorTheme(fallbackDarkTheme));
    expect(beforeMount).toHaveBeenCalledWith(monaco);
  });
});
