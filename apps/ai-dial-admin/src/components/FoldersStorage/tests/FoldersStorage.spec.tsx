import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import FoldersStorage from '@/src/components/FoldersStorage/FoldersStorage';
import { FoldersI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import * as RuleFolderContext from '@/src/context/RuleFolderContext';
import { DialFileNodeType } from '@/src/models/dial/file';

describe('FoldersStorage', () => {
  afterEach(() => vi.restoreAllMocks());

  test('uses the shared page and tree presentation without collapse-all', () => {
    const folder = { name: 'Handbook', path: 'public/Handbook/', nodeType: DialFileNodeType.FOLDER };
    vi.spyOn(RuleFolderContext, 'useRuleFolder').mockReturnValue({
      files: [folder],
      currentFolder: folder,
      filePath: folder.path,
      fetchedFoldersData: {},
      fetchedFoldersRule: { [folder.path]: { [folder.path]: [] } },
      expandedFolders: new Set<string>(),
      isLoading: false,
      fetchFiles: vi.fn(),
      fetchRules: vi.fn(),
      fetchFolderHierarchy: vi.fn(),
      toggleFolder: vi.fn(),
      revealFolder: vi.fn(),
      setExpandedFolders: vi.fn(),
    } as unknown as RuleFolderContext.RuleFolderContextType);

    render(<FoldersStorage initialPath={folder.path} />);

    expect(screen.getByRole('heading', { level: 1, name: MenuI18nKey.FoldersStorage })).toBeInTheDocument();
    expect(screen.getByRole('tree', { name: FoldersI18nKey.Folders })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: FoldersI18nKey.CollapseAll })).not.toBeInTheDocument();
  });
});
