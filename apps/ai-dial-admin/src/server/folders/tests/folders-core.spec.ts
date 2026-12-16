import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, filesCoreApi, projectsCoreApi, publicationsApi, skillsCoreApi } from '@/src/app/api/api';
import { FileManagerI18nKey } from '@/src/constants/i18n';
import { DialFileNodeType } from '@/src/models/dial/file';
import { CoreResourceMetadataNode, ResourceInfo } from '@/src/server/core/asset-metadata';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  changeFolderCore,
  copyFolderCore,
  getFoldersCore,
  getRulesCore,
  removeComplexFolderCore,
  removeFolderCore,
  removeSkillFolderCore,
  updateRulesCore,
} from '../folders-core';
import { ComplexFolderOps } from '../models';

vi.mock('@/src/app/api/api');

const folderNode = (url: string, items: unknown[] = []) => ({ url, nodeType: 'FOLDER', items });
const itemNode = (url: string) => ({ url, nodeType: 'ITEM' });

describe('Server :: Folders :: copyFolderCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assetApi.copy).mockResolvedValue({ success: true });
  });

  test('copies all pages of whole skills while preserving nested paths', async () => {
    vi.mocked(skillsCoreApi.listSkillMetadata)
      .mockResolvedValueOnce({
        ...folderNode('skills/public/src/', [itemNode('skills/public/src/one/')]),
        nextToken: 'next',
      } as CoreResourceMetadataNode)
      .mockResolvedValueOnce(
        folderNode('skills/public/src/', [itemNode('skills/public/src/nested/two/')]) as CoreResourceMetadataNode,
      );
    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.SKILL, 'public/src/', 'public/unit/src/')).toEqual({
      success: true,
    });
    expect(skillsCoreApi.listSkillMetadata).toHaveBeenNthCalledWith(2, TOKEN_MOCK, 'public/src/', {
      recursive: true,
      nextToken: 'next',
    });
    expect(assetApi.copy).toHaveBeenNthCalledWith(
      1,
      TOKEN_MOCK,
      ResourceType.SKILL,
      'public/src/one',
      'public/unit/src/one',
      true,
    );
    expect(assetApi.copy).toHaveBeenNthCalledWith(
      2,
      TOKEN_MOCK,
      ResourceType.SKILL,
      'public/src/nested/two',
      'public/unit/src/nested/two',
      true,
    );
  });

  test('returns a failure after an earlier skill copy succeeds', async () => {
    vi.mocked(skillsCoreApi.listSkillMetadata).mockResolvedValueOnce(
      folderNode('skills/public/src/', [
        itemNode('skills/public/src/one'),
        itemNode('skills/public/src/two'),
      ]) as CoreResourceMetadataNode,
    );
    vi.mocked(assetApi.copy)
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, errorMessage: 'denied' });
    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.SKILL, 'public/src/', 'public/unit/src/')).toMatchObject({
      success: false,
      errorMessage: 'denied',
    });
    expect(assetApi.copy).toHaveBeenCalledTimes(2);
  });

  test('copies paginated resources and nested markers with overwrite', async () => {
    vi.mocked(assetApi.getMetadata)
      .mockResolvedValueOnce({
        ...folderNode('prompts/public/src/', [itemNode('prompts/public/src/.dial_folder')]),
        nextToken: 'next',
      } as CoreResourceMetadataNode)
      .mockResolvedValueOnce(
        folderNode('prompts/public/src/', [itemNode('prompts/public/src/sub/a%20b')]) as CoreResourceMetadataNode,
      );

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toEqual({
      success: true,
    });
    expect(assetApi.copy).toHaveBeenNthCalledWith(
      1,
      TOKEN_MOCK,
      ResourceType.PROMPT,
      'public/src/.dial_folder',
      'public/dest/src/.dial_folder',
      true,
    );
    expect(assetApi.copy).toHaveBeenNthCalledWith(
      2,
      TOKEN_MOCK,
      ResourceType.PROMPT,
      'public/src/sub/a b',
      'public/dest/src/sub/a b',
      true,
    );
  });

  test('does not copy an incomplete listing', async () => {
    vi.mocked(assetApi.getMetadata)
      .mockResolvedValueOnce({
        ...folderNode('prompts/public/src/', [itemNode('prompts/public/src/a')]),
        nextToken: 'next',
      } as CoreResourceMetadataNode)
      .mockResolvedValueOnce(null);

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toMatchObject({
      success: false,
    });
    expect(assetApi.copy).not.toHaveBeenCalled();
  });

  test('reports an empty listing without claiming to copy a folder', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue(
      folderNode('prompts/public/src/', [folderNode('prompts/public/src/empty/')]) as CoreResourceMetadataNode,
    );

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toEqual({
      success: false,
      errorMessage: FileManagerI18nKey.CopyEmptyFolder,
    });
    expect(assetApi.copy).not.toHaveBeenCalled();
  });

  test('returns a localizable error for a failed listing', async () => {
    vi.mocked(assetApi.getMetadata).mockRejectedValue(new Error('internal detail'));

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toEqual({
      success: false,
      errorMessage: FileManagerI18nKey.CopyFailed,
    });
    expect(assetApi.copy).not.toHaveBeenCalled();
  });

  test('validates all listed paths before copying any resources', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue(
      folderNode('prompts/public/src/', [
        itemNode('prompts/public/src/a'),
        itemNode('prompts/public/other/b'),
      ]) as CoreResourceMetadataNode,
    );

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toMatchObject({
      success: false,
    });
    expect(assetApi.copy).not.toHaveBeenCalled();
  });

  test('stops copying after a later resource fails', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue(
      folderNode('prompts/public/src/', [
        itemNode('prompts/public/src/a'),
        itemNode('prompts/public/src/b'),
        itemNode('prompts/public/src/c'),
      ]) as CoreResourceMetadataNode,
    );
    vi.mocked(assetApi.copy)
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, status: 403 });

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.PROMPT, 'public/src/', 'public/dest/src/')).toEqual({
      success: false,
      status: 403,
    });
    expect(assetApi.copy).toHaveBeenCalledTimes(2);
  });

  test('refuses a destination inside the source folder', async () => {
    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.FILE, 'public/src/', 'public/src/sub/')).toMatchObject({
      success: false,
      errorMessage: FileManagerI18nKey.CopyIntoItselfUnavailable,
    });
    expect(filesCoreApi.getFileMetadata).not.toHaveBeenCalled();
  });

  test('propagates a copy failure', async () => {
    vi.mocked(filesCoreApi.getFileMetadata).mockResolvedValue(
      folderNode('files/public/src/', [itemNode('files/public/src/a')]) as never,
    );
    vi.mocked(assetApi.copy).mockResolvedValue({ success: false, status: 403 });

    expect(await copyFolderCore(TOKEN_MOCK, ResourceType.FILE, 'public/src/', 'public/dest/src/')).toEqual({
      success: false,
      status: 403,
    });
  });
});

