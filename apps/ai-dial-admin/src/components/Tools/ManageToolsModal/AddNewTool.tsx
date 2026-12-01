'use client';

import { FC, useCallback } from 'react';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { ButtonsI18nKey, EntityFieldsI18nKey, EntityPlaceholdersI18nKey, ToolsetI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { FieldError } from '@/src/models/error';
import { Input } from '@epam/ai-dial-ui-kit';

interface Props {
  toolName: string;
  error: FieldError | null;
  onDelete: () => void;
  onChange: (toolName: string) => void;
}

const AddNewTool: FC<Props> = ({ toolName, error, onDelete, onChange }) => {
  const t = useI18n();

  const onChangeName = useCallback(
    (name?: string) => {
      onChange(name || '');
    },
    [onChange],
  );

  return (
    <>
      <div className="flex flex-row justify-between items-center mb-4">
        <h2>{toolName}</h2>
        <RemoveButton label={t(ButtonsI18nKey.Delete)} onClick={onDelete} />
      </div>
      <span className="text-primary dial-small-text block mb-4">{t(ToolsetI18nKey.CustomToolDescription)}</span>
      <Input
        containerClassName={STANDARD_CONTROL_WIDTH}
        id="customToolName"
        labelProps={{ label: t(EntityFieldsI18nKey.ToolName) }}
        placeholder={t(EntityPlaceholdersI18nKey.ToolName)}
        value={toolName}
        onChange={onChangeName}
        error={error?.text}
        invalid={!!error}
      />
    </>
  );
};

export default AddNewTool;
