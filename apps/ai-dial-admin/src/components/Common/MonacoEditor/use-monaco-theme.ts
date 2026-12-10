import { useCallback, useEffect } from 'react';

import type { Monaco } from '@monaco-editor/react';

import { getLoadedMonaco } from '@/src/components/Common/MonacoEditor/load-monaco';
import type { MonacoThemeBinding } from '@/src/components/Common/MonacoEditor/models';
import { useEditorTheme } from '@/src/hooks/use-editor-theme';

export const useMonacoTheme = (isMonacoReady: boolean, beforeMount?: (monaco: Monaco) => void): MonacoThemeBinding => {
  const { name, data } = useEditorTheme();

  useEffect(() => {
    if (!isMonacoReady) return;

    const monaco = getLoadedMonaco();
    monaco?.editor?.defineTheme(name, data);
    monaco?.editor?.setTheme(name);
  }, [isMonacoReady, name, data]);

  const onBeforeMount = useCallback(
    (monaco: Monaco) => {
      monaco?.editor?.defineTheme(name, data);
      beforeMount?.(monaco);
    },
    [name, data, beforeMount],
  );

  return { theme: name, onBeforeMount };
};
