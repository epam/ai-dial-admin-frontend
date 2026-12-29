import { FileManagerI18nKey } from '@/src/constants/i18n';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { DeploymentType } from '@/src/models/evaluation/deployment';
import { ImportFileType } from '@/src/types/import';
import { ApplicationRoute } from '@/src/types/routes';
import { describe, expect, test } from 'vitest';
import {
  getAgentLinkForConversation,
  getDeleteNotificationContent,
  getEntityForUpdate,
  getExportNotificationContent,
  getGridActionLabels,
  getImportErrorDescription,
  getImportNotificationContent,
  getIsNeedToMove,
  getMoveNotificationContent,
  getParentPathByFullPath,
  getToolbarOptionLabels,
  getTreeActionLabels,
  getVersionsPerName,
} from '../utils';

describe('getToolbarOptionLabels', () => {
  test('AssetsSkills offers Folder and Skill, with no Import option', () => {
    const labels = getToolbarOptionLabels(ApplicationRoute.Skills, false);

    expect(labels).toEqual([
      { key: 'newFolder', label: FileManagerI18nKey.Folder, icon: null },
      { key: 'newItem', label: FileManagerI18nKey.Skill, icon: null },
    ]);
  });

  test('AssetsSkills returns no options for a read-only admin', () => {
    expect(getToolbarOptionLabels(ApplicationRoute.Skills, true)).toEqual([]);
  });
});

describe('getGridActionLabels', () => {
  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    '%s keeps the full public-tree action set',
    (view) => {
      const keys = getGridActionLabels(view, false).map((item) => item.key);

      expect(keys).toContain('move');
      expect(keys).toContain('copy');
      expect(keys).toContain('rename');
      expect(keys).not.toContain('preview');
    },
  );

  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    '%s returns no options for a read-only admin',
    (view) => {
      expect(getGridActionLabels(view, true)).toEqual([]);
    },
  );

  test.each([ApplicationRoute.PlatformModels, ApplicationRoute.PlatformRoles, ApplicationRoute.PlatformKeys])(
    '%s offers nothing here: platform rows are handled by the flat grid',
    (view) => {
      expect(getGridActionLabels(view, false)).toEqual([]);
    },
  );
});

describe('getTreeActionLabels', () => {
  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    '%s keeps folder-tree actions',
    (view) => {
      expect(getTreeActionLabels(false, view).length).toBeGreaterThan(0);
      expect(getTreeActionLabels(false, view).map((item) => item.key)).toContain('copy');
    },
  );
});

// Regression (4.4): conversation rows have no folder concept, so neither the grid row menu nor the
// folder tree may offer a move action for them.
describe('Conversations offers no move action', () => {
  test('getGridActionLabels excludes move for Conversations', () => {
    const keys = getGridActionLabels(ApplicationRoute.Conversations, false).map((item) => item.key);

    expect(keys).toEqual(expect.arrayContaining(['delete', 'openInNewTab']));
    expect(keys).not.toContain('move');
  });

  test('getGridActionLabels returns no options for a read-only admin', () => {
    expect(getGridActionLabels(ApplicationRoute.Conversations, true)).toEqual([]);
  });

  test('getTreeActionLabels excludes move for Conversations, keeping only delete', () => {
    const keys = getTreeActionLabels(false, ApplicationRoute.Conversations).map((item) => item.key);

    expect(keys).toEqual(['delete']);
  });

  test('getTreeActionLabels returns no options for a read-only admin', () => {
    expect(getTreeActionLabels(true, ApplicationRoute.Conversations)).toEqual([]);
  });
});

describe('getVersionsPerName', () => {
  test('Should return correct map', () => {
    const res = getVersionsPerName([
      { name: 'app', version: '1' },
      { name: 'app', version: '2' },
    ] as AssetWithVersion[]);
    expect(res).toEqual({
      app: ['1', '2'],
    });
  });
  test('Should return correct map', () => {
    const res = getVersionsPerName([
      { name: 'app', version: '7' },
      { name: 'app', version: '4' },
      { name: 'toolset', version: '1' },
      { name: 'app', version: '1' },
    ] as AssetWithVersion[]);
    expect(res).toEqual({
      app: ['1', '4', '7'],
      toolset: ['1'],
    });
  });
});

