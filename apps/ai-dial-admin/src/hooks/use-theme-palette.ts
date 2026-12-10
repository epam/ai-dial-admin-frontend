import { useMemo } from 'react';

import { useTheme } from '@/src/context/ThemeContext';
import { ThemePalette } from '@/src/models/theme';
import { getThemePalette } from '@/src/utils/themes/get-theme-palette';

export const useThemePalette = (): ThemePalette => {
  const { currentTheme, themes } = useTheme();
  const theme = themes?.find(({ id }) => id === currentTheme);

  return useMemo(() => getThemePalette(theme), [theme]);
};
