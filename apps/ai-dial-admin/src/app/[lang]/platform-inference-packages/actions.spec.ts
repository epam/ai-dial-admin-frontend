import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi } from '@/src/app/api/api';
import { findPoliciesReferencingPackages } from '@/src/server/packages/referencing-policies';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { RESPONSE_MOCK, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  bulkDeletePackages,
  createPackage,
  getPackage,
  getPackages,
  getPoliciesReferencingPackages,
  removePackage,
  updatePackage,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/assets/bulk-delete');
vi.mock('@/src/server/packages/referencing-policies');

describe('Inference packages :: server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(getIsEnableAuthToggle).mockReturnValue(true);
  });

  test('lists packages with the token', async () => {
    vi.mocked(assetApi.list).mockResolvedValue(RESPONSE_MOCK as never);

    const result = await getPackages('platform/');

    expect(assetApi.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PACKAGE, 'platform/');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('reads a package with the etag it was asked for', async () => {
    vi.mocked(assetApi.getMergedWithEtag).mockResolvedValue(RESPONSE_MOCK as never);

    await getPackage('eng', 'etag');

    expect(assetApi.getMergedWithEtag).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PACKAGE, 'eng', 'etag');
  });

  test('creates a package from its name, writing only the fields Core takes', async () => {
    vi.mocked(assetApi.put).mockResolvedValue(RESPONSE_MOCK as never);

    await createPackage({
      name: 'eng',
      deployments: ['weak'],
      description: '',
      _metadata: { name: 'eng', path: 'platform/eng', folderId: 'platform/' },
    });

    expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PACKAGE, 'eng', { deployments: ['weak'] });
  });

  test('updates a package with the loaded etag and no name in the body', async () => {
    vi.mocked(assetApi.put).mockResolvedValue(RESPONSE_MOCK as never);

    await updatePackage({ name: 'eng', deployments: ['weak', 'medium'], description: 'Eng' }, 'etag');

    expect(assetApi.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PACKAGE,
      'eng',
      { deployments: ['weak', 'medium'], description: 'Eng' },
      { etag: 'etag' },
    );
  });

  test("returns a failed write unchanged so Core's message reaches the notification", async () => {
    const failure = { success: false, errorMessage: 'Package is referenced', status: 409 };
    vi.mocked(assetApi.delete).mockResolvedValue(failure as never);

    const result = await removePackage('eng', 'etag');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PACKAGE, 'eng', 'etag');
    expect(result).toBe(failure);
  });

  test('bulk-deletes through the shared helper', async () => {
    vi.mocked(bulkDeleteAssets).mockResolvedValue({ success: true });
    const paths = [{ path: 'a' }, { path: 'b' }];

    await bulkDeletePackages(paths);

    expect(bulkDeleteAssets).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, ResourceType.PACKAGE, paths);
  });

  test('returns the referencing policies as named rows', async () => {
    vi.mocked(findPoliciesReferencingPackages).mockResolvedValue(['team/a', 'team/b']);

    const result = await getPoliciesReferencingPackages(['eng']);

    expect(findPoliciesReferencingPackages).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, ['eng']);
    expect(result).toEqual([{ name: 'team/a' }, { name: 'team/b' }]);
  });
});
