import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, ImportI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillUploadDialog from '../SkillUploadDialog';

const FILE_PATHS = ['SKILL.md', 'notes.txt', 'scripts/build.py'];

const renderDialog = (props: Partial<Parameters<typeof SkillUploadDialog>[0]> = {}) => {
  const handlers = { onClose: vi.fn(), onCommit: vi.fn() };
  render(<SkillUploadDialog isOpen targetFolder="" filePaths={FILE_PATHS} {...handlers} {...props} />);
  return handlers;
};

const dropzone = () => screen.getByLabelText(SkillExplorerI18nKey.UploadDropZoneLabel);
const addButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Add }) as HTMLButtonElement;

describe('SkillUploadDialog', () => {
  test('opens empty, with the drop zone and Add disabled', () => {
    renderDialog();

    expect(screen.getByText(SkillExplorerI18nKey.UploadDialogTitle)).toBeTruthy();
    expect(dropzone()).toBeTruthy();
    expect(addButton().disabled).toBe(true);
  });

  test('renders nothing while closed', () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByText(SkillExplorerI18nKey.UploadDialogTitle)).toBeNull();
  });

  test('lists a chosen file with its size and enables Add', async () => {
    const user = userEvent.setup();
    renderDialog({ targetFolder: 'docs' });

    await user.upload(dropzone(), new File(['12345'], 'a.md'));

    expect(screen.getByText('docs/a.md')).toBeTruthy();
    expect(screen.getByText('5 B')).toBeTruthy();
    expect(addButton().disabled).toBe(false);
  });

  test('lists the files it was opened with', () => {
    renderDialog({ initialFiles: [new File(['x'], 'dropped.md')] });

    expect(screen.getByText('dropped.md')).toBeTruthy();
    expect(addButton().disabled).toBe(false);
  });

  test('lists extracted archive paths beneath the target', () => {
    renderDialog({ targetFolder: 'docs', initialEntries: [{ path: 'lib/a.md', file: new File(['x'], 'a.md') }] });
    expect(screen.getByText('docs/lib/a.md')).toBeTruthy();
    expect(addButton().disabled).toBe(false);
  });

  test('rejects an extracted root manifest in the review', () => {
    renderDialog({ initialEntries: [{ path: 'SKILL.md', file: new File(['x'], 'SKILL.md') }] });
    expect(screen.getByText(SkillExplorerI18nKey.UploadErrorManifest)).toBeTruthy();
    expect(addButton().disabled).toBe(true);
  });

  test('removes a listed file', async () => {
    const user = userEvent.setup();
    renderDialog({ initialFiles: [new File(['x'], 'dropped.md')] });

    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.RemoveEntry }));

    expect(screen.queryByText('dropped.md')).toBeNull();
    expect(addButton().disabled).toBe(true);
  });

  test('flags a file with a forbidden character and keeps Add disabled', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.upload(dropzone(), new File(['x'], 'a;b.txt'));

    expect(screen.getByText(SkillExplorerI18nKey.UploadErrorInvalidName)).toBeTruthy();
    expect(addButton().disabled).toBe(true);
  });

  test('shows the maximum file size', () => {
    renderDialog();

    expect(screen.getByText(SkillExplorerI18nKey.UploadMaxFileSize)).toBeTruthy();
  });

  test('flags a file over the size limit, keeps Add disabled, and recovers when it is removed', async () => {
    const user = userEvent.setup();
    renderDialog();
    const big = new File(['x'], 'big.txt');
    Object.defineProperty(big, 'size', { value: 1260000 });

    await user.upload(dropzone(), [big, new File(['x'], 'ok.txt')]);

    expect(screen.getAllByText(ImportI18nKey.FileSizeErrorDescription)).toHaveLength(1);
    expect(addButton().disabled).toBe(true);

    await user.click(screen.getAllByRole('button', { name: SkillExplorerI18nKey.RemoveEntry })[0]);

    expect(screen.queryByText(ImportI18nKey.FileSizeErrorDescription)).toBeNull();
    expect(addButton().disabled).toBe(false);
  });

  test('flags an upload of the root SKILL.md', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.upload(dropzone(), new File(['x'], 'SKILL.md'));

    expect(screen.getByText(SkillExplorerI18nKey.UploadErrorManifest)).toBeTruthy();
    expect(addButton().disabled).toBe(true);
  });

  test('hands the listed files over on Add', async () => {
    const user = userEvent.setup();
    const { onCommit } = renderDialog({ targetFolder: 'docs' });

    await user.upload(dropzone(), new File(['x'], 'a.md'));
    await user.click(addButton());

    expect(onCommit).toHaveBeenCalledWith([expect.objectContaining({ path: 'docs/a.md' })]);
  });

  test('closes without handing anything over on Cancel', async () => {
    const user = userEvent.setup();
    const { onClose, onCommit } = renderDialog({ initialFiles: [new File(['x'], 'a.md')] });

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  test('asks whether to replace or duplicate a file whose path is taken', () => {
    renderDialog({ initialFiles: [new File(['x'], 'notes.txt')] });

    expect(screen.getByText(SkillExplorerI18nKey.ConflictTitle)).toBeTruthy();
    expect(screen.getByRole('radio', { name: SkillExplorerI18nKey.ConflictReplace })).toBeChecked();
    expect(screen.getByRole('radio', { name: SkillExplorerI18nKey.ConflictDuplicate })).toBeTruthy();
  });

  test('lists the file as replacing the existing one when Replace is confirmed', async () => {
    const user = userEvent.setup();
    const { onCommit } = renderDialog({ initialFiles: [new File(['x'], 'notes.txt')] });

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Confirm }));

    expect(screen.getByText(SkillExplorerI18nKey.UploadReplaceNote)).toBeTruthy();
    await user.click(addButton());
    expect(onCommit).toHaveBeenCalledWith([expect.objectContaining({ path: 'notes.txt', replacesExisting: true })]);
  });

  test('lists the file under a new name when Duplicate is confirmed', async () => {
    const user = userEvent.setup();
    const { onCommit } = renderDialog({ initialFiles: [new File(['x'], 'notes.txt')] });

    await user.click(screen.getByRole('radio', { name: SkillExplorerI18nKey.ConflictDuplicate }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Confirm }));
    await user.click(addButton());

    expect(onCommit).toHaveBeenCalledWith([expect.objectContaining({ path: 'notes (1).txt' })]);
  });

  test('drops the file when the conflict is cancelled', async () => {
    const user = userEvent.setup();
    renderDialog({ initialFiles: [new File(['x'], 'notes.txt')] });

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(screen.queryByText('notes.txt')).toBeNull();
    expect(addButton().disabled).toBe(true);
  });
});
