import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { DropdownItem } from '@epam/ai-dial-ui-kit';
import { SkillEntryKind } from '../models';
import SkillFilesPanel from '../SkillFilesPanel';

vi.mock('@epam/ai-dial-react-file-manager', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@epam/ai-dial-react-file-manager')>()),
  DialFoldersTree: (await import('./dial-folders-tree-mock')).DialFoldersTreeMock,
}));

const FILES = ['SKILL.md', 'notes.txt', 'scripts/build.py'];

const renderPanel = (props: Partial<Parameters<typeof SkillFilesPanel>[0]> = {}) => {
  const handlers = { onSelect: vi.fn(), onExpandedPathsChange: vi.fn(), onRemove: vi.fn() };
  render(
    <SkillFilesPanel
      filePaths={FILES}
      draftFolders={[]}
      selectedPath="SKILL.md"
      expandedPaths={new Set()}
      headerAction={<button>add-menu</button>}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

describe('SkillFilesPanel', () => {
  test('shows the title with the file count, the add menu and a labelled tree', () => {
    renderPanel();

    expect(screen.getByRole('heading').textContent).toContain(`${SkillExplorerI18nKey.FilesTitle}: 3`);
    expect(screen.getByRole('button', { name: 'add-menu' })).toBeTruthy();
    expect(screen.getByRole('tree', { name: SkillExplorerI18nKey.FilesTreeAriaLabel })).toBeTruthy();
  });

  test('selects an entry by its path', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPanel();

    await user.click(screen.getByRole('button', { name: 'build.py' }));

    expect(onSelect).toHaveBeenCalledWith('scripts/build.py');
  });

  test('offers Remove on every file except SKILL.md, and none on a folder row', () => {
    renderPanel();

    // notes.txt and build.py
    expect(screen.getAllByRole('button', { name: SkillExplorerI18nKey.RemoveEntry })).toHaveLength(2);
    expect(
      within(screen.getByRole('button', { name: 'scripts' }).closest('li') as HTMLElement).getAllByRole('button', {
        name: SkillExplorerI18nKey.RemoveEntry,
      }),
    ).toHaveLength(1);
  });

  test('removes a file with its path and kind', async () => {
    const user = userEvent.setup();
    const { onRemove, onSelect } = renderPanel({ filePaths: ['SKILL.md', 'notes.txt'] });

    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.RemoveEntry }));

    expect(onRemove).toHaveBeenCalledWith('notes.txt', SkillEntryKind.File);
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('shows a temporary folder in the tree', () => {
    renderPanel({ draftFolders: ['docs'] });

    expect(screen.getByRole('button', { name: 'docs' })).toBeTruthy();
  });

  test('gives a folder its own menu, and a file none', () => {
    const getFolderMenuItems = vi.fn((folderPath: string): DropdownItem[] => [
      { key: 'add', label: `add-to-${folderPath}`, onClick: vi.fn() },
    ]);
    renderPanel({ getFolderMenuItems });

    expect(screen.getByRole('button', { name: 'scripts:add-to-scripts' })).toBeTruthy();
    expect(getFolderMenuItems).not.toHaveBeenCalledWith('notes.txt');
    expect(screen.queryByRole('button', { name: /notes\.txt:/ })).toBeNull();
  });

  test('runs a folder menu item', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderPanel({ getFolderMenuItems: () => [{ key: 'add', label: 'add', onClick }] });

    await user.click(screen.getByRole('button', { name: 'scripts:add' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  test('hides the add menu and every Remove for a read-only admin', () => {
    renderPanel({ isReadOnly: true, getFolderMenuItems: () => [{ key: 'add', label: 'add', onClick: vi.fn() }] });

    expect(screen.queryByRole('button', { name: 'add-menu' })).toBeNull();
    expect(screen.queryByRole('button', { name: SkillExplorerI18nKey.RemoveEntry })).toBeNull();
    expect(screen.queryByRole('button', { name: 'scripts:add' })).toBeNull();
  });
});