describe('getIsNeedToMove', () => {
  test('getIsNeedToMove returns true if folderId changed', () => {
    const entity = { folderId: '2' } as any;
    const initialEntity = { folderId: '1' } as any;
    expect(getIsNeedToMove(entity, initialEntity)).toBe(true);
  });

  test('getIsNeedToMove returns false if folderId is the same', () => {
    const entity = { folderId: '1' } as any;
    const initialEntity = { folderId: '1' } as any;
    expect(getIsNeedToMove(entity, initialEntity)).toBe(false);
  });

  test('getIsNeedToMove returns true if initialEntity is undefined', () => {
    const entity = { folderId: '1' } as any;
    expect(getIsNeedToMove(entity, undefined)).toBe(true);
  });
});

describe('getEntityForUpdate', () => {
  test('getEntityForUpdate returns entity with folderId from initialEntity', () => {
    const entity = { folderId: '2', name: 'Prompt' } as any;
    const initialEntity = { folderId: '1' } as any;
    const result = getEntityForUpdate(entity, initialEntity);
    expect(result.folderId).toBe('1');
    expect(result.name).toBe('Prompt');
  });

  test('getEntityForUpdate returns entity with folderId undefined if initialEntity is undefined', () => {
    const entity = { folderId: '2', name: 'Prompt' } as any;
    const result = getEntityForUpdate(entity, undefined);
    expect(result.folderId).toBeUndefined();
    expect(result.name).toBe('Prompt');
  });
});

describe('getParentPathByFullPath', () => {
  test('should return empty string if there is no parent path', () => {
    const fullPath = '/';
    const result = getParentPathByFullPath(fullPath);

    expect(result).toBe('/');
  });

  test('should return parent path for file', () => {
    const fullPath = '/parent/child.txt';
    const result = getParentPathByFullPath(fullPath);

    expect(result).toBe('/parent/');
  });

  test('should return parent path for folder', () => {
    const fullPath = '/parent/child/';
    const result = getParentPathByFullPath(fullPath);

    expect(result).toBe('/parent/');
  });
});

