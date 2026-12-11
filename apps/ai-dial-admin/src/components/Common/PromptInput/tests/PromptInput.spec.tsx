import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import PromptInput from '@/src/components/Common/PromptInput/PromptInput';

interface HarnessProps {
  isDisabled?: boolean;
  isSending?: boolean;
  onSend: (value: string) => void;
}

const Harness = ({ isDisabled, isSending, onSend }: HarnessProps) => {
  const [value, setValue] = useState('');
  return (
    <PromptInput
      id="prompt"
      value={value}
      label="Prompt"
      placeholder="Ask"
      sendLabel="Send"
      sendingLabel="Sending"
      isDisabled={isDisabled}
      isSending={isSending}
      onChange={setValue}
      onSend={onSend}
    />
  );
};

const renderPrompt = (props: Omit<HarnessProps, 'onSend'> = {}) => {
  const onSend = vi.fn();
  render(<Harness {...props} onSend={onSend} />);
  return onSend;
};

describe('PromptInput', () => {
  test('keeps Send unavailable while the prompt is blank', async () => {
    const user = userEvent.setup();
    renderPrompt();

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: 'Prompt' }), '   ');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  test('sends the trimmed prompt on Enter and keeps a line break on Shift+Enter', async () => {
    const user = userEvent.setup();
    const onSend = renderPrompt();

    await user.type(screen.getByRole('textbox', { name: 'Prompt' }), ' cost{Shift>}{Enter}{/Shift}by day {Enter}');

    expect(onSend).toHaveBeenCalledOnce();
    expect(onSend).toHaveBeenCalledWith('cost\nby day');
  });

  test('sends on the button', async () => {
    const user = userEvent.setup();
    const onSend = renderPrompt();

    await user.type(screen.getByRole('textbox', { name: 'Prompt' }), 'cost');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSend).toHaveBeenCalledWith('cost');
  });

  test('locks the field and shows progress while sending', () => {
    renderPrompt({ isSending: true });

    expect(screen.getByRole('textbox', { name: 'Prompt' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(screen.getByLabelText('Sending')).toBeTruthy();
  });
});
