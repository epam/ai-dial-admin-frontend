import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, coreOrgUnitsApi, filesCoreApi } from '@/src/app/api/api';
import { OrgUnitSubject, OrgUnitSubjectFunction } from '@/src/models/dial/org-unit';
import * as foldersCore from '@/src/server/folders/folders-core';
import { ConflictResolutionPolicy } from '@/src/types/import';
import { ResourceType } from '@/src/types/resource-type';
import { ApplicationRoute } from '@/src/types/routes';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { RESPONSE_MOCK, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  addOrgUnitAssignment,
  changeFolder,
  copyFolderItems,
  createFolderWithFiles,
  createOrgUnit,
  deleteOrgUnit,
  getOrgUnitAssignments,
  getOrgUnitRoles,
  getOrgUnits,
  getFolders,
  getRules,
  removeFolder,
  removeOrgUnitAssignment,
  renameOrgUnit,
  removeSkillFolder,
  updateRules,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/folders/folders-core');

describe('Folders storage :: server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getUserToken as any).mockResolvedValue(TOKEN_MOCK);
    (getIsEnableAuthToggle as any).mockReturnValue(true);
  });

  test('copies files and folders with overwrite using the authenticated token', async () => {
    vi.mocked(assetApi.copy).mockResolvedValue({ success: true });
    vi.mocked(foldersCore.copyFolderCore).mockResolvedValue({ success: true });
    const items = [
      { sourcePath: 'public/a', destinationPath: 'public/other/a', isFolder: false },
      { sourcePath: 'public/folder', destinationPath: 'public/other/folder', isFolder: true },
    ];

    expect(await copyFolderItems(ResourceType.PROMPT, items)).toEqual([{ success: true }, { success: true }]);
    expect(assetApi.copy).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROMPT, 'public/a', 'public/other/a', true);
    expect(foldersCore.copyFolderCore).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROMPT,
      'public/folder',
      'public/other/folder',
    );
  });

  test('rejects unsupported copy resource types', async () => {
    expect(await copyFolderItems(ResourceType.MODEL, [])).toMatchObject([{ success: false }]);
    expect(assetApi.copy).not.toHaveBeenCalled();
  });

  test('copies a skill as a whole resource into a unit', async () => {
    vi.mocked(assetApi.copy).mockResolvedValueOnce({ success: true });
    expect(
      await copyFolderItems(ResourceType.SKILL, [
        { sourcePath: 'public/source/skill', destinationPath: 'public/unit/skill', isFolder: false },
      ]),
    ).toEqual([{ success: true }]);
    expect(assetApi.copy).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.SKILL,
      'public/source/skill',
      'public/unit/skill',
      true,
    );
  });

  test("getFolders returns the merged tree's top-level items", async () => {
    (foldersCore.getFoldersCore as any).mockResolvedValue({ name: 'public', items: [{ name: 'sub' }] });

    const result = await getFolders('public/');

    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.getFoldersCore).toHaveBeenCalledWith(TOKEN_MOCK, 'public/');
    expect(result).toEqual([{ name: 'sub' }]);
  });

  test('getFolders returns an empty array when there is no merged tree', async () => {
    (foldersCore.getFoldersCore as any).mockResolvedValue(null);

    const result = await getFolders('public/missing/');

    expect(result).toEqual([]);
  });

  test('Should call getRules action', async () => {
    (foldersCore.getRulesCore as any).mockResolvedValue(RESPONSE_MOCK);
    const result = await getRules('path');
    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.getRulesCore).toHaveBeenCalledWith(TOKEN_MOCK, 'path');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call updateRules action', async () => {
    (foldersCore.updateRulesCore as any).mockResolvedValue(RESPONSE_MOCK);
    const result = await updateRules('folder', []);
    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.updateRulesCore).toHaveBeenCalledWith(TOKEN_MOCK, 'folder', []);
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call removeFolder action (unpublish), scoped to the single supplied resource type', async () => {
    (foldersCore.removeFolderCore as any).mockResolvedValue(RESPONSE_MOCK);
    const result = await removeFolder('path', ResourceType.PROMPT);
    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.removeFolderCore).toHaveBeenCalledWith(TOKEN_MOCK, 'path', [ResourceType.PROMPT]);
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call removeSkillFolder action, delegating to removeSkillFolderCore', async () => {
    (foldersCore.removeSkillFolderCore as any).mockResolvedValue(RESPONSE_MOCK);
    const result = await removeSkillFolder('public/archive/');
    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.removeSkillFolderCore).toHaveBeenCalledWith(TOKEN_MOCK, 'public/archive/');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call changeFolder action, scoped to the single supplied resource type', async () => {
    (foldersCore.changeFolderCore as any).mockResolvedValue(RESPONSE_MOCK);
    const overwrite = false;
    const result = await changeFolder('path', 'new', ResourceType.PROMPT, overwrite);
    expect(getUserToken).toHaveBeenCalled();
    expect(foldersCore.changeFolderCore).toHaveBeenCalledWith(
      TOKEN_MOCK,
      'path',
      'new',
      [ResourceType.PROMPT],
      overwrite,
    );
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call createFolderWithFiles action', async () => {
    (filesCoreApi.uploadFile as any).mockResolvedValue(RESPONSE_MOCK);

    const configBlob = new Blob([JSON.stringify({ path: 'public/folder/', conflictResolutionStrategy: 'skip' })], {
      type: 'application/json',
    });
    const file = new File(['1'], '.dial_folder', { type: 'text/plain' });
    const body = new FormData();
    body.append('config', configBlob, 'config.json');
    body.append('files', file);

    const result = await createFolderWithFiles(body, 'type', ApplicationRoute.Files);

    expect(getUserToken).toHaveBeenCalled();
    expect(filesCoreApi.uploadFile).toHaveBeenCalledWith(TOKEN_MOCK, 'public/folder/.dial_folder', file, {
      overwrite: false,
    });
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call createFolderWithFiles action with overwrite when the policy is OVERRIDE', async () => {
    (filesCoreApi.uploadFile as any).mockResolvedValue(RESPONSE_MOCK);

    const configBlob = new Blob(
      [JSON.stringify({ path: 'public/folder/', conflictResolutionStrategy: ConflictResolutionPolicy.OVERRIDE })],
      { type: 'application/json' },
    );
    const file = new File(['1'], '.dial_folder', { type: 'text/plain' });
    const body = new FormData();
    body.append('config', configBlob, 'config.json');
    body.append('files', file);

    await createFolderWithFiles(body);

    expect(filesCoreApi.uploadFile).toHaveBeenCalledWith(TOKEN_MOCK, 'public/folder/.dial_folder', file, {
      overwrite: true,
    });
  });
});

