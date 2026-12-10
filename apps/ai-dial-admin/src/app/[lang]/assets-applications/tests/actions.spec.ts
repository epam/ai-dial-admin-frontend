import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi } from '@/src/app/api/api';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { readPluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { isFullAdminCaller } from '@/src/server/user-access';
import { DialPlatformApplicationResource } from '@/src/models/dial/resource';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  bulkDeletePlatformApplications,
  createPlatformApplication,
  getPlatformApplication,
  getPlatformApplications,
  getApplicationPluginOptions,
  removePlatformApplication,
  updatePlatformApplication,
} from '../actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/config-entities/read-plugin-options');
vi.mock('@/src/server/user-access');

describe('getApplicationPluginOptions', () => {
  beforeEach(() => {
    vi.mocked(isFullAdminCaller).mockResolvedValue(true);
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(readPluginOptions).mockResolvedValue({ options: ['app'] });
  });

  test('reads plugin options with the caller token', async () => {
    expect(await getApplicationPluginOptions()).toEqual({ options: ['app'] });
    expect(readPluginOptions).toHaveBeenCalledWith(TOKEN_MOCK);
  });

  test('does not request admin-only options for a non-admin caller', async () => {
    vi.mocked(isFullAdminCaller).mockResolvedValue(false);
    expect(await getApplicationPluginOptions()).toEqual({ options: [], error: EntitiesI18nKey.OptionListUnavailable });
    expect(getUserToken).not.toHaveBeenCalled();
    expect(readPluginOptions).not.toHaveBeenCalled();
  });

  test('reports a failure without treating it as a successful empty list', async () => {
    vi.mocked(readPluginOptions).mockRejectedValue(new Error('unavailable'));
    expect(await getApplicationPluginOptions()).toEqual({ options: [], error: EntitiesI18nKey.OptionListUnavailable });
  });
});

