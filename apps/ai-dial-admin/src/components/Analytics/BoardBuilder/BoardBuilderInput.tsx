'use client';

import { FC, KeyboardEvent, useState } from 'react';

import { ElementSize, PrimaryIconButton, Textarea } from '@epam/ai-dial-ui-kit';
import { IconArrowUp } from '@tabler/icons-react';

import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  id: string;
  placeholder: string;
  isDisabled: boolean;
  onSend: (message: string) => void;
}

const SEND_ICON_SIZE = 18;

const BoardBuilderInput: FC<Props> = ({ id, placeholder, isDisabled, onSend }) => {
  const t = useI18n();
  const [value, setValue] = useState('');
  const isSendDisabled = isDisabled || !value.trim();

  const onSendMessage = () => {
    if (isSendDisabled) return;
    onSend(value.trim());
    setValue('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSendMessage();
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Textarea
        id={id}
        aria-label={t(BoardBuilderI18nKey.Message)}
        placeholder={placeholder}
        className="h-auto max-h-40 min-h-11 pr-12 [field-sizing:content]"
        value={value}
        onChange={setValue}
        onKeyDown={onKeyDown}
        disabled={isDisabled}
        rows={1}
      />
      <div className="absolute bottom-2 right-2">
        <PrimaryIconButton
          size={ElementSize.Small}
          aria-label={t(BoardBuilderI18nKey.Send)}
          icon={<IconArrowUp size={SEND_ICON_SIZE} aria-hidden />}
          onClick={onSendMessage}
          disabled={isSendDisabled}
        />
      </div>
    </div>
  );
};

export default BoardBuilderInput;