describe('Server :: Folders :: folders-core :: getFoldersCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('merges folder trees from every type that has this folder', async () => {
    (assetApi.getMetadata as any).mockImplementation((_t: unknown, type: ResourceType) => {
      if (type === ResourceType.PROMPT) return Promise.resolve(folderNode('prompts/public/'));
      if (type === ResourceType.APPLICATION) return Promise.resolve(folderNode('applications/public/'));
      return Promise.resolve(null);
    });
    (filesCoreApi.getFileMetadata as any).mockResolvedValue(null);

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result).toMatchObject({ name: 'public' });
  });

  test('returns null when no type has this folder', async () => {
    (assetApi.getMetadata as any).mockResolvedValue(null);
    (filesCoreApi.getFileMetadata as any).mockResolvedValue(null);

    const result = await getFoldersCore(TOKEN_MOCK, 'public/missing/');

    expect(result).toBeNull();
  });

  test('reads one level only (recursive: false), matching the backend’s real getFolders and the old foldersApi.getFolders result', async () => {
    (assetApi.getMetadata as any).mockImplementation((_t: unknown, type: ResourceType) =>
      type === ResourceType.PROMPT ? Promise.resolve(folderNode('prompts/public/')) : Promise.resolve(null),
    );
    (filesCoreApi.getFileMetadata as any).mockResolvedValue(null);

    await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(assetApi.getMetadata).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROMPT,
      'public/',
      expect.objectContaining({ recursive: false }),
    );
    expect(filesCoreApi.getFileMetadata).toHaveBeenCalledWith(TOKEN_MOCK, 'public/', false, undefined);
  });
});

