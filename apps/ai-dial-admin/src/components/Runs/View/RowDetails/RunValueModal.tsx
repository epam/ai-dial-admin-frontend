'use client';

import { FC, useCallback, useMemo } from 'react';

import { PopupSize } from '@epam/ai-dial-ui-kit';

import { SINGLE_RUN_COLUMNS } from '@/src/components/Runs/Details/ValuePopups/constants';
import ScoreModal from '@/src/components/Runs/Details/ValuePopups/ScoreModal';
import { RowDetailField } from '@/src/components/Runs/Details/RowDetails/models';
import { parseFileRefs } from '@/src/components/Runs/Details/RowDetails/utils/parse-file-refs';
import FullscreenValueViewer from '@/src/components/Runs/View/RowDetails/FullscreenValueViewer';
import RunFilesModal from '@/src/components/Runs/View/RowDetails/RunFilesModal';

interface Props {
  field: RowDetailField;
  onClose: () => void;
}

/** The popup a single run's value cell opens: files, score, or text. */
const RunValueModal: FC<Props> = ({ field, onClose }) => {
  const getRunLabel = useCallback(() => field.label, [field.label]);
  const fileRefs = useMemo(() => parseFileRefs(field.primaryRaw), [field.primaryRaw]);

  if (fileRefs) {
    return <RunFilesModal fieldLabel={field.label} files={fileRefs} onClose={onClose} />;
  }

  if (field.isMetric) {
    return (
      <ScoreModal
        field={field}
        runs={SINGLE_RUN_COLUMNS}
        hasComparedMatch
        getRunLabel={getRunLabel}
        size={PopupSize.Md}
        onClose={onClose}
      />
    );
  }

  return <FullscreenValueViewer isOpen fieldLabel={field.label} value={field.primaryRaw ?? ''} onClose={onClose} />;
};

export default RunValueModal;