describe('Platform application server actions', () => {
  // `path` no longer sits flat on a merged read — the fixture carries it under `_metadata`, the
  // merge layer's graft — hence the double cast for the handful of members these cases care about.
  const platformApp = {
    name: 'my-app',
    folderId: 'platform/',
    endpoint: 'http://mock',
    _metadata: {
      name: 'my-app',
      path: 'platform/my-app',
      folderId: 'platform/',
    },
  } as unknown as DialPlatformApplicationResource;

  beforeEach(() => {
    vi.clearAllMocks();
    (getUserToken as any).mockResolvedValue(TOKEN_MOCK);
    (getIsEnableAuthToggle as any).mockReturnValue(true);
    (assetApi.put as any).mockResolvedValue({ success: true, response: {} });
    (assetApi.delete as any).mockResolvedValue({ success: true });
    (assetApi.list as any).mockResolvedValue([]);
    (assetApi.getMergedWithEtag as any).mockResolvedValue({ success: true, response: platformApp, etag: 'etag-1' });
  });

  test('createPlatformApplication writes to the bare platform-prefixed path, with no version suffix', async () => {
    await createPlatformApplication(platformApp);

    expect(assetApi.put).toHaveBeenCalledOnce();
    const [, type, path] = (assetApi.put as any).mock.calls[0];
    expect(type).toBe(ResourceType.APPLICATION);
    expect(path).toBe('platform/my-app');
    expect(path).not.toContain('__');
  });

  test('updatePlatformApplication writes to the bare platform-prefixed path, with no version suffix', async () => {
    await updatePlatformApplication(platformApp, 'etag-1');

    expect(assetApi.put).toHaveBeenCalledOnce();
    const [, type, path, , options] = (assetApi.put as any).mock.calls[0];
    expect(type).toBe(ResourceType.APPLICATION);
    expect(path).toBe('platform/my-app');
    expect(path).not.toContain('__');
    expect(options).toEqual({ etag: 'etag-1' });
  });

  // ConfigResourceController (the platform bucket's write path) deserializes strictly
  // (FAIL_ON_UNKNOWN_PROPERTIES) — read-only/derived fields the merge reader adds must not round-trip
  // back onto a write, or Core rejects the whole body ("Failed to parse entity").
  test('createPlatformApplication strips read-only/derived fields before writing', async () => {
    // `status`/`validationWarnings`/`author` exist only as `_metadata` grafts on a merged read; the
    // flat `createdAt`/`updatedAt`/`reference` spellings are stripped too, and the exact-body
    // assertions below prove none of them reaches Core.
    const appWithExtras = {
      ...platformApp,
      createdAt: '1',
      updatedAt: '2',
      reference: 'b827783e-d894-467f-b790-d2e900cc8365',
      _metadata: {
        ...platformApp._metadata,
        status: 'valid',
        validationWarnings: [{ field: 'endpoint' }],
        author: 'Yauheni Osipau',
        createdAt: '1',
        updatedAt: '2',
      },
    } as unknown as DialPlatformApplicationResource;

    await createPlatformApplication(appWithExtras);

    const [, , , body] = (assetApi.put as any).mock.calls[0];
    expect(body).not.toHaveProperty('status');
    expect(body).not.toHaveProperty('validationWarnings');
    expect(body).not.toHaveProperty('author');
    expect(body).not.toHaveProperty('createdAt');
    expect(body).not.toHaveProperty('updatedAt');
    expect(body).not.toHaveProperty('reference');
    expect(body).toMatchObject({ name: 'my-app', endpoint: 'http://mock' });
  });

  test('updatePlatformApplication strips read-only/derived fields before writing', async () => {
    // Same shape as the create case above: grafts under `_metadata`, flat `ModifiedEntity` spellings
    // stripped alongside.
    const appWithExtras = {
      ...platformApp,
      createdAt: '1',
      updatedAt: '2',
      reference: 'b827783e-d894-467f-b790-d2e900cc8365',
      _metadata: {
        ...platformApp._metadata,
        status: 'valid',
        validationWarnings: [{ field: 'endpoint' }],
        author: 'Yauheni Osipau',
        createdAt: '1',
        updatedAt: '2',
      },
    } as unknown as DialPlatformApplicationResource;

    await updatePlatformApplication(appWithExtras, 'etag-1');

    const [, , , body] = (assetApi.put as any).mock.calls[0];
    expect(body).not.toHaveProperty('status');
    expect(body).not.toHaveProperty('validationWarnings');
    expect(body).not.toHaveProperty('author');
    expect(body).not.toHaveProperty('createdAt');
    expect(body).not.toHaveProperty('updatedAt');
    expect(body).not.toHaveProperty('reference');
    expect(body).toMatchObject({ name: 'my-app', endpoint: 'http://mock' });
  });

  test.each([
    ['create', (app: any) => createPlatformApplication(app)],
    ['update', (app: any) => updatePlatformApplication(app, 'etag-1')],
  ])('carries catalog_schema_id and catalog_properties through a %s', async (_label, action) => {
    await action({
      ...platformApp,
      catalog_schema_id: 'https://host/agent-card',
      catalog_properties: { tag: 'Featured' },
    });

    const [, , , body] = (assetApi.put as any).mock.calls[0];
    expect(body).toMatchObject({
      catalog_schema_id: 'https://host/agent-card',
      catalog_properties: { tag: 'Featured' },
    });
  });

  test('leaves an application carrying no catalog metadata untouched', async () => {
    await updatePlatformApplication(platformApp, 'etag-1');

    const [, , , body] = (assetApi.put as any).mock.calls[0];
    expect(body).not.toHaveProperty('catalog_schema_id');
    expect(body).not.toHaveProperty('catalog_properties');
  });

  test('getPlatformApplication reads a platform-prefixed path with the caller-supplied etag', async () => {
    await getPlatformApplication('platform/my-app', 'etag-1');

    expect(assetApi.getMergedWithEtag).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.APPLICATION,
      'platform/my-app',
      'etag-1',
    );
  });

  test('getPlatformApplications lists a platform-prefixed path', async () => {
    await getPlatformApplications('platform/');

    expect(assetApi.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.APPLICATION, 'platform/');
  });

  test('removePlatformApplication sends If-Match when a concrete etag is supplied', async () => {
    await removePlatformApplication('platform/my-app', 'etag-1');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.APPLICATION, 'platform/my-app', 'etag-1');
  });

  test('removePlatformApplication sends no conditional header when the etag is omitted', async () => {
    await removePlatformApplication('platform/my-app');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.APPLICATION, 'platform/my-app', undefined);
  });

  test('bulkDeletePlatformApplications deletes every path unconditionally', async () => {
    const paths = [{ path: 'platform/app-1' }, { path: 'platform/app-2' }];

    await bulkDeletePlatformApplications(paths);

    expect(assetApi.delete).toHaveBeenCalledTimes(2);
    paths.forEach(({ path }) => {
      expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.APPLICATION, path);
    });
  });
});
