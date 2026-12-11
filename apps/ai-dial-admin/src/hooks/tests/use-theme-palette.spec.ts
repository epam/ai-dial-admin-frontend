import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { useTheme } from '@/src/context/ThemeContext';
import { useThemePalette } from '@/src/hooks/use-theme-palette';
import { Theme } from '@/src/models/theme';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { buildTheme, FALLBACK_THEMES } from '@/test-mocks/themes';

const setTheme = (currentTheme: string, themes?: Theme[]) =>
  vi.mocked(useTheme).mockReturnValue({ currentTheme, themes, setTheme: vi.fn(), images: null });

describe('useThemePalette', () => {
  test('returns the colors of the served theme the active id names', () => {
    setTheme('dark', FALLBACK_THEMES);

    const { result } = renderHook(() => useThemePalette());

    expect(result.current).toEqual(fallbackDarkTheme);
  });

  test('returns the colors of an active theme with a custom id', () => {
    setTheme('ocean', [...FALLBACK_THEMES, buildTheme('ocean', { 'text-primary': '#A1B2C3' })]);

    const { result } = renderHook(() => useThemePalette());

    expect(result.current['text-primary']).toBe('#A1B2C3');
  });

  test('returns the built-in light palette when the active id is not served', () => {
    setTheme('removed-theme', FALLBACK_THEMES);

    const { result } = renderHook(() => useThemePalette());

    expect(result.current).toBe(fallbackLightTheme);
  });

  test('returns the built-in light palette when no themes are served', () => {
    setTheme('dark');

    const { result } = renderHook(() => useThemePalette());

    expect(result.current).toBe(fallbackLightTheme);
  });

  test('keeps the same palette object across re-renders while the theme stays the same', () => {
    setTheme('dark', FALLBACK_THEMES);
    const { result, rerender } = renderHook(() => useThemePalette());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
