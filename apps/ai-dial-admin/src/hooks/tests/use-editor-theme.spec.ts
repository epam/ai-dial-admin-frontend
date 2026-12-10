import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { useTheme } from '@/src/context/ThemeContext';
import { useEditorTheme } from '@/src/hooks/use-editor-theme';
import { buildEditorTheme } from '@/src/utils/themes/build-editor-theme';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { buildTheme, FALLBACK_THEMES } from '@/test-mocks/themes';

const THEMES = [...FALLBACK_THEMES, buildTheme('ocean', { 'bg-layer-base': '#0A0A0A', 'text-primary': '#A1B2C3' })];

const setTheme = (currentTheme: string) =>
  vi.mocked(useTheme).mockReturnValue({ currentTheme, themes: THEMES, setTheme: vi.fn(), images: null });

describe('useEditorTheme', () => {
  test('builds the editor theme from the active theme’s colors', () => {
    setTheme('dark');

    const { result } = renderHook(() => useEditorTheme());

    expect(result.current.data).toEqual(buildEditorTheme(fallbackDarkTheme));
  });

  test('builds the editor theme of an active theme with a custom id', () => {
    setTheme('ocean');

    const { result } = renderHook(() => useEditorTheme());

    expect(result.current.data.base).toBe('vs-dark');
    expect(result.current.data.colors['editor.foreground']).toBe('#A1B2C3');
  });

  test('falls back to the built-in light colors when the active id is not served', () => {
    setTheme('removed-theme');

    const { result } = renderHook(() => useEditorTheme());

    expect(result.current.data).toEqual(buildEditorTheme(fallbackLightTheme));
  });

  test('keeps one Monaco theme name across themes', () => {
    setTheme('dark');
    const { result, rerender } = renderHook(() => useEditorTheme());
    const { name } = result.current;

    setTheme('light');
    rerender();

    expect(result.current.name).toBe(name);
    expect(name).toMatch(/^[a-z0-9-]+$/i);
  });

  test('returns a new theme only when the active theme changes', () => {
    setTheme('dark');
    const { result, rerender } = renderHook(() => useEditorTheme());
    const first = result.current;

    rerender();
    expect(result.current).toBe(first);

    setTheme('light');
    rerender();
    expect(result.current).not.toBe(first);
  });
});