describe('Server :: Folders :: folders-core :: getFoldersCore :: skill and project folders', () => {
  const complexFolder = (prefix: string, children: { url: string; nodeType: string }[]) => ({
    url: `${prefix}public/`,
    nodeType: 'FOLDER',
    parentPath: null,
    bucket: 'b-1',
    items: children,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    (assetApi.getMetadata as any).mockResolvedValue(null);
    (filesCoreApi.getFileMetadata as any).mockResolvedValue(null);
    (skillsCoreApi.listSkillMetadata as any).mockResolvedValue(null);
    (projectsCoreApi.listProjectMetadata as any).mockResolvedValue(null);
  });

  test('lists a folder that exists only for skills, without the skills themselves', async () => {
    (skillsCoreApi.listSkillMetadata as any).mockResolvedValue(
      complexFolder('skills/', [
        { url: 'skills/public/team/', nodeType: 'FOLDER' },
        { url: 'skills/public/skill-a', nodeType: 'ITEM' },
      ]),
    );

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result?.items?.map((item) => item.name)).toEqual(['team']);
  });

  test('lists a folder that exists only for projects', async () => {
    (projectsCoreApi.listProjectMetadata as any).mockResolvedValue(
      complexFolder('projects/', [{ url: 'projects/public/area/', nodeType: 'FOLDER' }]),
    );

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result?.items?.map((item) => item.name)).toEqual(['area']);
  });

  test('merges a folder shared by skills and another type without an inconsistency error', async () => {
    (assetApi.getMetadata as any).mockImplementation((_t: unknown, type: ResourceType) =>
      type === ResourceType.PROMPT
        ? Promise.resolve({
            url: 'prompts/public/',
            nodeType: 'FOLDER',
            parentPath: null,
            bucket: 'b-1',
            items: [{ url: 'prompts/public/team/', nodeType: 'FOLDER', parentPath: 'public/', bucket: 'b-1' }],
          })
        : Promise.resolve(null),
    );
    (skillsCoreApi.listSkillMetadata as any).mockResolvedValue(
      complexFolder('skills/', [
        { url: 'skills/public/team/', nodeType: 'FOLDER', parentPath: 'public/', bucket: 'b-1' } as any,
      ]),
    );

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result?.items?.map((item) => item.name)).toEqual(['team']);
  });

  test('keeps the other folders when the skill or project listing fails', async () => {
    (assetApi.getMetadata as any).mockImplementation((_t: unknown, type: ResourceType) =>
      type === ResourceType.PROMPT
        ? Promise.resolve({
            url: 'prompts/public/',
            nodeType: 'FOLDER',
            parentPath: null,
            bucket: 'b-1',
            items: [{ url: 'prompts/public/p/', nodeType: 'FOLDER', parentPath: 'public/', bucket: 'b-1' }],
          })
        : Promise.resolve(null),
    );
    (skillsCoreApi.listSkillMetadata as any).mockRejectedValue(new Error('down'));
    (projectsCoreApi.listProjectMetadata as any).mockRejectedValue(new Error('down'));

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result?.items?.map((item) => item.name)).toEqual(['p']);
  });

  test('follows nextToken for the skill listing', async () => {
    (skillsCoreApi.listSkillMetadata as any)
      .mockResolvedValueOnce({
        ...complexFolder('skills/', [{ url: 'skills/public/a/', nodeType: 'FOLDER' }]),
        nextToken: 'n1',
      })
      .mockResolvedValueOnce(complexFolder('skills/', [{ url: 'skills/public/b/', nodeType: 'FOLDER' }]));

    const result = await getFoldersCore(TOKEN_MOCK, 'public/');

    expect(result?.items?.map((item) => item.name)).toEqual(['a', 'b']);
    expect(skillsCoreApi.listSkillMetadata).toHaveBeenLastCalledWith(TOKEN_MOCK, 'public/', { nextToken: 'n1' });
  });
});

