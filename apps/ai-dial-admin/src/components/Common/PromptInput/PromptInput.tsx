'use client';

import { FC, KeyboardEvent } from 'react';

import { ElementSize, PrimaryIconButton, Spinner, Textarea } from '@epam/ai-dial-ui-kit';
import { IconArrowRight } from '@tabler/icons-react';

interface Props {
  id: string;
  value: string;
  label: string;
  placeholder: string;
  sendLabel: string;
  isDisabled?: boolean;
  isSending?: boolean;
  sendingLabel?: string;
  onChange: (value: string) => void;
  onSend: (value: string) => void;
}

const ICON_SIZE = 18;

const PromptInput: FC<Props> = ({
  id,
  value,
  label,
  placeholder,
  sendLabel,
  isDisabled = false,
  isSending = false,
  sendingLabel,
  onChange,
  onSend,
}) => {
  const isSendDisabled = isDisabled || isSending || !value.trim();

  const onSendPrompt = () => {
    if (!isSendDisabled) onSend(value.trim());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSendPrompt();
  };

  return (
    <div className="relative min-w-0 shrink-0">
      <Textarea
        id={id}
        aria-label={label}
        placeholder={placeholder}
        className="h-auto max-h-80 min-h-24 pr-12 [field-sizing:content]"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        disabled={isDisabled || isSending}
        rows={1}
      />
      <div className="absolute bottom-3 right-3 flex items-center gap-2">
        {isSending && <Spinner size={ICON_SIZE} fullWidth={false} ariaLabel={sendingLabel} />}
        <PrimaryIconButton
          size={ElementSize.Small}
          aria-label={sendLabel}
          icon={<IconArrowRight size={ICON_SIZE} aria-hidden />}
          onClick={onSendPrompt}
          disabled={isSendDisabled}
        />
      </div>
    </div>
  );
};

export default PromptInput;
