import { Theme, ThemePalette, ThemePaletteKey } from '@/src/models/theme';
import { isDarkColor, isHexColor } from '@/src/utils/themes/color';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { resolveThemeColor } from '@/src/utils/themes/resolve-theme-color';

const PALETTE_KEYS = Object.keys(fallbackDarkTheme) as ThemePaletteKey[];
const BASE_SURFACE_KEY: ThemePaletteKey = 'bg-layer-1';

const getServedColor = (theme: Theme, key: ThemePaletteKey): string | undefined => {
  const color = resolveThemeColor(theme.colors, key);
  return isHexColor(color) ? color : undefined;
};

export const isDarkPalette = (palette: ThemePalette): boolean => isDarkColor(palette[BASE_SURFACE_KEY]);

export const getThemePalette = (theme?: Theme): ThemePalette => {
  if (!theme) {
    return fallbackLightTheme;
  }

  const baseSurface = getServedColor(theme, BASE_SURFACE_KEY);
  const fallback: ThemePalette = baseSurface && isDarkColor(baseSurface) ? fallbackDarkTheme : fallbackLightTheme;

  return Object.fromEntries(
    PALETTE_KEYS.map((key) => [key, getServedColor(theme, key) ?? fallback[key]]),
  ) as ThemePalette;
};
