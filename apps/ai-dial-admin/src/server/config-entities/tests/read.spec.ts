import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, configFileApi, pluginProvidersApi } from '@/src/app/api/api';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { ConfigEntityOrigin, ConfigFileEntityType, ConfigFileFailureReason } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import * as configEntityRead from '../read';
import { getConfigEntityOptions } from '../read';
import { readPluginOptions } from '../read-plugin-options';

vi.mock('@/src/app/api/api');

describe('readPluginOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pluginProvidersApi.list).mockReset().mockResolvedValue({ success: true, response: [] });
    vi.mocked(assetApi.getContent).mockReset().mockResolvedValue(null);
    vi.mocked(configFileApi.getEntity)
      .mockReset()
      .mockResolvedValue({
        success: false,
        failure: { reason: ConfigFileFailureReason.RequestFailed },
      });
  });

  test('resolves paginated winning instances from their own source with caller credentials', async () => {
    vi.mocked(assetApi.getMetadata)
      .mockResolvedValueOnce({ items: [{ name: 'shared' }, { name: 'first' }], nextToken: 'page-2' } as never)
      .mockResolvedValueOnce({ items: [{ name: 'second' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['shared', 'file', 'file'] });
    vi.mocked(pluginProvidersApi.list).mockResolvedValue({
      success: true,
      response: [
        { id: 'platform-provider', targets: ['model'] },
        { id: 'empty', targets: [] },
      ],
    });
    vi.mocked(assetApi.getContent).mockImplementation(async (_token, _type, name) => {
      if (name === 'shared') return { pluginId: 'platform-provider' };
      if (name === 'first') return { pluginId: 'empty' };
      return { pluginId: 'missing' };
    });
    vi.mocked(configFileApi.getEntity).mockResolvedValue({ success: true, data: { pluginId: 'empty' } });

    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
      options: ['shared', 'first', 'second', 'file'],
      targetsByName: { shared: ['model'], first: [], second: null, file: [] },
    });
    expect(assetApi.getMetadata).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, '', {
      recursive: false,
      nextToken: 'page-2',
    });
    expect(configFileApi.listNames).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins);
    expect(pluginProvidersApi.list).toHaveBeenCalledWith(TOKEN_MOCK);
    expect(assetApi.getContent).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PLUGIN, 'shared');
    expect(configFileApi.getEntity).toHaveBeenCalledOnce();
    expect(configFileApi.getEntity).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins, 'file');
  });

  test('returns a successful empty list when both sources are empty', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: [] });
    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({ options: [], targetsByName: {} });
  });

  test('returns file names with a partial warning when Platform listing fails', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue(null);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['file'] });
    vi.mocked(configFileApi.getEntity).mockResolvedValue({ success: true, data: { pluginId: 'p' } });
    vi.mocked(pluginProvidersApi.list).mockResolvedValue({
      success: true,
      response: [{ id: 'p', targets: ['model'] }],
    });
    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
      options: ['file'],
      targetsByName: { file: null },
      error: EntitiesI18nKey.OptionListPartial,
    });
  });

  test('returns Platform names with a partial warning when the file listing fails', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'platform' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({
      success: false,
      failure: { reason: ConfigFileFailureReason.RequestFailed },
    });
    vi.mocked(assetApi.getContent).mockResolvedValue({ pluginId: 'p' });
    vi.mocked(pluginProvidersApi.list).mockResolvedValue({
      success: true,
      response: [{ id: 'p', targets: ['router'] }],
    });
    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
      options: ['platform'],
      targetsByName: { platform: ['router'] },
      error: EntitiesI18nKey.OptionListPartial,
    });
  });

  test('keeps failed and malformed instance reads unknown without losing other options', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({
      items: [{ name: 'ok' }, { name: 'missing-id' }, { name: 'failed' }, { name: 'thrown' }],
    } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['bad-file'] });
    vi.mocked(pluginProvidersApi.list).mockResolvedValue({
      success: true,
      response: [{ id: 'p', targets: ['router'] }],
    });
    vi.mocked(assetApi.getContent).mockImplementation(async (_token, _type, name) => {
      if (name === 'ok') return { pluginId: 'p' };
      if (name === 'missing-id') return {};
      if (name === 'thrown') throw new Error('unavailable');
      return null;
    });
    vi.mocked(configFileApi.getEntity).mockRejectedValue(new Error('unavailable'));
    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
      options: ['ok', 'missing-id', 'failed', 'thrown', 'bad-file'],
      targetsByName: { ok: ['router'], 'missing-id': null, failed: null, thrown: null, 'bad-file': null },
    });
  });

  test.each(['failure', 'throw', 'malformed'])(
    'keeps compatibility unknown when provider discovery returns %s',
    async (mode) => {
      vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'one' }] } as never);
      vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: [] });
      vi.mocked(assetApi.getContent).mockResolvedValue({ pluginId: 'p' });
      if (mode === 'failure') vi.mocked(pluginProvidersApi.list).mockResolvedValue({ success: false });
      if (mode === 'throw') vi.mocked(pluginProvidersApi.list).mockRejectedValue(new Error('unavailable'));
      if (mode === 'malformed')
        vi.mocked(pluginProvidersApi.list).mockResolvedValue({
          success: true,
          response: [{ id: 'p', targets: null }],
        } as never);
      expect(await readPluginOptions(TOKEN_MOCK)).toEqual({ options: ['one'], targetsByName: { one: null } });
    },
  );

  test('bounds concurrent instance reads', async () => {
    const names = Array.from({ length: 25 }, (_, index) => `plugin-${index}`);
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: names.map((name) => ({ name })) } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: [] });
    let active = 0;
    let maximum = 0;
    vi.mocked(assetApi.getContent).mockImplementation(async () => {
      active++;
      maximum = Math.max(maximum, active);
      await Promise.resolve();
      active--;
      return { pluginId: 'missing' };
    });
    const result = await readPluginOptions(TOKEN_MOCK);
    expect(result.options).toEqual(names);
    expect(assetApi.getContent).toHaveBeenCalledTimes(names.length);
    expect(maximum).toBeGreaterThan(1);
    expect(maximum).toBeLessThanOrEqual(8);
  });

  test('returns an unavailable warning when both sources fail', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue(null);
    vi.mocked(configFileApi.listNames).mockResolvedValue({
      success: false,
      failure: { reason: ConfigFileFailureReason.RequestFailed, errorMessage: 'Forbidden' },
    });
    expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
      options: [],
      targetsByName: {},
      error: EntitiesI18nKey.OptionListUnavailable,
    });
  });

  test('returns an unavailable warning on an unexpected reader exception', async () => {
    const reader = vi.spyOn(configEntityRead, 'getConfigEntityOptions').mockRejectedValueOnce(new Error('unexpected'));
    try {
      expect(await readPluginOptions(TOKEN_MOCK)).toEqual({
        options: [],
        targetsByName: {},
        error: EntitiesI18nKey.OptionListUnavailable,
      });
      expect(reader).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins);
    } finally {
      reader.mockRestore();
    }
  });
});