describe('Server :: Folders :: folders-core :: getRulesCore / updateRulesCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('getRulesCore unwraps the rules map from ruleList', async () => {
    (publicationsApi.ruleList as any).mockResolvedValue({
      success: true,
      response: { rules: { 'public/': [{ source: 'title', function: 'equal', targets: ['x'] }] } },
    });

    const result = await getRulesCore(TOKEN_MOCK, 'public/');

    expect(result.success).toBe(true);
    expect(result.response).toEqual({ 'public/': [{ source: 'title', function: 'equal', targets: ['x'] }] });
  });

  test('updateRulesCore creates then approves the publication', async () => {
    (publicationsApi.createPublication as any).mockResolvedValue({
      success: true,
      response: { url: 'publications/public/' },
    });
    (publicationsApi.approvePublication as any).mockResolvedValue({ success: true });

    const result = await updateRulesCore(TOKEN_MOCK, 'public/', [
      { source: 'title', function: 'equal', targets: ['x'] },
    ] as any);

    expect(publicationsApi.createPublication).toHaveBeenCalledWith(
      TOKEN_MOCK,
      'public/',
      [],
      [{ source: 'title', function: 'equal', targets: ['x'] }],
    );
    expect(publicationsApi.approvePublication).toHaveBeenCalledWith(TOKEN_MOCK, 'public/');
    expect(result.success).toBe(true);
  });

  test('updateRulesCore stops if create fails, never calling approve', async () => {
    (publicationsApi.createPublication as any).mockResolvedValue({ success: false, errorMessage: 'boom' });

    const result = await updateRulesCore(TOKEN_MOCK, 'public/', []);

    expect(publicationsApi.approvePublication).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });

  test('updateRulesCore encodes a targetFolder containing spaces before creating the publication', async () => {
    (publicationsApi.createPublication as any).mockResolvedValue({
      success: true,
      response: { url: 'publications/public/y%20o2/' },
    });
    (publicationsApi.approvePublication as any).mockResolvedValue({ success: true });

    await updateRulesCore(TOKEN_MOCK, 'public/y o2/', []);

    expect(publicationsApi.createPublication).toHaveBeenCalledWith(TOKEN_MOCK, 'public/y%20o2/', [], []);
  });
});

