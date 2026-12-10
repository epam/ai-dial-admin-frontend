import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DialFileNodeType } from '@/src/models/dial/file';
import { AssetApi } from '@/src/server/core/asset-api';
import { findPoliciesReferencingPackages } from '@/src/server/packages/referencing-policies';

const TOKEN = { accessToken: 't' } as never;

const folder = { name: 'team', url: 'platform/team/', nodeType: DialFileNodeType.FOLDER };
const node = (items: object[], nextToken?: string) => ({ items, nextToken });
const policyItem = (path: string) => ({ name: path.split('/').pop(), url: path, nodeType: DialFileNodeType.ITEM });

const createApi = (objects: Record<string, string | string[] | undefined>) => {
  const getMetadata = vi.fn().mockResolvedValue(node(Object.keys(objects).map(policyItem)));
  const getContent = vi.fn(async (_token: unknown, _type: unknown, path: string) => ({ object: objects[path] }));
  return { api: { getMetadata, getContent } as unknown as AssetApi, getMetadata, getContent };
};

describe('findPoliciesReferencingPackages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('returns nothing without reading Core when no package is asked about', async () => {
    const { api, getMetadata } = createApi({});

    expect(await findPoliciesReferencingPackages(api, TOKEN, [])).toEqual([]);
    expect(getMetadata).not.toHaveBeenCalled();
  });

  test('lists the policies that name the package, without the bucket prefix', async () => {
    const { api } = createApi({
      'platform/team/a': '@eng',
      'platform/team/b': ['gpt', '@eng'],
      'platform/team/c': '*',
      'platform/team/d': '@other',
    });

    expect(await findPoliciesReferencingPackages(api, TOKEN, ['eng'])).toEqual(['team/a', 'team/b']);
  });

  test('walks the platform bucket recursively', async () => {
    const { api, getMetadata } = createApi({ 'platform/team/a': '@eng' });

    await findPoliciesReferencingPackages(api, TOKEN, ['eng']);

    expect(getMetadata).toHaveBeenCalledWith(
      TOKEN,
      expect.anything(),
      'platform/',
      expect.objectContaining({ recursive: true }),
    );
  });

  test('reads every page of the listing and skips folder rows', async () => {
    const { api, getMetadata, getContent } = createApi({});
    getMetadata
      .mockResolvedValueOnce(node([folder, policyItem('platform/team/a')], 'next'))
      .mockResolvedValueOnce(node([policyItem('platform/team/b')]));
    getContent.mockResolvedValue({ object: '@eng' });

    expect(await findPoliciesReferencingPackages(api, TOKEN, ['eng'])).toEqual(['team/a', 'team/b']);
    expect(getContent).toHaveBeenCalledTimes(2);
  });

  test('reads as no policies when the lookup fails', async () => {
    const { api, getMetadata } = createApi({});
    getMetadata.mockRejectedValue(new Error('down'));

    expect(await findPoliciesReferencingPackages(api, TOKEN, ['eng'])).toEqual([]);
  });
});
