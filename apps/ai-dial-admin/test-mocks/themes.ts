import { Theme } from '@/src/models/theme';
import { EDITOR_THEMES } from '@/src/types/editor';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';

export const buildTheme = (id: string, colors: Record<string, string>): Theme => ({
  id,
  displayName: id,
  colors,
  'app-logo': '',
});

export const FALLBACK_THEMES: Theme[] = [
  buildTheme(EDITOR_THEMES.dark, fallbackDarkTheme),
  buildTheme(EDITOR_THEMES.light, fallbackLightTheme),
];
