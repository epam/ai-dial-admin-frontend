import { beforeEach, describe, expect, test } from 'vitest';

import { applyThemeColors } from '@/src/utils/themes/apply-theme-colors';
import { fallbackLightTheme } from '@/src/utils/themes/constant';

describe('applyThemeColors', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('applies configured colors and persists the selected theme', () => {
    const element = document.createElement('div');
    const theme = {
      id: 'custom',
      displayName: 'Custom',
      colors: { background: 'white', foreground: 'black' },
      'app-logo': 'logo.svg',
    };

    applyThemeColors(element, theme);

    expect(element.style.getPropertyValue('--background')).toBe('white');
    expect(element.style.getPropertyValue('--foreground')).toBe('black');
    expect(localStorage.getItem('theme')).toBe('custom');
  });

  test('applies every fallback light color when no theme is provided', () => {
    const element = document.createElement('div');

    applyThemeColors(element);

    Object.entries(fallbackLightTheme).forEach(([key, value]) => {
      expect(element.style.getPropertyValue(`--${key}`)).toBe(value);
    });
    expect(localStorage.getItem('theme')).toBeNull();
  });
  test('updates the grid date filter color scheme when the theme changes', () => {
    const element = document.createElement('div');
    const theme = { id: 'dark', displayName: 'Dark', colors: {}, 'app-logo': 'logo.svg' };

    applyThemeColors(element, theme);
    expect(element.style.getPropertyValue('--grid-date-filter-color-scheme')).toBe('dark');

    applyThemeColors(element, { ...theme, id: 'light' });
    expect(element.style.getPropertyValue('--grid-date-filter-color-scheme')).toBe('light');

    applyThemeColors(element, { ...theme, id: 'custom' });
    expect(element.style.getPropertyValue('--grid-date-filter-color-scheme')).toBe('light');

    applyThemeColors(element);
    expect(element.style.getPropertyValue('--grid-date-filter-color-scheme')).toBe('light');
  });
});