describe('getDeleteNotificationContent', () => {
  const mockT = (key: string, options?: Record<string, string | number>) => {
    if (key === FileManagerI18nKey.DeleteSuccessTitle) {
      return `Delete ${options?.item || 'item'} Success`;
    }
    if (key === FileManagerI18nKey.DeleteSuccessDescriptionForMany) {
      return `Successfully deleted ${options?.count} items`;
    }
    if (key === FileManagerI18nKey.DeleteSuccessDescriptionForOne) {
      return `Successfully deleted ${options?.item} ${options?.name}`;
    }
    if (key === FileManagerI18nKey.Files) return 'Files';
    if (key === FileManagerI18nKey.File) return 'File';
    if (key === FileManagerI18nKey.Prompts) return 'Prompts';
    if (key === FileManagerI18nKey.Prompt) return 'Prompt';
    if (key === FileManagerI18nKey.Items) return 'Items';
    if (key === FileManagerI18nKey.Applications) return 'Applications';
    if (key === FileManagerI18nKey.Application) return 'Application';
    if (key === FileManagerI18nKey.Toolsets) return 'Toolsets';
    if (key === FileManagerI18nKey.Toolset) return 'Toolset';
    return key;
  };

  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    'reports the selected complete path and actual row count for %s',
    (view) => {
      const files = ['stable', 'release candidate'].map((version) => ({
        name: 'assistant',
        version,
        path: `public/team/assistant__${version}`,
        folderId: 'public/team/',
      }));
      const single = getDeleteNotificationContent(view, [files[0]] as AssetWithVersion[], mockT);
      expect(single.description).toContain('public/team/assistant__stable');
      const multiple = getDeleteNotificationContent(view, files as AssetWithVersion[], mockT);
      expect(multiple.description).toBe('Successfully deleted 2 items');
    },
  );

  test('should return correct notification for single file delete in Files view', () => {
    const fileNodes = [{ sourceUrl: 'file.txt' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.Files, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete File Success');
    expect(result.description).toContain('file.txt');
  });

  test('should return correct notification for multiple files delete in Files view', () => {
    const fileNodes = [{ sourceUrl: 'file1.txt' }, { sourceUrl: 'file2.txt' }, { sourceUrl: 'file3.txt' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.Files, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Items Success');
    expect(result.description).toContain('3');
  });

  test('should return correct notification for single prompt delete in Prompts view', () => {
    const fileNodes = [{ name: 'My Prompt' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.Prompts, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Prompt Success');
    expect(result.description).toContain('My Prompt');
  });

  test('should return correct notification for multiple prompts delete in Prompts view', () => {
    const fileNodes = [{ name: 'Prompt1' }, { name: 'Prompt2' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.Prompts, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Items Success');
    expect(result.description).toContain('2');
  });

  test('should return correct notification for single application delete in Applications view', () => {
    const fileNodes = [{ name: 'My Application' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsApplications, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Application Success');
    expect(result.description).toContain('My Application');
  });

  test('should return correct notification for multiple applications delete in Applications view', () => {
    const fileNodes = [{ name: 'Application1' }, { name: 'Application2' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsApplications, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Items Success');
    expect(result.description).toContain('2');
  });

  // Regression: a platform-bucket application has no version, so the notification must show the
  // bare name, not a `folderId+name__` path with a dangling separator.
  test('should return the bare name, not a folderId+name__ path, for a platform-bucket application delete', () => {
    const fileNodes = [{ name: 'pl_Ts', folderId: 'platform/' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsApplications, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Application Success');
    expect(result.description).toBe('Successfully deleted Application pl_Ts');
  });

  test('should return correct notification for single toolset delete in Toolsets view', () => {
    const fileNodes = [{ name: 'My Toolset' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsToolsets, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Toolset Success');
    expect(result.description).toContain('My Toolset');
  });

  test('should return correct notification for multiple toolsets delete in Toolsets view', () => {
    const fileNodes = [{ name: 'Toolset1' }, { name: 'Toolset2' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsToolsets, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Items Success');
    expect(result.description).toContain('2');
  });

  // Regression: a platform-bucket toolset has no version, so the notification must show the bare
  // name, not a `folderId+name__` path with a dangling separator (e.g. "platform/pl_Ts__").
  test('should return the bare name, not a folderId+name__ path, for a platform-bucket toolset delete', () => {
    const fileNodes = [{ name: 'pl_Ts', folderId: 'platform/' }] as any[];
    const result = getDeleteNotificationContent(ApplicationRoute.AssetsToolsets, fileNodes, mockT) as {
      title: string;
      description: string;
    };

    expect(result.title).toBe('Delete Toolset Success');
    expect(result.description).toBe('Successfully deleted Toolset pl_Ts');
  });
});

describe('getMoveNotificationContent', () => {
  const mockT = (key: string, options?: Record<string, string | number>) => {
    if (key === FileManagerI18nKey.MoveSuccessTitle) {
      return `Move ${options?.item || 'item'} Success`;
    }
    if (key === FileManagerI18nKey.MoveSuccessDescriptionForMany) {
      return `Successfully moved ${options?.count} items to ${options?.path}`;
    }
    if (key === FileManagerI18nKey.MoveSuccessDescriptionForOne) {
      return `Successfully moved ${options?.item} ${options?.name} to ${options?.path}`;
    }
    if (key === FileManagerI18nKey.Files) return 'Files';
    if (key === FileManagerI18nKey.File) return 'File';
    if (key === FileManagerI18nKey.Prompts) return 'Prompts';
    if (key === FileManagerI18nKey.Prompt) return 'Prompt';
    if (key === FileManagerI18nKey.Items) return 'Items';
    if (key === FileManagerI18nKey.Applications) return 'Applications';
    if (key === FileManagerI18nKey.Application) return 'Application';
    if (key === FileManagerI18nKey.Toolsets) return 'Toolsets';
    if (key === FileManagerI18nKey.Toolset) return 'Toolset';
    return key;
  };

  test('should return correct notification for single file move in Files view', () => {
    const items = [{ sourceUrl: 'file.txt' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.Files,
      items,
      '/destination/',
      '/destination/folder/',
      mockT,
    );

    expect(result.title).toBe('Move File Success');
    expect(result.description).toContain('file.txt');
    expect(result.description).toContain('/destination/');
  });

  test('should return correct notification for multiple files move in Files view', () => {
    const items = [{ sourceUrl: 'file1.txt' }, { sourceUrl: 'file2.txt' }, { sourceUrl: 'file3.txt' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.Files,
      items,
      '/destination/folder/',
      '/destination/',
      mockT,
    );

    expect(result.title).toBe('Move Items Success');
    expect(result.description).toContain('3');
    expect(result.description).toContain('/destination/');
  });

  test('should return correct notification for single prompt move in Prompts view', () => {
    const items = [{ sourceUrl: 'My Prompt' }] as any[];
    const result = getMoveNotificationContent(ApplicationRoute.Prompts, items, '/prompts/', '/prompts/folder/', mockT);

    expect(result.title).toBe('Move Prompt Success');
    expect(result.description).toContain('My Prompt');
    expect(result.description).toContain('/prompts/');
  });

  test('should return correct notification for multiple prompts move in Prompts view', () => {
    const items = [{ sourceUrl: 'Prompt1' }, { sourceUrl: 'Prompt2' }] as any[];
    const result = getMoveNotificationContent(ApplicationRoute.Prompts, items, '/prompts/', '/prompts/folder/', mockT);

    expect(result.title).toBe('Move Items Success');
    expect(result.description).toContain('2');
    expect(result.description).toContain('/prompts/folder/');
  });

  test('should return correct notification for single application move in Applications view', () => {
    const items = [{ sourceUrl: 'My Application' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.AssetsApplications,
      items,
      '/applications/',
      '/applications/folder/',
      mockT,
    );

    expect(result.title).toBe('Move Application Success');
    expect(result.description).toContain('My Application');
    expect(result.description).toContain('/applications/');
  });

  test('should return correct notification for multiple applications move in Applications view', () => {
    const items = [{ sourceUrl: 'Application1' }, { sourceUrl: 'Application2' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.AssetsApplications,
      items,
      '/applications/',
      '/applications/folder/',
      mockT,
    );

    expect(result.title).toBe('Move Items Success');
    expect(result.description).toContain('2');
    expect(result.description).toContain('/applications/folder/');
  });

  test('should return correct notification for single toolset move in Toolsets view', () => {
    const items = [{ sourceUrl: 'My Toolset' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.AssetsToolsets,
      items,
      '/toolsets/',
      '/toolsets/folder/',
      mockT,
    );
    expect(result.title).toBe('Move Toolset Success');
    expect(result.description).toContain('My Toolset');
    expect(result.description).toContain('/toolsets/');
  });

  test('should return correct notification for multiple toolsets move in Toolsets view', () => {
    const items = [{ sourceUrl: 'Toolset1' }, { sourceUrl: 'Toolset2' }] as any[];
    const result = getMoveNotificationContent(
      ApplicationRoute.AssetsToolsets,
      items,
      '/toolsets/',
      '/toolsets/folder/',
      mockT,
    );
    expect(result.title).toBe('Move Items Success');
    expect(result.description).toContain('2');
    expect(result.description).toContain('/toolsets/folder/');
  });
});

describe('getExportNotificationContent', () => {
  const mockT = (key: string, options?: Record<string, string | number>) => {
    if (key === FileManagerI18nKey.ExportSuccessTitle) {
      return `Export ${options?.item || 'item'} Success`;
    }
    if (key === FileManagerI18nKey.ExportSuccessDescriptionForMany) {
      return `Successfully exported many ${options?.item || 'items'}`;
    }
    if (key === FileManagerI18nKey.ExportSuccessDescriptionForOne) {
      return `Successfully exported one ${options?.item || 'item'}`;
    }
    if (key === FileManagerI18nKey.Files) return 'Files';
    if (key === FileManagerI18nKey.File) return 'File';
    if (key === FileManagerI18nKey.Prompts) return 'Prompts';
    if (key === FileManagerI18nKey.Prompt) return 'Prompt';
    if (key === FileManagerI18nKey.Items) return 'Items';
    if (key === FileManagerI18nKey.Applications) return 'Applications';
    if (key === FileManagerI18nKey.Application) return 'Application';
    if (key === FileManagerI18nKey.Toolsets) return 'Toolsets';
    if (key === FileManagerI18nKey.Toolset) return 'Toolset';
    return key;
  };

  test('should return correct notification for single file export in Files view', () => {
    const files = [{ nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.Files, files, mockT, ['/folder/file.txt']);

    expect(result.title).toBe('Export File Success');
    expect(result.description).toBe('Successfully exported one File');
  });

  test('should return correct notification for multiple files export in Files view', () => {
    const files = [{ nodeType: 'FILE' }, { nodeType: 'FILE' }, { nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.Files, files, mockT, ['/file1.txt', '/file2.txt']);

    expect(result.title).toBe('Export Files Success');
    expect(result.description).toBe('Successfully exported many items');
  });

  test('should return correct notification for single prompt export in Prompts view', () => {
    const files = [{ nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.Prompts, files, mockT, ['/prompt1']);

    expect(result.title).toBe('Export Prompt Success');
    expect(result.description).toBe('Successfully exported one Prompt');
  });

  test('should return correct notification for multiple prompts export in Prompts view', () => {
    const files = [{ nodeType: 'FILE' }, { nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.Prompts, files, mockT, ['/prompt1', '/prompt2']);

    expect(result.title).toBe('Export Prompts Success');
    expect(result.description).toBe('Successfully exported many items');
  });

  test('should return correct notification for single application export in Applications view', () => {
    const files = [{ nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.AssetsApplications, files, mockT, ['/app1']);

    expect(result.title).toBe('Export Application Success');
    expect(result.description).toBe('Successfully exported one Application');
  });

  test('should return correct notification for multiple applications export in Applications view', () => {
    const files = [{ nodeType: 'FILE' }, { nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.AssetsApplications, files, mockT, ['/app1', '/app2']);

    expect(result.title).toBe('Export Applications Success');
    expect(result.description).toBe('Successfully exported many items');
  });

  test('should return correct notification for single toolset export in Toolsets view', () => {
    const files = [{ nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.AssetsToolsets, files, mockT, ['/toolset1']);

    expect(result.title).toBe('Export Toolset Success');
    expect(result.description).toBe('Successfully exported one Toolset');
  });

  test('should return correct notification for multiple toolsets export in Toolsets view', () => {
    const files = [{ nodeType: 'FILE' }, { nodeType: 'FILE' }] as any[];
    const result = getExportNotificationContent(ApplicationRoute.AssetsToolsets, files, mockT, [
      '/toolset1',
      '/toolset2',
    ]);

    expect(result.title).toBe('Export Toolsets Success');
    expect(result.description).toBe('Successfully exported many items');
  });
});

describe('getImportNotificationContent', () => {
  const mockT = (key: string, options?: Record<string, string | number>) => {
    if (key === FileManagerI18nKey.ImportSuccessTitle) {
      return `Import ${options?.item || 'item'} Success`;
    }
    if (key === FileManagerI18nKey.ImportSuccessDescriptionForArchive) {
      return `Successfully imported archive ${options?.item || 'items'} to ${options?.path}`;
    }
    if (key === FileManagerI18nKey.ImportSuccessDescriptionForMany) {
      return `Successfully imported ${options?.count} ${options?.item || 'items'} to ${options?.path}`;
    }
    if (key === FileManagerI18nKey.ImportSuccessDescriptionForOne) {
      return `Successfully imported one ${options?.item || 'item'} to ${options?.path}`;
    }
    if (key === FileManagerI18nKey.ImportRenamedDescription) return `Renamed: ${options?.list}`;
    if (key === FileManagerI18nKey.ImportErrorTitle) {
      return `Import ${options?.count} ${options?.item} Failed`;
    }
    if (key === FileManagerI18nKey.ImportErrorDescription) {
      return 'Failed to import';
    }
    if (key === FileManagerI18nKey.ImportSkippedTitle) {
      return `Import ${options?.count} ${options?.item} Skipped`;
    }
    if (key === FileManagerI18nKey.ImportSkippedDescription) {
      return `Skipped import of ${options?.list}`;
    }
    if (key === FileManagerI18nKey.Files) return 'Files';
    if (key === FileManagerI18nKey.File) return 'File';
    if (key === FileManagerI18nKey.Prompts) return 'Prompts';
    if (key === FileManagerI18nKey.Prompt) return 'Prompt';
    if (key === FileManagerI18nKey.Items) return 'Items';
    if (key === FileManagerI18nKey.Applications) return 'Applications';
    if (key === FileManagerI18nKey.Application) return 'Application';
    if (key === FileManagerI18nKey.Toolsets) return 'Toolsets';
    if (key === FileManagerI18nKey.Toolset) return 'Toolset';
    return key;
  };

  test('should return correct notification for single file import in Files view', () => {
    const importResults = [{ targetPath: '/dest/file1.txt', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import File Success');
    expect(result.description).toBe('Successfully imported one File to /dest');
  });

  test('should return correct notification for multiple files import in Files view', () => {
    const importResults = [
      { targetPath: '/dest/file1.txt', status: 'success' },
      { targetPath: '/dest/file2.txt', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Files Success');
    expect(result.description).toBe('Successfully imported 2 items to /dest');
  });

  test('should return correct notification for archive import in Files view', () => {
    const importResults = [{ targetPath: '/dest/archive.zip', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.ARCHIVE,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import File Success');
    expect(result.description).toBe('Successfully imported archive Files to /dest');
  });

  test('reports changed archive entry paths in the success notification', () => {
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      [{ sourcePath: 'a;b.txt', targetPath: '/dest/a_b.txt', status: 'success' }],
      ImportFileType.ARCHIVE,
      '/dest',
      mockT,
    );
    expect(result.description).toContain('Renamed: a;b.txt -> /dest/a_b.txt');
  });

  test('should return error notification for failed import in Files view', () => {
    const importResults = [
      { targetPath: '/dest/file1.txt', status: 'failure' },
      { targetPath: '/dest/file2.txt', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import File Success');
    expect(result.description).toBe('Successfully imported one File to /dest');
    expect(result.errorTitle).toBe('Import 1 File Failed');
    expect(result.errorDescription).toBe('Failed to import:\n /dest/file1.txt');
  });

  test('should return no error notification when no item failed', () => {
    const importResults = [{ targetPath: '/dest/file1.txt', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.errorTitle).toBe('');
    expect(result.errorDescription).toBe('');
  });

  test('should return skipped notification for skipped import in Files view', () => {
    const importResults = [
      { targetPath: '/dest/file1.txt', status: 'skipped' },
      { targetPath: '/dest/file2.txt', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.Files,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import File Success');
    expect(result.description).toBe('Successfully imported one File to /dest');
    expect(result.skippedTitle).toBe('Import 1 File Skipped');
    expect(result.skippedDescription).toBe('Skipped import of /dest/file1.txt');
  });

  test('should return correct notification for single prompt import in Prompts view', () => {
    const importResults = [{ targetPath: '/dest/prompt1', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.Prompts,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Prompt Success');
    expect(result.description).toBe('Successfully imported one Prompt to /dest');
  });

  test('should return correct notification for multiple prompts import in Prompts view', () => {
    const importResults = [
      { targetPath: '/dest/prompt1', status: 'success' },
      { targetPath: '/dest/prompt2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.Prompts,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Prompts Success');
    expect(result.description).toBe('Successfully imported 2 items to /dest');
  });

  test('should return correct notification for archive import in Prompts view', () => {
    const importResults = [{ targetPath: '/dest/archive.zip', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.Prompts,
      importResults,
      ImportFileType.ARCHIVE,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Prompt Success');
    expect(result.description).toBe('Successfully imported archive Prompts to /dest');
  });

  test('should return skipped notification for skipped import in Prompts view', () => {
    const importResults = [
      { targetPath: '/dest/prompt1', status: 'skipped' },
      { targetPath: '/dest/prompt2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.Prompts,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Prompt Success');
    expect(result.description).toBe('Successfully imported one Prompt to /dest');
    expect(result.skippedTitle).toBe('Import 1 Prompt Skipped');
    expect(result.skippedDescription).toBe('Skipped import of /dest/prompt1');
  });

  test('should return correct notification for single application import in Applications view', () => {
    const importResults = [{ targetPath: '/dest/app1', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsApplications,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Application Success');
    expect(result.description).toBe('Successfully imported one Application to /dest');
  });

  test('should return correct notification for multiple applications import in Applications view', () => {
    const importResults = [
      { targetPath: '/dest/app1', status: 'success' },
      { targetPath: '/dest/app2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsApplications,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );

    expect(result.title).toBe('Import Applications Success');
    expect(result.description).toBe('Successfully imported 2 items to /dest');
  });

  test('should return correct notification for archive import in Applications view', () => {
    const importResults = [{ targetPath: '/dest/app-archive.zip', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsApplications,
      importResults,
      ImportFileType.ARCHIVE,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Application Success');
    expect(result.description).toBe('Successfully imported archive Applications to /dest');
  });

  test('should return skipped notification for skipped import in Applications view', () => {
    const importResults = [
      { targetPath: '/dest/app1', status: 'skipped' },
      { targetPath: '/dest/app2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsApplications,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Application Success');
    expect(result.description).toBe('Successfully imported one Application to /dest');
    expect(result.skippedTitle).toBe('Import 1 Application Skipped');
    expect(result.skippedDescription).toBe('Skipped import of /dest/app1');
  });

  test('should show import result error details for duplicated applications in JSON import', () => {
    const duplicateError =
      "Duplicated application name '_app' and version '1.0.0' and folder 'public/' appears multiple times in the import file.";
    const importResults = [
      { targetPath: 'public/_app__1.0.0', status: 'failure', error: duplicateError },
      { targetPath: 'public/_app__1.0.0', status: 'failure', error: duplicateError },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsApplications,
      importResults,
      ImportFileType.JSON,
      'public/',
      mockT,
    );

    expect(result.errorTitle).toBe('Import 2 Applications Failed');
    expect(result.errorDescription).toBe(`${duplicateError}:\n public/_app__1.0.0\n public/_app__1.0.0`);
  });

  test('should return correct notification for single toolset import in Toolsets view', () => {
    const importResults = [{ targetPath: '/dest/toolset1', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsToolsets,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Toolset Success');
    expect(result.description).toBe('Successfully imported one Toolset to /dest');
  });

  test('should return correct notification for multiple toolsets import in Toolsets view', () => {
    const importResults = [
      { targetPath: '/dest/toolset1', status: 'success' },
      { targetPath: '/dest/toolset2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsToolsets,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Toolsets Success');
    expect(result.description).toBe('Successfully imported 2 items to /dest');
  });

  test('should return correct notification for archive import in Toolsets view', () => {
    const importResults = [{ targetPath: '/dest/toolset-archive.zip', status: 'success' }];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsToolsets,
      importResults,
      ImportFileType.ARCHIVE,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Toolset Success');
    expect(result.description).toBe('Successfully imported archive Toolsets to /dest');
  });

  test('should return skipped notification for skipped import in Toolsets view', () => {
    const importResults = [
      { targetPath: '/dest/toolset1', status: 'skipped' },
      { targetPath: '/dest/toolset2', status: 'success' },
    ];
    const result = getImportNotificationContent(
      ApplicationRoute.AssetsToolsets,
      importResults,
      ImportFileType.FILES,
      '/dest',
      mockT,
    );
    expect(result.title).toBe('Import Toolset Success');
    expect(result.description).toBe('Successfully imported one Toolset to /dest');
    expect(result.skippedTitle).toBe('Import 1 Toolset Skipped');
    expect(result.skippedDescription).toBe('Skipped import of /dest/toolset1');
  });
});

describe('getAgentLinkForConversation', () => {
  const MODEL = { object: 'model', id: 'gpt-4' } as const;
  const APPLICATION = { object: 'application', id: 'app' } as const;

  test('returns an empty string when the lookup found nothing', () => {
    expect(getAgentLinkForConversation('gpt-4', null, undefined, 'en')).toBe('');
    expect(getAgentLinkForConversation('gpt-4', undefined, undefined, 'en')).toBe('');
  });

  test('returns an empty string without a conversation model id', () => {
    expect(getAgentLinkForConversation(undefined, MODEL, DeploymentType.Model, 'en', ApplicationRoute.Models)).toBe('');
  });

  test('returns an empty model link until the model route is probed', () => {
    expect(getAgentLinkForConversation('gpt-4', MODEL, DeploymentType.Model, 'en')).toBe('');
  });

  test('returns the probed model route', () => {
    expect(getAgentLinkForConversation('gpt-4', MODEL, DeploymentType.Model, 'en', ApplicationRoute.Models)).toBe(
      `/en${ApplicationRoute.Models}/${encodeURIComponent('gpt-4')}`,
    );
    expect(
      getAgentLinkForConversation('msh-responses', MODEL, DeploymentType.Model, 'en', ApplicationRoute.PlatformModels),
    ).toBe(`/en${ApplicationRoute.PlatformModels}/${encodeURIComponent('msh-responses')}`);
  });

  test('returns an Assets Applications link without the prefix for an applications/ id', () => {
    const result = getAgentLinkForConversation(
      'applications/folder/my-app__1.0.0',
      APPLICATION,
      DeploymentType.Application,
      'en',
    );

    expect(result).toBe(
      `/en${ApplicationRoute.AssetsApplications}/${encodeURIComponent('applications/folder/my-app__1.0.0')}?path=${encodeURIComponent('folder/my-app__1.0.0')}`,
    );
  });

  test('returns an empty application link until the application route is probed', () => {
    const deployment = { ...APPLICATION, application: 'my-app', reference: 'other-ref' };

    expect(getAgentLinkForConversation('my-app', deployment, DeploymentType.Application, 'en')).toBe('');
  });

  test('returns an Applications link for an unprefixed id once the probe finds no platform application', () => {
    const deployment = { ...APPLICATION, application: 'my-app', reference: 'other-ref' };

    expect(
      getAgentLinkForConversation(
        'my-app',
        deployment,
        DeploymentType.Application,
        'en',
        undefined,
        ApplicationRoute.Applications,
      ),
    ).toBe(`/en${ApplicationRoute.Applications}/${encodeURIComponent('my-app')}`);
  });

  test('returns a platform application link when the application route is Assets Applications', () => {
    expect(
      getAgentLinkForConversation(
        'world-economy-v2-hybrid',
        APPLICATION,
        DeploymentType.Application,
        'en',
        undefined,
        ApplicationRoute.AssetsApplications,
      ),
    ).toBe(`/en${ApplicationRoute.AssetsApplications}/${encodeURIComponent('world-economy-v2-hybrid')}`);
  });

  test('falls back to the catalog record fields when the object does not map', () => {
    const deployment = { object: 'toolset', id: 'tools', model: 'gpt-4' } as const;

    expect(getAgentLinkForConversation('tools', deployment, undefined, 'en')).toBe(
      `/en${ApplicationRoute.Models}/${encodeURIComponent('gpt-4')}`,
    );
  });

  test('returns an empty string when an unmapped deployment names nothing to link', () => {
    expect(getAgentLinkForConversation('router-1', { object: 'router', id: 'router-1' }, undefined, 'en')).toBe('');
  });

  test('uses the current locale in the path', () => {
    expect(getAgentLinkForConversation('gpt-4', MODEL, DeploymentType.Model, 'fr', ApplicationRoute.Models)).toContain(
      '/fr/',
    );
  });
});

describe.each([ApplicationRoute.Skills, ApplicationRoute.Projects])('%s folder actions', (view) => {
  test('getTreeActionLabels offers add sibling, add child, manage permissions, and delete', () => {
    const keys = getTreeActionLabels(false, view).map((item) => item.key);

    expect(keys).toEqual(
      view === ApplicationRoute.Skills
        ? ['addSibling', 'addChild', 'copy', 'managePermissions', 'delete']
        : ['addSibling', 'addChild', 'managePermissions', 'delete'],
    );
  });

  test('getTreeActionLabels offers neither rename nor move', () => {
    const keys = getTreeActionLabels(false, view).map((item) => item.key);

    expect(keys).not.toContain('rename');
    expect(keys).not.toContain('move');
  });

  test('getTreeActionLabels returns no options for a read-only admin', () => {
    expect(getTreeActionLabels(true, view)).toEqual([]);
  });

  test('getGridActionLabels adds the folder actions to the item actions', () => {
    const keys = getGridActionLabels(view, false).map((item) => item.key);

    expect(keys).toEqual(
      view === ApplicationRoute.Skills
        ? ['addSibling', 'addChild', 'copy', 'managePermissions', 'delete', 'openInNewTab']
        : ['addSibling', 'addChild', 'managePermissions', 'delete', 'openInNewTab'],
    );
  });

  test('getGridActionLabels returns no options for a read-only admin', () => {
    expect(getGridActionLabels(view, true)).toEqual([]);
  });
});

describe('getImportErrorDescription', () => {
  const t = (key: string) => key;
  const SECRET_REQUIRED = "Field 'CLIENT_SECRET' is required for OAUTH authentication.";
  const SECRET_SHORT = "Field 'CLIENT_SECRET' must be at least 8 characters long";
  const GENERIC_HEADER = `${FileManagerI18nKey.ImportErrorDescription}:`;

  test('groups paths under each distinct reason, in first-seen order', () => {
    const failed = [
      { targetPath: 'public/a__1.0.0', status: 'failure', error: SECRET_REQUIRED },
      { targetPath: 'public/b__1.0.0', status: 'failure', error: SECRET_SHORT },
      { targetPath: 'public/c__1.0.0', status: 'failure', error: SECRET_REQUIRED },
    ];

    expect(getImportErrorDescription(failed, t)).toBe(
      [`${SECRET_REQUIRED}:`, ' public/a__1.0.0', ' public/c__1.0.0', `${SECRET_SHORT}:`, ' public/b__1.0.0'].join(
        '\n',
      ),
    );
  });

  test('shows a reason once and keeps every path when all items share it', () => {
    const failed = [
      { targetPath: '/dest/1.txt', status: 'failure', error: 'File too large' },
      { targetPath: '/dest/2.txt', status: 'failure', error: 'File too large' },
    ];

    expect(getImportErrorDescription(failed, t)).toBe(['File too large:', ' /dest/1.txt', ' /dest/2.txt'].join('\n'));
  });

  test('lists items without a reason under the generic header', () => {
    const failed = [
      { targetPath: 'public/a', status: 'failure' },
      { targetPath: 'public/b', status: 'failure', error: '   ' },
    ];

    expect(getImportErrorDescription(failed, t)).toBe([GENERIC_HEADER, ' public/a', ' public/b'].join('\n'));
  });

  test('puts the no-reason group last, even when such an item fails first', () => {
    const failed = [
      { targetPath: 'public/a', status: 'failure' },
      { targetPath: 'public/b', status: 'failure', error: SECRET_SHORT },
    ];

    expect(getImportErrorDescription(failed, t)).toBe(
      [`${SECRET_SHORT}:`, ' public/b', GENERIC_HEADER, ' public/a'].join('\n'),
    );
  });
});
