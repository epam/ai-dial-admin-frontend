import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, FileManagerI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillCreateFolderModal from '../SkillCreateFolderModal';

const renderModal = async (isOpen = true) => {
  const handlers = { onClose: vi.fn(), onCreate: vi.fn() };
  render(<SkillCreateFolderModal isOpen={isOpen} siblingNames={['scripts', 'notes.txt']} {...handlers} />);
  if (isOpen) {
    // The popup moves focus to its dialog when it opens; typing before that lands would be lost.
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  }
  return handlers;
};

const nameInput = () => screen.getByRole('textbox', { name: SkillExplorerI18nKey.FolderNameLabel });
const createButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Create }) as HTMLButtonElement;

describe('SkillCreateFolderModal', () => {
  test('shows the name field with the hint that an empty folder is not saved, and Create disabled', async () => {
    await renderModal();

    expect(screen.getByText(SkillExplorerI18nKey.FolderNameHint)).toBeTruthy();
    expect(createButton().disabled).toBe(true);
  });

  test('renders nothing while closed', async () => {
    await renderModal(false);

    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test.each([
    ['a/b', FileManagerI18nKey.CreateFolderValidate],
    ['.hidden', FileManagerI18nKey.CreateFolderValidateFirstSymbol],
    ['x'.repeat(161), FileManagerI18nKey.CreateFolderValidateNameLength],
    ['scripts', SkillExplorerI18nKey.FolderNameDuplicate],
    ['notes.txt', SkillExplorerI18nKey.FolderNameDuplicate],
  ])('rejects %j and keeps Create disabled', async (value, message) => {
    const user = userEvent.setup();
    const { onCreate } = await renderModal();

    await user.click(nameInput());
    await user.paste(value);

    expect(screen.getByText(message)).toBeTruthy();
    expect(createButton().disabled).toBe(true);
    expect(onCreate).not.toHaveBeenCalled();
  });

  test('flags an emptied name', async () => {
    const user = userEvent.setup();
    await renderModal();

    await user.type(nameInput(), 'a');
    await user.clear(nameInput());

    expect(screen.getByText(SkillExplorerI18nKey.FolderNameEmpty)).toBeTruthy();
  });

  test('creates a folder with a valid name on Create', async () => {
    const user = userEvent.setup();
    const { onCreate } = await renderModal();

    await user.type(nameInput(), 'docs');
    await user.click(createButton());

    expect(onCreate).toHaveBeenCalledWith('docs');
  });

  test('creates a folder when Enter is pressed in the field', async () => {
    const user = userEvent.setup();
    const { onCreate } = await renderModal();

    await user.type(nameInput(), 'docs{Enter}');

    expect(onCreate).toHaveBeenCalledWith('docs');
  });

  test('does not create anything on Enter with an invalid name', async () => {
    const user = userEvent.setup();
    const { onCreate } = await renderModal();

    await user.type(nameInput(), 'scripts{Enter}');

    expect(onCreate).not.toHaveBeenCalled();
  });

  test('cancels without creating', async () => {
    const user = userEvent.setup();
    const { onClose, onCreate } = await renderModal();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onCreate).not.toHaveBeenCalled();
  });
});
