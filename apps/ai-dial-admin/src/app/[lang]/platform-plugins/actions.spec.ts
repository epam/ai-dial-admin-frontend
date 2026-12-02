import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, configFileApi, pluginProvidersApi } from '@/src/app/api/api';
import { DialModelResourceStatus } from '@/src/models/dial/resource';
import { ConfigFileEntityType } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { RESPONSE_MOCK, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  bulkDeletePlugins,
  createPlugin,
  getConfigFilePlugin,
  getConfigFilePlugins,
  getPlugin,
  getPluginProviders,
  getPlugins,
  removePlugin,
  updatePlugin,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');

describe('Assets plugin :: server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(getIsEnableAuthToggle).mockReturnValue(true);
  });

  test('getPluginProviders uses the caller token and preserves the result', async () => {
    const providers = { success: true, response: [{ id: 'forward', targets: ['model'] }] };
    vi.mocked(pluginProvidersApi.list).mockResolvedValue(providers);

    expect(await getPluginProviders()).toBe(providers);
    expect(pluginProvidersApi.list).toHaveBeenCalledWith(TOKEN_MOCK);
  });

  test('getPlugins lists the plugin resources with the token', async () => {
    const listed: Awaited<ReturnType<typeof assetApi.list>> = [];
    vi.mocked(assetApi.list).mockResolvedValue(listed);

    const result = await getPlugins('platform/');

    expect(assetApi.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'platform/');
    expect(result).toBe(listed);
  });

  test('getPlugin reads the merged entity with its etag', async () => {
    const result = { success: true, response: { pluginId: 'forward', settings: { model: 'x' } }, etag: 'etag' };
    vi.mocked(assetApi.getMergedWithEtag).mockResolvedValue(result);

    const read = await getPlugin('my-plugin', 'etag');

    expect(assetApi.getMergedWithEtag).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin', 'etag');
    expect(read).toBe(result);
  });

  test('reads config-file plugin names and one entry by name', async () => {
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['my-plugin'] });
    vi.mocked(configFileApi.getEntity).mockResolvedValue({ success: true, data: { pluginId: 'forward' } });

    const names = await getConfigFilePlugins();
    await getConfigFilePlugin('my-plugin');

    expect(names).toEqual({ success: true, data: ['my-plugin'] });
    expect(configFileApi.listNames).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins);
    expect(configFileApi.getEntity).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins, 'my-plugin');
  });

  test('createPlugin sends only pluginId and settings, with no name, timestamps or _metadata', async () => {
    vi.mocked(assetApi.put).mockResolvedValue(RESPONSE_MOCK);

    const plugin = {
      name: 'my-plugin',
      pluginId: 'forward',
      type: 'legacy',
      description: 'provider description',
      targets: ['model'],
      settingsSchema: { type: 'object' },
      settings: { deployment: 'gpt-4' },
      createdAt: '1',
      updatedAt: '2',
      _metadata: {
        name: 'my-plugin',
        path: 'my-plugin',
        folderId: '',
        status: DialModelResourceStatus.Valid,
      },
    };
    const result = await createPlugin(plugin);

    expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin', {
      pluginId: 'forward',
      settings: { deployment: 'gpt-4' },
    });
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('createPlugin trims the pluginId and defaults settings to an empty object', async () => {
    vi.mocked(assetApi.put).mockResolvedValue(RESPONSE_MOCK);

    await createPlugin({ name: 'my-plugin', pluginId: '  forward  ' });

    expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin', {
      pluginId: 'forward',
      settings: {},
    });
  });

  test('createPlugin propagates a Core rejection unchanged', async () => {
    const rejection = { success: false, errorHeader: 'Unprocessable Entity', errorMessage: 'Unknown plugin type' };
    vi.mocked(assetApi.put).mockResolvedValue(rejection);

    const result = await createPlugin({ name: 'my-plugin', pluginId: 'nope' });

    expect(result).toBe(rejection);
  });

  test('updatePlugin addresses the resource by its metadata name and carries the etag', async () => {
    vi.mocked(assetApi.put).mockResolvedValue(RESPONSE_MOCK);

    const plugin = {
      pluginId: '  forward  ',
      type: 'legacy',
      description: 'ignored',
      _metadata: { name: 'my-plugin', path: 'my-plugin', folderId: '' },
    };
    await updatePlugin(plugin, 'etag');

    expect(assetApi.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PLUGIN,
      'my-plugin',
      { pluginId: 'forward', settings: {} },
      { etag: 'etag' },
    );
  });

  test('removePlugin deletes the resource with its etag', async () => {
    vi.mocked(assetApi.delete).mockResolvedValue(RESPONSE_MOCK);

    const result = await removePlugin('my-plugin', 'etag');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin', 'etag');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('bulkDeletePlugins deletes only plugin resources', async () => {
    vi.mocked(assetApi.delete).mockResolvedValue({ success: true });

    const result = await bulkDeletePlugins([{ path: 'my-plugin' }]);

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin');
    expect(result).toEqual({ success: true });
  });
});
