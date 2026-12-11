'use client';

import { FC } from 'react';

import PromptInput from '@/src/components/Common/PromptInput/PromptInput';
import { QueryBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  value: string;
  isSending: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}

const AiPromptInput: FC<Props> = ({ value, isSending, onChange, onSend }) => {
  const t = useI18n();

  return (
    <PromptInput
      id="query-assistant-prompt"
      value={value}
      label={t(QueryBuilderI18nKey.AskAi)}
      placeholder={t(QueryBuilderI18nKey.AiPromptPlaceholder)}
      sendLabel={t(QueryBuilderI18nKey.AiSend)}
      isSending={isSending}
      sendingLabel={t(QueryBuilderI18nKey.AiSending)}
      onChange={onChange}
      onSend={onSend}
    />
  );
};

export default AiPromptInput;
