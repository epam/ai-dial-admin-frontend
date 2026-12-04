import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, configFileApi } from '@/src/app/api/api';
import { LinkTargetType } from '@/src/models/dial/resource-dependency';
import { ConfigFileEntityType, ConfigFileFailureReason } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { readLinkTargetOptions } from '../read-link-target-options';

vi.mock('@/src/app/api/api');

type Names = Partial<Record<ResourceType, string[]>>;
type FileNames = Partial<Record<ConfigFileEntityType, string[]>>;

const rows = (...names: string[]) => names.map((name) => ({ name })) as never;

const mockPlatform = (stored: Names = {}, file: FileNames = {}) => {
  vi.mocked(assetApi.listStrict).mockImplementation(async (_token, type) => rows(...(stored[type] ?? [])));
  vi.mocked(configFileApi.listNames).mockImplementation(async (_token, type) => ({
    success: true,
    data: file[type] ?? [],
  }));
};

describe('readLinkTargetOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assetApi.list).mockResolvedValue([]);
    mockPlatform();
  });

  test('reads every type from the platform bucket and sorts by name', async () => {
    mockPlatform({
      [ResourceType.MODEL]: ['b-model', 'a-model'],
      [ResourceType.APPLICATION]: ['an-app'],
      [ResourceType.ROUTER]: ['a-router'],
    });

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(assetApi.listStrict).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.APPLICATION, 'platform/');
    expect(result.options[LinkTargetType.Model]).toEqual([{ name: 'a-model' }, { name: 'b-model' }]);
    expect(result.options[LinkTargetType.Application]).toEqual([{ name: 'an-app' }]);
    expect(result.options[LinkTargetType.Router]).toEqual([{ name: 'a-router' }]);
    expect(result.unavailable).toEqual([]);
  });

  test('merges config-file names with the API-written ones', async () => {
    mockPlatform({ [ResourceType.APPLICATION]: ['stored-app'] }, { [ConfigFileEntityType.Applications]: ['file-app'] });

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.options[LinkTargetType.Application]).toEqual([{ name: 'file-app' }, { name: 'stored-app' }]);
  });

  test('appends stored aliases, marked public, after the platform ones', async () => {
    mockPlatform({ [ResourceType.ALIAS]: ['platform-alias'] });
    vi.mocked(assetApi.list).mockResolvedValue(rows('team-alias'));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.options[LinkTargetType.Alias]).toEqual([
      { name: 'platform-alias' },
      { name: 'team-alias', isPublic: true },
    ]);
  });

  test('reports a type whose reads both failed and keeps the others', async () => {
    mockPlatform({ [ResourceType.MODEL]: ['x'] });
    vi.mocked(assetApi.listStrict).mockImplementation(async (_token, type) =>
      type === ResourceType.ROUTER ? null : rows('x'),
    );
    vi.mocked(configFileApi.listNames).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Routers
        ? { success: false, failure: { reason: ConfigFileFailureReason.RequestFailed } }
        : { success: true, data: [] },
    );

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Router]);
    expect(result.options[LinkTargetType.Router]).toEqual([]);
    expect(result.options[LinkTargetType.Model]).toEqual([{ name: 'x' }]);
  });

  test('keeps a type available when only one of its populations fails', async () => {
    vi.mocked(assetApi.listStrict).mockImplementation(async (_token, type) =>
      type === ResourceType.APPLICATION ? null : rows(),
    );
    vi.mocked(configFileApi.listNames).mockImplementation(async (_token, type) => ({
      success: true,
      data: type === ConfigFileEntityType.Applications ? ['file-app'] : [],
    }));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([]);
    expect(result.options[LinkTargetType.Application]).toEqual([{ name: 'file-app' }]);
  });

  test('reports aliases once when both the platform and stored reads fail', async () => {
    vi.mocked(assetApi.listStrict).mockImplementation(async (_token, type) =>
      type === ResourceType.ALIAS ? Promise.reject(new Error('boom')) : rows(),
    );
    vi.mocked(configFileApi.listNames).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Aliases
        ? Promise.reject(new Error('boom'))
        : { success: true, data: [] },
    );
    vi.mocked(assetApi.list).mockRejectedValue(new Error('boom'));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Alias]);
  });

  test('reports aliases when only the stored read fails, keeping platform aliases', async () => {
    mockPlatform({ [ResourceType.ALIAS]: ['platform-alias'] });
    vi.mocked(assetApi.list).mockRejectedValue(new Error('boom'));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Alias]);
    expect(result.options[LinkTargetType.Alias]).toEqual([{ name: 'platform-alias' }]);
  });
});
