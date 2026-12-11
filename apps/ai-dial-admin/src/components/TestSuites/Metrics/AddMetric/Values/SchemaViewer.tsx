'use client';

import Editor from '@/src/components/Common/MonacoEditor/Editor';
import { FC, useMemo } from 'react';

import { editorOptions } from '@/src/constants/editor';

interface Props {
  schema?: object | null;
}

const SchemaViewer: FC<Props> = ({ schema }) => {
  const schemaJson = useMemo(() => JSON.stringify(schema ?? {}, null, 2), [schema]);

  return (
    <div className="h-[400px] overflow-hidden rounded">
      <Editor
        height="100%"
        language="json"
        value={schemaJson}
        options={{
          ...editorOptions,
          readOnly: true,
          renderLineHighlight: 'none',
          hideCursorInOverviewRuler: true,
        }}
      />
    </div>
  );
};

export default SchemaViewer;
