'use client';

import { FC, useMemo } from 'react';

import type { Monaco } from '@monaco-editor/react';
import CopyButton from '@/src/components/Common/CopyButton/CopyButton';
import DiffEditor from '@/src/components/Common/MonacoEditor/DiffEditor';
import { ElementSize, Popup, PopupSize } from '@epam/ai-dial-ui-kit';

import { diffEditorOptions, getDiffEditorTheme } from '@/src/constants/editor';
import { useTheme } from '@/src/context/ThemeContext';
import { EDITOR_THEMES } from '@/src/types/editor';

interface Props {
  isOpen: boolean;
  fieldLabel: string;
  original: string;
  modified: string;
  originalLabel: string;
  modifiedLabel: string;
  onClose: () => void;
}

const FullscreenDiffViewer: FC<Props> = ({
  isOpen,
  fieldLabel,
  original,
  modified,
  originalLabel,
  modifiedLabel,
  onClose,
}) => {
  const { currentTheme } = useTheme();

  const language = useMemo(() => {
    const text = original || modified;
    if (!text) return 'plaintext';
    const trimmed = text.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        JSON.parse(trimmed);
        return 'json';
      } catch {
        return 'plaintext';
      }
    }
    return 'plaintext';
  }, [original, modified]);

  function onBeforeMount(monaco: Monaco) {
    monaco?.editor?.defineTheme(currentTheme, getDiffEditorTheme(currentTheme as EDITOR_THEMES));
  }

  return (
    <Popup
      onClose={onClose}
      header={fieldLabel}
      portalId="FullscreenDiffViewer"
      open={isOpen}
      size={PopupSize.Lg}
      className="md:h-[80vh]"
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center px-4 py-2 shrink-0 dial-tiny-text border-b border-tertiary">
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <span className="text-secondary truncate">{originalLabel}</span>
            <CopyButton size={ElementSize.Small} value={original} valueLabel={`${fieldLabel} (${originalLabel})`} />
          </div>
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <span className="text-secondary truncate">{modifiedLabel}</span>
            <CopyButton size={ElementSize.Small} value={modified} valueLabel={`${fieldLabel} (${modifiedLabel})`} />
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <DiffEditor
            keepCurrentModifiedModel={true}
            keepCurrentOriginalModel={true}
            original={original}
            modified={modified}
            language={language}
            beforeMount={onBeforeMount}
            height="100%"
            width="100%"
            theme={currentTheme}
            options={diffEditorOptions}
          />
        </div>
      </div>
    </Popup>
  );
};

export default FullscreenDiffViewer;
