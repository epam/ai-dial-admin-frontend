import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, EntityFieldsI18nKey } from '@/src/constants/i18n';
import { DialPrompt } from '@/src/models/dial/prompt';
import PromptDetails from '../PromptDetails';

vi.mock('@/src/components/Assets/Artifacts/Prompts/View/Properties', () => ({
  default: ({ prompt, onChangePrompt, isPublication }: any) => (
    <div role="region" aria-label="prompt-properties">
      <div>Prompt Name: {prompt.name}</div>
      <div>Is Publication: {isPublication?.toString()}</div>
      <button onClick={() => onChangePrompt({ ...prompt, content: 'Modified content' })}>
        Change Prompt Properties
      </button>
    </div>
  ),
}));

const mockPrompt: DialPrompt = {
  name: 'Test Prompt',
  content: 'Test content',
  folderId: 'folder1',
  path: 'folder1/prompt1',
  id: 'prompt1',
};

const setup = (prompt: DialPrompt = mockPrompt) => {
  const onChange = vi.fn();
  const onRemove = vi.fn();
  const user = userEvent.setup();

  render(<PromptDetails prompt={prompt} onChange={onChange} onRemove={onRemove} />);

  const expand = () => user.click(screen.getByRole('button', { name: prompt.name }));

  return { onChange, onRemove, user, expand };
};

describe('PromptDetails', () => {
  test('renders a collapsed section named by the prompt name', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Test Prompt' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('shows the name field and the publication properties once expanded', async () => {
    const { expand } = setup();

    await expand();

    expect(screen.getByRole('textbox', { name: EntityFieldsI18nKey.name })).toHaveValue('Test Prompt');
    expect(screen.getByRole('region', { name: 'prompt-properties' })).toBeInTheDocument();
    expect(screen.getByText('Is Publication: true')).toBeInTheDocument();
  });

  test('calls onChange with the new name and no version when the name is edited', async () => {
    const { onChange, user, expand } = setup();

    await expand();
    await user.type(screen.getByRole('textbox', { name: EntityFieldsI18nKey.name }), 'X');

    // An exact match: prompts are versionless, so the payload carries no `version`.
    expect(onChange).toHaveBeenLastCalledWith({ ...mockPrompt, name: 'Test PromptX' });
  });

  test('shows Delete only while expanded and calls onRemove when clicked', async () => {
    const { onRemove, user, expand } = setup();

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();

    await expand();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Delete }));

    expect(onRemove).toHaveBeenCalledOnce();
  });

  test('calls onChange when the prompt properties are modified', async () => {
    const { onChange, user, expand } = setup();

    await expand();
    await user.click(screen.getByRole('button', { name: 'Change Prompt Properties' }));

    expect(onChange).toHaveBeenCalledWith({ ...mockPrompt, content: 'Modified content' });
  });

  test('renders a prompt whose name contains `__` verbatim — it is part of the name, not a version', () => {
    setup({ ...mockPrompt, name: 'Test Prompt__2.5' });

    expect(screen.getByRole('button', { name: 'Test Prompt__2.5' })).toBeInTheDocument();
    expect(screen.getByText('Prompt Name: Test Prompt__2.5')).toBeInTheDocument();
  });
});
