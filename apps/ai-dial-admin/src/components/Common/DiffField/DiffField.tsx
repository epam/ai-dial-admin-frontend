import DiffEditor from '@/src/components/Common/MonacoEditor/DiffEditor';
import classNames from 'classnames';
import { FC } from 'react';

import { diffEditorOptions } from '@/src/constants/editor';
import { Label } from '@epam/ai-dial-ui-kit';

interface Props {
  original?: string;
  modified?: string;
  label: string;
  className?: string;
  language?: string;
}

const DiffField: FC<Props> = ({ original, modified, label, className, language }) => {
  return (
    <div className={classNames('flex flex-col w-full flex-1 relative gap-y-1 bg-layer-raised pt-2 pl-3', className)}>
      <Label label={label} htmlFor="diffField" />
      <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
        <DiffEditor
          keepCurrentModifiedModel={true}
          keepCurrentOriginalModel={true}
          original={original}
          modified={modified}
          language={language || 'Markdown'}
          height="100%"
          width="100%"
          className="diff-section"
          options={diffEditorOptions}
        />
      </div>
    </div>
  );
};

export default DiffField;
