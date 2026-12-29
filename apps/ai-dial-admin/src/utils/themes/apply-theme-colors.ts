import { Theme } from '@/src/models/theme';
import { setToLocalStorage } from '@/src/utils/local-storage';
import { fallbackLightTheme } from '@/src/utils/themes/constant';
import { resolveThemeColor } from '@/src/utils/themes/resolve-theme-color';

export const applyThemeColors = (div: HTMLElement, theme?: Theme) => {
  div.removeAttribute('style'); // temporary (dark and white theme colors are not synchronized)

  const colors: Record<string, string> = theme ? theme.colors : fallbackLightTheme;

  Object.entries(colors).forEach(([key, value]) => {
    div.style.setProperty(`--${key}`, resolveThemeColor(colors, key) ?? value);
  });
  div.style.setProperty('--grid-date-filter-color-scheme', theme?.id === 'dark' ? 'dark' : 'light');
  if (theme) {
    setToLocalStorage('theme', theme.id); // Persist the theme
  }
};
