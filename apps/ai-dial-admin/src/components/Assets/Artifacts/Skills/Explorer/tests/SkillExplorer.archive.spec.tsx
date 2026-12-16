import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { ZipFixture } from '@/src/server/zip/tests/zip-fixtures';
import { notificationMock } from '@/test-mocks/notification';
import SkillExplorer from '../SkillExplorer';
import { SkillStaging } from '../use-skill-staging';

const renderExplorer = (isReadOnly = false, draftFolders: string[] = []) => {
  const addFile = vi.fn();
  const staging = {
    files: {
      filePaths: ['SKILL.md'],
      draftFolders,
      addedFiles: [],
      addFile,
      removeFile: vi.fn(),
      removeFolder: vi.fn(),
      createFolder: vi.fn(),
    },
    manifest: { stagedManifest: undefined, onChangeDescription: vi.fn(), onChangeBody: vi.fn() },
  } as unknown as SkillStaging;
  const view = render(<SkillExplorer skillPath="public/skill" staging={staging} isReadOnly={isReadOnly} />);
  return { ...view, addFile };
};

describe('SkillExplorer archive import', () => {
  test('reviews an archive before staging its nested files', async () => {
    const user = userEvent.setup();
    const { container, addFile } = renderExplorer();
    const zip = new ZipFixture().file('lib/a.txt', 'hello');
    const file = new File([await zip.toArrayBuffer()], 'archive.zip', { type: 'application/zip' });
    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));
    await user.click(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.ImportArchive }));
    const input = container.querySelector('input[accept=".zip,application/zip"]') as HTMLInputElement;
    await user.upload(input, file);
    expect(await screen.findByText('lib/a.txt')).toBeTruthy();
    expect(addFile).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));
    expect(addFile).toHaveBeenCalledWith('lib/a.txt', expect.any(File));
  });

  test('hides archive actions from a read-only admin', () => {
    renderExplorer(true);
    expect(screen.queryByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel })).toBeNull();
  });

  test('imports under the selected folder and cancels without staging', async () => {
    const user = userEvent.setup();
    const { container, addFile } = renderExplorer(false, ['scripts']);
    const zip = new ZipFixture().file('lib/a.txt', 'hello');
    await user.click(screen.getByText('scripts'));
    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));
    await user.click(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.ImportArchive }));
    const input = container.querySelector('input[accept=".zip,application/zip"]') as HTMLInputElement;
    await user.upload(input, new File([await zip.toArrayBuffer()], 'archive.zip', { type: 'application/zip' }));
    expect(await screen.findByText('scripts/lib/a.txt')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));
    expect(addFile).not.toHaveBeenCalled();
  });

  test('reports unreadable archives without staging', async () => {
    const user = userEvent.setup();
    const { container, addFile } = renderExplorer();
    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));
    await user.click(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.ImportArchive }));
    const input = container.querySelector('input[accept=".zip,application/zip"]') as HTMLInputElement;
    await user.upload(input, new File(['bad'], 'bad.zip', { type: 'application/zip' }));
    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: SkillExplorerI18nKey.ImportArchiveError }),
      ),
    );
    expect(addFile).not.toHaveBeenCalled();
  });
});
