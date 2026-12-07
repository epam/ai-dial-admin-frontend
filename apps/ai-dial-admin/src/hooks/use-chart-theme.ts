import { useMemo } from 'react';

import { useThemePalette } from '@/src/hooks/use-theme-palette';
import { ChartTheme } from '@/src/models/theme';
import { buildChartTheme } from '@/src/utils/themes/build-chart-theme';

const SERVER_FONT_FAMILY = 'sans-serif';

const readAppFontFamily = (): string => {
  if (typeof document === 'undefined') {
    return SERVER_FONT_FAMILY;
  }
  return getComputedStyle(document.body).fontFamily || SERVER_FONT_FAMILY;
};

export const useChartTheme = (): ChartTheme => {
  const palette = useThemePalette();
  const fontFamily = readAppFontFamily();
  return useMemo(() => buildChartTheme(palette, fontFamily), [palette, fontFamily]);
};
