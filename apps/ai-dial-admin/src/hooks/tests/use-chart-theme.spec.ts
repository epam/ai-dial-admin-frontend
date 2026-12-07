import { afterEach, beforeEach, describe, expect, MockInstance, test, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useTheme } from '@/src/context/ThemeContext';
import { useChartTheme } from '@/src/hooks/use-chart-theme';
import { EDITOR_THEMES } from '@/src/types/editor';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';

const APP_FONT = '__Inter_abc, __Inter_Fallback_abc';

const setTheme = (currentTheme: string) =>
  vi.mocked(useTheme).mockReturnValue({ currentTheme, setTheme: vi.fn(), images: null });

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

  test('keeps the same theme object across re-renders while the theme and font stay the same', () => {
    const { result, rerender } = renderHook(() => useChartTheme());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
