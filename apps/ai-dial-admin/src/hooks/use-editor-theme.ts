import { useMemo } from 'react';

import { useThemePalette } from '@/src/hooks/use-theme-palette';
import { EditorTheme } from '@/src/types/editor';
import { buildEditorTheme } from '@/src/utils/themes/build-editor-theme';

const EDITOR_THEME_NAME = 'dial-theme';

export const useEditorTheme = (): EditorTheme => {
  const palette = useThemePalette();

  return useMemo(() => ({ name: EDITOR_THEME_NAME, data: buildEditorTheme(palette) }), [palette]);
};
