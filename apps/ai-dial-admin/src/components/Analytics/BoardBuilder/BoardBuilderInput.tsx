'use client';

import { FC, useState } from 'react';

import PromptInput from '@/src/components/Common/PromptInput/PromptInput';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  id: string;
  placeholder: string;
  isDisabled: boolean;
  onSend: (message: string) => void;
}

const BoardBuilderInput: FC<Props> = ({ id, placeholder, isDisabled, onSend }) => {
  const t = useI18n();
  const [value, setValue] = useState('');

  const onSendMessage = (message: string) => {
    onSend(message);
    setValue('');
  };

  return (
    <div className="min-w-0 flex-1">
      <PromptInput
        id={id}
        value={value}
        label={t(BoardBuilderI18nKey.Message)}
        placeholder={placeholder}
        sendLabel={t(BoardBuilderI18nKey.Send)}
        isDisabled={isDisabled}
        onChange={setValue}
        onSend={onSendMessage}
      />
    </div>
  );
};

export default BoardBuilderInput;