describe('Server :: Folders :: folders-core :: removeFolderCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('deletes every item under the folder directly for the targeted types only, without a publication', async () => {
    (assetApi.getMetadata as any).mockImplementation((_t: unknown, type: ResourceType) =>
      type === ResourceType.PROMPT
        ? Promise.resolve(
            folderNode('prompts/public/', [itemNode('prompts/public/a__1'), itemNode('prompts/public/sub/b__2')]),
          )
        : Promise.resolve(null),
    );
    (assetApi.delete as any).mockResolvedValue({ success: true });

    const result = await removeFolderCore(TOKEN_MOCK, 'public/', [ResourceType.PROMPT]);

    expect(assetApi.delete).toHaveBeenCalledTimes(2);
    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'public/a__1', '*');
    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'public/sub/b__2', '*');
    expect(assetApi.getMetadata).not.toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.APPLICATION,
      expect.anything(),
      expect.anything(),
    );
    expect(publicationsApi.createPublication).not.toHaveBeenCalled();
    expect(publicationsApi.approvePublication).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });

  test('deletes the hidden .dial_folder marker together with the items', async () => {
    (assetApi.getMetadata as any).mockResolvedValue(
      folderNode('prompts/public/', [itemNode('prompts/public/sub/.dial_folder'), itemNode('prompts/public/a__1')]),
    );
    (assetApi.delete as any).mockResolvedValue({ success: true });

    const result = await removeFolderCore(TOKEN_MOCK, 'public/', [ResourceType.PROMPT]);

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'public/sub/.dial_folder', '*');
    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'public/a__1', '*');
    expect(result.success).toBe(true);
  });

  test('deletes files through the files client', async () => {
    (filesCoreApi.getFileMetadata as any).mockResolvedValue(
      folderNode('files/public/', [itemNode('files/public/doc.txt')]),
    );
    (filesCoreApi.deleteFile as any).mockResolvedValue({ success: true });

    const result = await removeFolderCore(TOKEN_MOCK, 'public/', [ResourceType.FILE]);

    expect(filesCoreApi.deleteFile).toHaveBeenCalledWith(TOKEN_MOCK, 'public/doc.txt', '*');
    expect(assetApi.delete).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });

  test('stops at the first failed delete and returns its error', async () => {
    (assetApi.getMetadata as any).mockResolvedValue(
      folderNode('prompts/public/', [itemNode('prompts/public/a__1'), itemNode('prompts/public/b__1')]),
    );
    (assetApi.delete as any).mockResolvedValue({ success: false, errorMessage: 'boom' });

    const result = await removeFolderCore(TOKEN_MOCK, 'public/', [ResourceType.PROMPT]);

    expect(assetApi.delete).toHaveBeenCalledOnce();
    expect(result).toEqual({ success: false, errorMessage: 'boom' });
  });

  test('succeeds without deleting anything when the folder holds no items', async () => {
    (assetApi.getMetadata as any).mockResolvedValue(null);

    const result = await removeFolderCore(TOKEN_MOCK, 'public/', [ResourceType.PROMPT]);

    expect(assetApi.delete).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });
});

describe('Server :: Folders :: folders-core :: changeFolderCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('rejects the move before mutating anything if the folder is missing for a targeted type', async () => {
    (assetApi.getMetadata as any).mockResolvedValue(null);

    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'new/', [ResourceType.PROMPT]);

    expect(result.success).toBe(false);
    expect(assetApi.move).not.toHaveBeenCalled();
  });

  test('copies rules to the destination path before moving resources', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/old/a__1')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({
      success: true,
      response: { rules: { 'old/': [{ source: 'title', function: 'equal', targets: ['x'] }] } },
    });
    (publicationsApi.createPublication as any).mockResolvedValue({
      success: true,
      response: { url: 'publications/new/' },
    });
    (publicationsApi.approvePublication as any).mockResolvedValue({ success: true });
    (assetApi.move as any).mockResolvedValue({ success: true });

    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'new/', [ResourceType.PROMPT]);

    expect(publicationsApi.createPublication).toHaveBeenCalledWith(
      TOKEN_MOCK,
      'new/',
      [],
      [{ source: 'title', function: 'equal', targets: ['x'] }],
    );
    expect(assetApi.move).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'old/a__1', 'new/a__1', false);
    expect(result.success).toBe(true);
  });

  test('normalizes a destination path without a trailing slash before copying rules', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/old/a__1')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({
      success: true,
      response: { rules: { 'old/': [{ source: 'title', function: 'equal', targets: ['x'] }] } },
    });
    (publicationsApi.createPublication as any).mockResolvedValue({
      success: true,
      response: { url: 'publications/new/' },
    });
    (publicationsApi.approvePublication as any).mockResolvedValue({ success: true });
    (assetApi.move as any).mockResolvedValue({ success: true });

    // Simulate the ui-kit's DialCopiedItem.destinationUrl which has no trailing slash
    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'new', [ResourceType.PROMPT]);

    expect(publicationsApi.createPublication).toHaveBeenCalledWith(
      TOKEN_MOCK,
      'new/',
      [],
      [{ source: 'title', function: 'equal', targets: ['x'] }],
    );
    expect(assetApi.move).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'old/a__1', 'new/a__1', false);
    expect(result.success).toBe(true);
  });

  test('stops at the first per-type move failure without rolling back', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/old/a__1'), itemNode('prompts/old/b__1')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({ success: true, response: { rules: {} } });
    (assetApi.move as any).mockResolvedValueOnce({ success: false, errorMessage: 'conflict' });

    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'new/', [ResourceType.PROMPT]);

    expect(assetApi.move).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(false);
  });

  test('renaming a folder with contents does not glue the folder name onto the contained resource name', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(
              folderNode('applications/als_code_apps/', [itemNode('applications/als_code_apps/als-quickapp20')]),
            )
          : Promise.resolve(folderNode('applications/als_code_apps/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({ success: true, response: { rules: {} } });
    (assetApi.move as any).mockResolvedValue({ success: true });

    const result = await changeFolderCore(TOKEN_MOCK, 'als_code_apps/', 'renamed_apps/', [ResourceType.APPLICATION]);

    expect(assetApi.move).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.APPLICATION,
      'als_code_apps/als-quickapp20',
      'renamed_apps/als-quickapp20',
      false,
    );
    expect(result.success).toBe(true);
  });

  test('computes correct destination paths when oldPath/newPath are passed without a trailing slash', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/old/a__1')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({ success: true, response: { rules: {} } });
    (assetApi.move as any).mockResolvedValue({ success: true });

    const result = await changeFolderCore(TOKEN_MOCK, 'old', 'new', [ResourceType.PROMPT]);

    expect(assetApi.move).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'old/a__1', 'new/a__1', false);
    expect(result.success).toBe(true);
  });

  test('moving a folder represented only by its .dial_folder marker keeps the marker nested under the destination folder', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/old/.dial_folder')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({ success: true, response: { rules: {} } });
    (assetApi.move as any).mockResolvedValue({ success: true });

    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'parent/new/', [ResourceType.PROMPT]);

    expect(assetApi.move).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROMPT,
      'old/.dial_folder',
      'parent/new/.dial_folder',
      false,
    );
    expect(result.success).toBe(true);
  });

  test('fails the move instead of silently misplacing a descendant whose path does not start with oldPath', async () => {
    (assetApi.getMetadata as any).mockImplementation(
      (_t: unknown, _type: unknown, path: string, options: { recursive?: boolean }) =>
        options?.recursive
          ? Promise.resolve(folderNode('prompts/old/', [itemNode('prompts/unrelated/a__1')]))
          : Promise.resolve(folderNode('prompts/old/')),
    );
    (publicationsApi.ruleList as any).mockResolvedValue({ success: true, response: { rules: {} } });

    const result = await changeFolderCore(TOKEN_MOCK, 'old/', 'new/', [ResourceType.PROMPT]);

    expect(assetApi.move).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });
});

