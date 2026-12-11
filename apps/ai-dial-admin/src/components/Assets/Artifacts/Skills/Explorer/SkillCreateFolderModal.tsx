'use client';

import { FC, KeyboardEvent, useCallback, useState } from 'react';

import { Input, Popup, PopupSize } from '@epam/ai-dial-ui-kit';

import { FILE_NAME_MAX_LENGTH } from '@/src/components/Common/FileManager/constants';
import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import { ButtonsI18nKey, FileManagerI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { FolderNameError } from './models';
import { validateFolderName } from './utils';

interface Props {
  isOpen: boolean;
  /** Names already used by the files and folders next to the new one. */
  siblingNames: string[];
  onClose: () => void;
  onCreate: (name: string) => void;
}

const INPUT_ID = 'skill-explorer-folder-name';

/** Asks for the name of a new, temporary folder; it is written to Core only once a file is added to it. */
const SkillCreateFolderModal: FC<Props> = ({ isOpen, siblingNames, onClose, onCreate }) => {
  const t = useI18n();
  const [name, setName] = useState('');
  const [isTouched, setIsTouched] = useState(false);

  const errorCode = validateFolderName(name, siblingNames);

  const messages: Record<FolderNameError, string> = {
    [FolderNameError.Empty]: t(SkillExplorerI18nKey.FolderNameEmpty),
    [FolderNameError.InvalidChars]: t(FileManagerI18nKey.CreateFolderValidate),
    [FolderNameError.LeadingDot]: t(FileManagerI18nKey.CreateFolderValidateFirstSymbol),
    [FolderNameError.TooLong]: t(FileManagerI18nKey.CreateFolderValidateNameLength, { length: FILE_NAME_MAX_LENGTH }),
    [FolderNameError.Duplicate]: t(SkillExplorerI18nKey.FolderNameDuplicate),
  };

  const onCloseAndReset = useCallback(() => {
    setName('');
    setIsTouched(false);
    onClose();
  }, [onClose]);

  const onSubmit = useCallback(() => {
    if (errorCode) {
      setIsTouched(true);
      return;
    }
    onCreate(name);
    setName('');
    setIsTouched(false);
  }, [errorCode, name, onCreate]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <Popup
      header={t(SkillExplorerI18nKey.CreateFolderTitle)}
      portalId="skillExplorerCreateFolder"
      open={isOpen}
      onClose={onCloseAndReset}
      size={PopupSize.Sm}
      mainButtons={getFormPopupButtons({
        cancelLabel: t(ButtonsI18nKey.Cancel),
        submitLabel: t(ButtonsI18nKey.Create),
        isSubmitDisabled: errorCode != null,
        onCancel: onCloseAndReset,
        onSubmit,
      })}
    >
      <div className="px-6 py-4">
        <Input
          id={INPUT_ID}
          labelProps={{ label: t(SkillExplorerI18nKey.FolderNameLabel) }}
          value={name}
          onChange={(value) => {
            // The kit input reports a cleared field as `undefined`.
            setName(value ?? '');
            setIsTouched(true);
          }}
          onKeyDown={onKeyDown}
          error={isTouched && errorCode ? messages[errorCode] : undefined}
          caption={t(SkillExplorerI18nKey.FolderNameHint)}
        />
      </div>
    </Popup>
  );
};

export default SkillCreateFolderModal;
