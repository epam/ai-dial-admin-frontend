'use client';

import { FC } from 'react';

import StoredFilesPicker from '@/src/components/Common/StoredFilesPicker/StoredFilesPicker';
import { ProjectI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Receives copies of the picked files, to be validated and staged like any file added from the device. */
  onPick: (files: File[]) => void;
}

/** "From file storage" for the Context section: the shared stored-files picker with the project's labels. */
const ContextFilesPicker: FC<Props> = ({ isOpen, onClose, onPick }) => {
  const t = useI18n();

  return (
    <StoredFilesPicker
      isOpen={isOpen}
      header={t(ProjectI18nKey.SelectFiles)}
      errorMessage={t(ProjectI18nKey.PickFilesError)}
      portalId="projectContextFilesSelect"
      onClose={onClose}
      onPick={onPick}
    />
  );
};

export default ContextFilesPicker;
