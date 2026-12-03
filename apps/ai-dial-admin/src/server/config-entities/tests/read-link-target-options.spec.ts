import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi } from '@/src/app/api/api';
import { LinkTargetType } from '@/src/models/dial/resource-dependency';
import { getConfigEntityOptions } from '@/src/server/config-entities/read';
import { ConfigEntityOrigin, ConfigFileEntityType, ConfigFileFailureReason } from '@/src/types/config-file-entity';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { readLinkTargetOptions } from '../read-link-target-options';

vi.mock('@/src/app/api/api');
vi.mock('@/src/server/config-entities/read', () => ({ getConfigEntityOptions: vi.fn() }));

const ok = (...names: string[]) => ({
  success: true as const,
  data: { options: names.map((name) => ({ name, origin: ConfigEntityOrigin.Api })), failures: [] },
});

describe('readLinkTargetOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(assetApi.list).mockResolvedValue([]);
  });

  test('reads each type from Core and sorts by name', async () => {
    vi.mocked(getConfigEntityOptions).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Models ? ok('b-model', 'a-model') : ok(),
    );

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.options[LinkTargetType.Model]).toEqual([{ name: 'a-model' }, { name: 'b-model' }]);
    expect(result.options[LinkTargetType.Router]).toEqual([]);
    expect(result.unavailable).toEqual([]);
  });

  test('appends stored aliases, marked public, after the platform ones', async () => {
    vi.mocked(getConfigEntityOptions).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Aliases ? ok('platform-alias') : ok(),
    );
    vi.mocked(assetApi.list).mockResolvedValue([{ name: 'team-alias' }] as never);

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.options[LinkTargetType.Alias]).toEqual([
      { name: 'platform-alias' },
      { name: 'team-alias', isPublic: true },
    ]);
  });

  test('reports a type whose read failed and keeps the others', async () => {
    vi.mocked(getConfigEntityOptions).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Routers
        ? { success: false as const, failure: { reason: ConfigFileFailureReason.RequestFailed } }
        : ok('x'),
    );

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Router]);
    expect(result.options[LinkTargetType.Router]).toEqual([]);
    expect(result.options[LinkTargetType.Model]).toEqual([{ name: 'x' }]);
  });

  test('reports aliases once when both the platform and stored reads fail', async () => {
    vi.mocked(getConfigEntityOptions).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Aliases ? Promise.reject(new Error('boom')) : ok(),
    );
    vi.mocked(assetApi.list).mockRejectedValue(new Error('boom'));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Alias]);
  });

  test('reports aliases when only the stored read fails, keeping platform aliases', async () => {
    vi.mocked(getConfigEntityOptions).mockImplementation(async (_token, type) =>
      type === ConfigFileEntityType.Aliases ? ok('platform-alias') : ok(),
    );
    vi.mocked(assetApi.list).mockRejectedValue(new Error('boom'));

    const result = await readLinkTargetOptions(TOKEN_MOCK);

    expect(result.unavailable).toEqual([LinkTargetType.Alias]);
    expect(result.options[LinkTargetType.Alias]).toEqual([{ name: 'platform-alias' }]);
  });
});
