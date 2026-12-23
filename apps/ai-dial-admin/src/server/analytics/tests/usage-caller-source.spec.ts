import { beforeEach, describe, expect, test, vi } from 'vitest';

import { analyticsDataApi } from '@/src/app/api/api';
import { USAGE_ENTITY, USAGE_PROJECT_FIELD, USAGE_USER_HASH_FIELD } from '@/src/components/Analytics/Usage/constants';
import { CallerSource } from '@/src/components/Analytics/Usage/models';
import { clearEntitySchemaCache } from '@/src/server/analytics/entity-schema-cache';
import { getCallerSource } from '@/src/server/analytics/usage-caller-source';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/app/api/api');
vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/server/logger', () => ({ errorObjLog: vi.fn(), errorLog: vi.fn() }));

const getEntitySchema = () => analyticsDataApi.getEntitySchema as unknown as ReturnType<typeof vi.fn>;

const schemaWith = (...names: string[]) => ({ success: true, response: { fields: names.map((name) => ({ name })) } });

beforeEach(() => {
  vi.clearAllMocks();
  clearEntitySchemaCache();
  (getIsEnableAuthToggle as unknown as ReturnType<typeof vi.fn>).mockReturnValue(true);
  (getUserToken as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(TOKEN_MOCK);
});

describe('getCallerSource', () => {
  test('counts by the user, or the project of a key call, where the schema serves both', async () => {
    getEntitySchema().mockResolvedValue(schemaWith(USAGE_USER_HASH_FIELD, USAGE_PROJECT_FIELD));

    await expect(getCallerSource()).resolves.toBe(CallerSource.Principal);
  });

  test('counts nothing where the hash is withheld, since projects alone are not callers', async () => {
    getEntitySchema().mockResolvedValue(schemaWith(USAGE_PROJECT_FIELD));

    await expect(getCallerSource()).resolves.toBe(CallerSource.None);
  });

  test('counts by the hash where the project is withheld', async () => {
    getEntitySchema().mockResolvedValue(schemaWith(USAGE_USER_HASH_FIELD));

    await expect(getCallerSource()).resolves.toBe(CallerSource.Hash);
  });

  test('counts nothing where the schema serves neither column', async () => {
    getEntitySchema().mockResolvedValue(schemaWith('request_time'));

    await expect(getCallerSource()).resolves.toBe(CallerSource.None);
  });

  test('counts by user or project where the schema cannot be read', async () => {
    getEntitySchema().mockResolvedValue({ success: false, status: 500 });

    await expect(getCallerSource()).resolves.toBe(CallerSource.Principal);
  });

  test('resolves instead of rejecting when the service is unreachable', async () => {
    getEntitySchema().mockRejectedValue(new TypeError('fetch failed'));

    await expect(getCallerSource()).resolves.toBe(CallerSource.Principal);
  });

  test('reads the usage log schema with the user token', async () => {
    getEntitySchema().mockResolvedValue(schemaWith(USAGE_USER_HASH_FIELD));

    await getCallerSource();

    expect(getEntitySchema()).toHaveBeenCalledWith(USAGE_ENTITY, TOKEN_MOCK);
  });
});
