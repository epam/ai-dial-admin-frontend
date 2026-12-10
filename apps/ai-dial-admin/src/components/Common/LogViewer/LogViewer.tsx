import { FC } from 'react';
import type { Monaco } from '@monaco-editor/react';
import Editor from '@/src/components/Common/MonacoEditor/Editor';

interface Props {
  logs: string;
}

const LogViewer: FC<Props> = ({ logs }) => {
  function handleBeforeMount(monaco: Monaco) {
    monaco.languages.register({ id: 'log' });

    monaco.languages.setMonarchTokensProvider('log', {
      tokenizer: {
        root: [[/.*/, 'log']],
      },
    });
  }

  return (
    <Editor
      beforeMount={handleBeforeMount}
      height="100%"
      defaultLanguage="log"
      value={logs}
      options={{
        minimap: { enabled: false },
        formatOnType: true,
        formatOnPaste: true,
        selectOnLineNumbers: false,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        smoothScrolling: true,
        overviewRulerLanes: 0,
        scrollbar: {
          horizontal: 'hidden',
          verticalScrollbarSize: 4,
          verticalSliderSize: 4,
        },
        readOnly: true,
        fontFamily: 'monospace',
        fontSize: 14,
      }}
    />
  );
};

export default LogViewer;
