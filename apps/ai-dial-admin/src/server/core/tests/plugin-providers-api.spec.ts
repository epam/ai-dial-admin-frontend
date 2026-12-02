import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { PluginProvidersApi } from '@/src/server/core/plugin-providers-api';
import { TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

const fetch = createFetchMock(vi);
fetch.enableMocks();

describe('PluginProvidersApi', () => {
  const instance = new PluginProvidersApi({ host: TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('reads providers from Core with the caller token', async () => {
    const providers = [
      { id: 'forward', targets: ['model', 'application'], description: 'Forward', settingsSchema: { type: 'object' } },
      { id: 'other', targets: ['translator'] },
    ];
    fetch.mockResponseOnce(JSON.stringify(providers), { headers: { 'content-type': 'application/json' } });

    const result = await instance.list(TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/plugin-providers'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ authorization: 'Bearer access_token_mock' }),
      }),
    );
    expect(result).toMatchObject({ success: true, response: providers });
  });

  test('distinguishes an empty provider list from a failure', async () => {
    fetch.mockResponseOnce('[]', { headers: { 'content-type': 'application/json' } });
    expect(await instance.list(TOKEN_MOCK)).toMatchObject({ success: true, response: [] });
  });

  test.each([
    {},
    [{ id: 'missing-targets' }],
    [{ id: '', targets: [] }],
    [{ id: 'bad-targets', targets: [1] }],
    [{ id: 'bad-schema', targets: [], settingsSchema: [] }],
    [{ id: 'bad-description', targets: [], description: 3 }],
  ])('reports malformed provider data as a failure', async (body) => {
    fetch.mockResponseOnce(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
    expect(await instance.list(TOKEN_MOCK)).toMatchObject({ success: false });
  });

  test('reports a forbidden response with its status', async () => {
    fetch.mockResponseOnce('Forbidden', { status: 403 });
    expect(await instance.list(TOKEN_MOCK)).toMatchObject({ success: false, status: 403 });
  });

  test('reports a request failure instead of returning an empty list', async () => {
    fetch.mockRejectOnce(new Error('Network failure'));
    expect(await instance.list(TOKEN_MOCK)).toMatchObject({ success: false });
  });
});
