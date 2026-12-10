import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { SkillEntryKind } from '../models';
import SkillFolderListing from '../SkillFolderListing';

const ENTRIES = [
  { path: 'scripts/lib', name: 'lib', kind: SkillEntryKind.Folder, childCount: 3 },
  { path: 'scripts/build.py', name: 'build.py', kind: SkillEntryKind.File },
];

const renderListing = (props: Partial<Parameters<typeof SkillFolderListing>[0]> = {}) => {
  const onOpen = vi.fn();
  render(<SkillFolderListing folderPath="scripts" entries={ENTRIES} onOpen={onOpen} {...props} />);
  return onOpen;
};

describe('SkillFolderListing', () => {
  test('lists the folder entries', () => {
    renderListing();

    const list = screen.getByRole('list', { name: SkillExplorerI18nKey.FolderListingAriaLabel });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /lib/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /build\.py/ })).toBeTruthy();
  });

  test('shows how many items a subfolder holds, and nothing for a file', () => {
    renderListing();

    expect(screen.getAllByText(SkillExplorerI18nKey.ItemCount)).toHaveLength(1);
  });

  test('opens an entry with its path when it is activated', async () => {
    const user = userEvent.setup();
    const onOpen = renderListing();

    await user.click(screen.getByRole('button', { name: /build\.py/ }));

    expect(onOpen).toHaveBeenCalledWith('scripts/build.py');
  });

  test('shows the path of the folder as a breadcrumb trail that leads back up', async () => {
    const user = userEvent.setup();
    const onOpen = renderListing({ folderPath: 'scripts/lib' });

    expect(screen.getByRole('navigation', { name: SkillExplorerI18nKey.BreadcrumbAriaLabel })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'scripts' }));
    expect(onOpen).toHaveBeenLastCalledWith('scripts');

    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.FilesTitle }));
    expect(onOpen).toHaveBeenLastCalledWith('');
  });

  test('shows the empty-folder message when there are no entries', () => {
    renderListing({ entries: [] });

    expect(screen.getByText(SkillExplorerI18nKey.EmptyFolderTitle)).toBeTruthy();
    expect(screen.getByText(SkillExplorerI18nKey.EmptyFolderDescription)).toBeTruthy();
    expect(screen.queryByRole('list', { name: SkillExplorerI18nKey.FolderListingAriaLabel })).toBeNull();
  });
});
