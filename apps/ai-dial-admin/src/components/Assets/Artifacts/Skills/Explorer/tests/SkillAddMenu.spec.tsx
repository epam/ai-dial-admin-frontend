import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillAddMenu from '../SkillAddMenu';

const renderMenu = () => {
  const handlers = {
    onCreateFolder: vi.fn(),
    onUploadFromDevice: vi.fn(),
    onAddFromDialFiles: vi.fn(),
    onImportArchive: vi.fn(),
  };
  render(<SkillAddMenu {...handlers} />);
  return handlers;
};

describe('SkillAddMenu', () => {
  test('lists create folder, upload from device and add from DIAL files', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));

    expect(await screen.findByRole('menuitem', { name: SkillExplorerI18nKey.CreateFolder })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.UploadFromDevice })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.AddFromDialFiles })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: SkillExplorerI18nKey.ImportArchive })).toBeTruthy();
  });

  test.each([
    [SkillExplorerI18nKey.CreateFolder, 'onCreateFolder'],
    [SkillExplorerI18nKey.UploadFromDevice, 'onUploadFromDevice'],
    [SkillExplorerI18nKey.AddFromDialFiles, 'onAddFromDialFiles'],
    [SkillExplorerI18nKey.ImportArchive, 'onImportArchive'],
  ] as const)('runs the matching callback for %s', async (label, handler) => {
    const user = userEvent.setup();
    const handlers = renderMenu();

    await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));
    await user.click(await screen.findByRole('menuitem', { name: label }));

    expect(handlers[handler]).toHaveBeenCalledOnce();
  });
});
