import { afterEach, beforeEach, describe, expect, MockInstance, test, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useTheme } from '@/src/context/ThemeContext';
import { useChartTheme } from '@/src/hooks/use-chart-theme';
import { EDITOR_THEMES } from '@/src/types/editor';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { buildTheme, FALLBACK_THEMES } from '@/test-mocks/themes';

const APP_FONT = '__Inter_abc, __Inter_Fallback_abc';

const CUSTOM_THEME = buildTheme('ocean', { 'text-secondary': '#A1B2C3' });
const THEMES = [...FALLBACK_THEMES, CUSTOM_THEME];

const setTheme = (currentTheme: string) =>
  vi.mocked(useTheme).mockReturnValue({ currentTheme, themes: THEMES, setTheme: vi.fn(), images: null });

describe('useChartTheme', () => {
  let computedStyleSpy: MockInstance<typeof window.getComputedStyle>;

  beforeEach(() => {
    setTheme(EDITOR_THEMES.dark);
    computedStyleSpy = vi
      .spyOn(window, 'getComputedStyle')
      .mockReturnValue({ fontFamily: APP_FONT } as CSSStyleDeclaration);
  });

  afterEach(() => {
    computedStyleSpy.mockRestore();
    setTheme(EDITOR_THEMES.dark);
  });

  test('builds the theme from the body’s computed font family', () => {
    const { result } = renderHook(() => useChartTheme());

    expect(computedStyleSpy).toHaveBeenCalledWith(document.body);
    expect(result.current.textStyle.fontFamily).toBe(APP_FONT);
  });

  test('falls back to sans-serif when the body reports no font family', () => {
    computedStyleSpy.mockReturnValue({ fontFamily: '' } as CSSStyleDeclaration);

    const { result } = renderHook(() => useChartTheme());

    expect(result.current.textStyle.fontFamily).toBe('sans-serif');
  });

  test('follows a switch between the dark and light themes', () => {
    const { result, rerender } = renderHook(() => useChartTheme());
    expect(result.current.valueAxis.axisLabel.color).toBe(fallbackDarkTheme['text-secondary']);

    setTheme(EDITOR_THEMES.light);
    rerender();

    expect(result.current.valueAxis.axisLabel.color).toBe(fallbackLightTheme['text-secondary']);
  });

  test('takes its colors from an active theme with a custom id', () => {
    setTheme(CUSTOM_THEME.id);

    const { result } = renderHook(() => useChartTheme());

    expect(result.current.valueAxis.axisLabel.color).toBe('#A1B2C3');
  });

  test('keeps the same theme object across re-renders while the theme and font stay the same', () => {
    const { result, rerender } = renderHook(() => useChartTheme());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