describe('Server :: Folders :: folders-core :: removeSkillFolderCore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('deletes every skill, then every nested folder marker deepest-first, then the target folder, all unconditionally', async () => {
    (skillsCoreApi.listSkillMetadata as any).mockImplementation((_t: unknown, path: string) => {
      if (path === 'public/target/') {
        return Promise.resolve({
          items: [
            { url: 'skills/public/target/a', nodeType: 'ITEM' },
            { url: 'skills/public/target/sub', nodeType: 'FOLDER' },
          ],
        });
      }
      if (path === 'public/target/sub/') {
        return Promise.resolve({ items: [{ url: 'skills/public/target/sub/b', nodeType: 'ITEM' }] });
      }
      return Promise.resolve({ items: [] });
    });
    (skillsCoreApi.deleteSkill as any).mockResolvedValue({ success: true });
    (skillsCoreApi.deleteSkillFolder as any).mockResolvedValue({ success: true });

    const result = await removeSkillFolderCore(TOKEN_MOCK, 'public/target/');

    expect(skillsCoreApi.deleteSkill).toHaveBeenCalledWith(TOKEN_MOCK, 'public/target/a', '*');
    expect(skillsCoreApi.deleteSkill).toHaveBeenCalledWith(TOKEN_MOCK, 'public/target/sub/b', '*');
    const folderCallPaths = (skillsCoreApi.deleteSkillFolder as any).mock.calls.map((call: unknown[]) => call[1]);
    // The nested folder keeps the trailing slash `toSkillList` now gives every folder row (matching
    // every other asset type's folder-path convention); `deleteSkillFolder` itself normalizes before
    // building the route, so this doesn't produce a `//` against Core.
    expect(folderCallPaths).toEqual(['public/target/sub/', 'public/target']);
    expect((skillsCoreApi.deleteSkillFolder as any).mock.calls[0][2]).toBe('*');
    expect(result.success).toBe(true);
  });

  test('stops at the first failed delete without attempting further deletes', async () => {
    (skillsCoreApi.listSkillMetadata as any).mockResolvedValue({
      items: [
        { url: 'skills/public/target/a', nodeType: 'ITEM' },
        { url: 'skills/public/target/b', nodeType: 'ITEM' },
      ],
    });
    (skillsCoreApi.deleteSkill as any)
      .mockResolvedValueOnce({ success: false, errorMessage: 'boom' })
      .mockResolvedValueOnce({ success: true });

    const result = await removeSkillFolderCore(TOKEN_MOCK, 'public/target/');

    expect(skillsCoreApi.deleteSkill).toHaveBeenCalledTimes(1);
    expect(skillsCoreApi.deleteSkillFolder).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });

  test('deletes just the target folder when it has no children', async () => {
    (skillsCoreApi.listSkillMetadata as any).mockResolvedValue({ items: [] });
    (skillsCoreApi.deleteSkillFolder as any).mockResolvedValue({ success: true });

    const result = await removeSkillFolderCore(TOKEN_MOCK, 'public/empty/');

    expect(skillsCoreApi.deleteSkill).not.toHaveBeenCalled();
    expect(skillsCoreApi.deleteSkillFolder).toHaveBeenCalledWith(TOKEN_MOCK, 'public/empty', '*');
    expect(result.success).toBe(true);
  });
});