describe('getConfigEntityOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('DIAL_ADMIN_API_URL', undefined);
  });

  test('includes config-file options when the admin backend URL is unset', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'api-role' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['config-role'] });

    const result = await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Roles);

    expect(configFileApi.listNames).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Roles);
    expect(result).toEqual({
      success: true,
      data: {
        options: [
          { name: 'api-role', origin: ConfigEntityOrigin.Api },
          { name: 'config-role', origin: ConfigEntityOrigin.ConfigFile },
        ],
        failures: [],
      },
    });
  });

  test('reads the platform model population before merging it with config-file models', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'api-model' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['config-model'] });

    const result = await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Models);

    expect(assetApi.getMetadata).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.MODEL, '', {
      recursive: false,
      nextToken: undefined,
    });
    expect(result).toEqual({
      success: true,
      data: {
        options: [
          { name: 'api-model', origin: ConfigEntityOrigin.Api },
          { name: 'config-model', origin: ConfigEntityOrigin.ConfigFile },
        ],
        failures: [],
      },
    });
  });

  test('reads every plugin metadata page and merges duplicate names with Platform precedence', async () => {
    vi.mocked(assetApi.getMetadata)
      .mockResolvedValueOnce({ items: [{ name: 'shared' }, { name: 'first' }], nextToken: 'page-2' } as never)
      .mockResolvedValueOnce({ items: [{ name: 'second' }, { name: 'shared' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['shared', 'file', 'file'] });

    const result = await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Plugins);

    expect(assetApi.getMetadata).toHaveBeenCalledTimes(2);
    expect(assetApi.getMetadata).toHaveBeenNthCalledWith(1, TOKEN_MOCK, ResourceType.PLUGIN, '', {
      recursive: false,
      nextToken: undefined,
    });
    expect(assetApi.getMetadata).toHaveBeenNthCalledWith(2, TOKEN_MOCK, ResourceType.PLUGIN, '', {
      recursive: false,
      nextToken: 'page-2',
    });
    expect(configFileApi.listNames).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Plugins);
    expect(assetApi.list).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: true,
      data: {
        options: [
          { name: 'shared', origin: ConfigEntityOrigin.Api },
          { name: 'first', origin: ConfigEntityOrigin.Api },
          { name: 'second', origin: ConfigEntityOrigin.Api },
          { name: 'file', origin: ConfigEntityOrigin.ConfigFile },
        ],
        failures: [],
      },
    });
  });

  test('returns a successful empty plugin list when both sources are empty', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: [] });

    expect(await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Plugins)).toEqual({
      success: true,
      data: { options: [], failures: [] },
    });
  });

  test('reports a failed later plugin metadata page and retains config-file options', async () => {
    vi.mocked(assetApi.getMetadata)
      .mockResolvedValueOnce({ items: [{ name: 'incomplete' }], nextToken: 'page-2' } as never)
      .mockResolvedValueOnce(null);
    vi.mocked(configFileApi.listNames).mockResolvedValue({ success: true, data: ['file'] });

    expect(await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Plugins)).toEqual({
      success: true,
      data: {
        options: [{ name: 'file', origin: ConfigEntityOrigin.ConfigFile }],
        failures: [
          {
            reason: ConfigFileFailureReason.RequestFailed,
            errorMessage: 'Metadata listing for "plugins" could not be read from DIAL Core',
          },
        ],
      },
    });
    expect(assetApi.list).not.toHaveBeenCalled();
  });

  test('retains plugin metadata when config-file access is denied', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'platform' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({
      success: false,
      failure: { reason: ConfigFileFailureReason.RequestFailed, status: 403, errorMessage: 'Forbidden' },
    });

    expect(await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Plugins)).toEqual({
      success: true,
      data: {
        options: [{ name: 'platform', origin: ConfigEntityOrigin.Api }],
        failures: [{ reason: ConfigFileFailureReason.RequestFailed, status: 403, errorMessage: 'Forbidden' }],
      },
    });
  });

  test('reports both failures when neither plugin source can be read', async () => {
    vi.mocked(assetApi.getMetadata).mockRejectedValue(new Error('metadata unavailable'));
    vi.mocked(configFileApi.listNames).mockRejectedValue(new Error('file unavailable'));

    expect(await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Plugins)).toEqual({
      success: false,
      failure: {
        reason: ConfigFileFailureReason.RequestFailed,
        errorMessage: 'metadata unavailable; file unavailable',
      },
    });
  });

  test('reports a config-file failure while retaining API-written options without the admin backend URL', async () => {
    vi.mocked(assetApi.getMetadata).mockResolvedValue({ items: [{ name: 'api-role' }] } as never);
    vi.mocked(configFileApi.listNames).mockResolvedValue({
      success: false,
      failure: { reason: ConfigFileFailureReason.RequestFailed, errorMessage: 'Core unavailable' },
    });

    const result = await getConfigEntityOptions(TOKEN_MOCK, ConfigFileEntityType.Roles);

    expect(configFileApi.listNames).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Roles);
    expect(result).toEqual({
      success: true,
      data: {
        options: [{ name: 'api-role', origin: ConfigEntityOrigin.Api }],
        failures: [{ reason: ConfigFileFailureReason.RequestFailed, errorMessage: 'Core unavailable' }],
      },
    });
  });
});
