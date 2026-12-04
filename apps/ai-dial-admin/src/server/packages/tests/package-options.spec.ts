import { describe, expect, test, vi } from 'vitest';

import { DialFileNodeType } from '@/src/models/dial/file';
import { AssetApi } from '@/src/server/core/asset-api';
import { readPackageOptions } from '@/src/server/packages/package-options';

const TOKEN = { accessToken: 't' } as never;
const item = (name: string) => ({ name, path: `platform/${name}`, nodeType: DialFileNodeType.ITEM });

const createApi = (contents: Record<string, object | null | Error>) => {
  const list = vi.fn().mockResolvedValue(Object.keys(contents).map(item));
  const getContent = vi.fn(async (_token: unknown, _type: unknown, path: string) => {
    const content = contents[path.replace('platform/', '')];
    if (content instanceof Error) throw content;
    return content;
  });
  return { api: { list, getContent } as unknown as AssetApi, list };
};

describe('readPackageOptions', () => {
  test('offers each package with its description, sorted by name', async () => {
    const { api } = createApi({ learning: { deployments: ['a'] }, engineering: { description: 'Eng' } });

    expect(await readPackageOptions(api, TOKEN)).toEqual([
      { name: 'engineering', description: 'Eng' },
      { name: 'learning', description: undefined },
    ]);
  });

  test('still offers a package whose content cannot be read', async () => {
    const { api } = createApi({ engineering: new Error('boom') });

    expect(await readPackageOptions(api, TOKEN)).toEqual([{ name: 'engineering', description: undefined }]);
  });

  test('skips folder rows', async () => {
    const { api, list } = createApi({});
    list.mockResolvedValue([{ name: 'dir', path: 'platform/dir/', nodeType: DialFileNodeType.FOLDER }]);

    expect(await readPackageOptions(api, TOKEN)).toEqual([]);
  });

  test('offers nothing when the listing fails', async () => {
    const { api, list } = createApi({});
    list.mockRejectedValue(new Error('down'));

    expect(await readPackageOptions(api, TOKEN)).toEqual([]);
  });
});