describe('Server :: Folders :: folders-core :: removeComplexFolderCore', () => {
  const makeOps = (listings: Record<string, { url: string; nodeType: string }[]>) => {
    const deleteResource = vi.fn().mockResolvedValue({ success: true });
    const deleteFolder = vi.fn().mockResolvedValue({ success: true });
    const ops: ComplexFolderOps = {
      listMetadata: (_token, path) => Promise.resolve({ items: listings[path] ?? [] } as CoreResourceMetadataNode),
      toList: (node) =>
        ((node as { items?: { url: string; nodeType: string }[] } | null)?.items ?? []).map((item) => ({
          path: item.url.replace(/^projects\//, ''),
          nodeType: item.nodeType === 'FOLDER' ? DialFileNodeType.FOLDER : DialFileNodeType.ITEM,
        })) as ResourceInfo[],
      deleteResource,
      deleteFolder,
    };
    return { ops, deleteResource, deleteFolder };
  };

  test('deletes resources, then nested folders deepest-first, then the target folder', async () => {
    const { ops, deleteResource, deleteFolder } = makeOps({
      'public/t/': [
        { url: 'projects/public/t/a', nodeType: 'ITEM' },
        { url: 'projects/public/t/s', nodeType: 'FOLDER' },
      ],
      'public/t/s/': [
        { url: 'projects/public/t/s/b', nodeType: 'ITEM' },
        { url: 'projects/public/t/s/d', nodeType: 'FOLDER' },
      ],
    });

    const result = await removeComplexFolderCore(ops, TOKEN_MOCK, 'public/t/');

    expect(deleteResource.mock.calls.map((c) => c[1])).toEqual(['public/t/a', 'public/t/s/b']);
    expect(deleteFolder.mock.calls.map((c) => c[1])).toEqual(['public/t/s/d', 'public/t/s', 'public/t']);
    expect(result.success).toBe(true);
  });

  test('stops at the first failure', async () => {
    const { ops, deleteResource, deleteFolder } = makeOps({
      'public/t/': [{ url: 'projects/public/t/a', nodeType: 'ITEM' }],
    });
    deleteResource.mockResolvedValueOnce({ success: false, errorMessage: 'boom' });

    const result = await removeComplexFolderCore(ops, TOKEN_MOCK, 'public/t/');

    expect(result.success).toBe(false);
    expect(deleteFolder).not.toHaveBeenCalled();
  });
});
