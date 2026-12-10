import { describe, expect, test } from 'vitest';

import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { getThemePalette, isDarkPalette } from '@/src/utils/themes/get-theme-palette';
import { buildTheme, FALLBACK_THEMES } from '@/test-mocks/themes';

const DARK_SURFACE = '#0A0A0A';
const LIGHT_SURFACE = '#FAFAFA';

describe('getThemePalette', () => {
  test('returns the built-in light palette when no theme resolves', () => {
    expect(getThemePalette()).toBe(fallbackLightTheme);
  });

  test.each([
    { theme: FALLBACK_THEMES[0], expected: fallbackDarkTheme },
    { theme: FALLBACK_THEMES[1], expected: fallbackLightTheme },
  ])('reproduces the served colors of the $theme.id theme', ({ theme, expected }) => {
    expect(getThemePalette(theme)).toEqual(expected);
  });

  test('takes a served color from a theme with a custom id', () => {
    const theme = buildTheme('ocean', { 'bg-layer-base': DARK_SURFACE, 'text-primary': '#A1B2C3' });

    expect(getThemePalette(theme)['text-primary']).toBe('#A1B2C3');
  });

  test('resolves a legacy key through the token it points at', () => {
    const theme = buildTheme('ocean', { 'bg-layer-2': '#111111', 'bg-layer-raised': '#222222' });

    expect(getThemePalette(theme)['bg-layer-2']).toBe('#222222');
  });

  test('fills a color a dark theme lacks from the built-in dark palette', () => {
    const palette = getThemePalette(buildTheme('ocean', { 'bg-layer-base': DARK_SURFACE }));

    expect(palette['bg-layer-1']).toBe(DARK_SURFACE);
    expect(palette['text-primary']).toBe(fallbackDarkTheme['text-primary']);
  });

  test('fills a color a light theme lacks from the built-in light palette', () => {
    const palette = getThemePalette(buildTheme('sand', { 'bg-layer-base': LIGHT_SURFACE }));

    expect(palette['text-primary']).toBe(fallbackLightTheme['text-primary']);
  });

  test('treats a theme without a base surface as light', () => {
    const palette = getThemePalette(buildTheme('bare', { 'text-secondary': '#445566' }));

    expect(palette['text-secondary']).toBe('#445566');
    expect(palette['text-primary']).toBe(fallbackLightTheme['text-primary']);
  });

  test('treats a served value that is not a hex color as missing', () => {
    const theme = buildTheme('ocean', { 'bg-layer-base': DARK_SURFACE, 'text-primary': 'rgb(1, 2, 3)' });

    expect(getThemePalette(theme)['text-primary']).toBe(fallbackDarkTheme['text-primary']);
  });

  test('both built-in palettes define the same keys', () => {
    expect(Object.keys(fallbackLightTheme).sort()).toEqual(Object.keys(fallbackDarkTheme).sort());
  });
});

describe('isDarkPalette', () => {
  test('reports the built-in dark palette as dark', () => {
    expect(isDarkPalette(fallbackDarkTheme)).toBe(true);
  });

  test('reports the built-in light palette as light', () => {
    expect(isDarkPalette(fallbackLightTheme)).toBe(false);
  });
});