describe('Folders storage :: org unit server actions', () => {
  const subject: OrgUnitSubject = { type: 'claimsPredicate', source: 'sub', function: OrgUnitSubjectFunction.TRUE };

  beforeEach(() => {
    vi.clearAllMocks();
    (getUserToken as any).mockResolvedValue(TOKEN_MOCK);
    (getIsEnableAuthToggle as any).mockReturnValue(true);
  });

  test('forward every call to the units client with the user token', async () => {
    await getOrgUnits();
    await createOrgUnit('public/Acme', { name: 'Risk' });
    await renameOrgUnit('public/Acme', 'Acme Corp');
    await deleteOrgUnit('public/Acme', true);
    await getOrgUnitRoles('public/Acme');
    await getOrgUnitAssignments('public/Acme');
    await addOrgUnitAssignment('public/Acme', { roleName: 'editor', subject });
    await removeOrgUnitAssignment('public/Acme', 'a1');

    expect(coreOrgUnitsApi.listUnits).toHaveBeenCalledWith(TOKEN_MOCK);
    expect(coreOrgUnitsApi.createUnit).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme', { name: 'Risk' });
    expect(coreOrgUnitsApi.renameUnit).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme', 'Acme Corp');
    expect(coreOrgUnitsApi.deleteUnit).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme', true);
    expect(coreOrgUnitsApi.listRoles).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme');
    expect(coreOrgUnitsApi.listAssignments).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme');
    expect(coreOrgUnitsApi.addAssignment).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme', {
      roleName: 'editor',
      subject,
    });
    expect(coreOrgUnitsApi.removeAssignment).toHaveBeenCalledWith(TOKEN_MOCK, 'public/Acme', 'a1');
  });
});
