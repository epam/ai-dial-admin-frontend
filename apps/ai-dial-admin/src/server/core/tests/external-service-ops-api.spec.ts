import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { ExternalServiceOpsApi } from '../external-service-ops-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;

describe('Server :: Core :: ExternalServiceOpsApi', () => {
  const instance = new ExternalServiceOpsApi({ host: CORE_TEST_URL });
  const body = { externalServiceId: 'svc', url: 'applications/public/app__1', credentialsLevel: 'user' };

  beforeEach(() => {
    fetch.resetMocks();
  });

  describe.each([
    ['signIn', 'signin'],
    ['signOut', 'signout'],
  ] as const)('%s', (method, segment) => {
    test(`sends POST v1/ops/external-service/${segment} with the JSON body and the token`, async () => {
      fetch.mockResponseOnce(JSON.stringify({}), { headers: JSON_HEADERS });

      const result = await instance[method](TOKEN_MOCK, { ...body });

      const request = sentRequest();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/ops/external-service/${segment}`);
      expect(request.method).toBe('POST');
      expect(request.headers.get('content-type')).toBe('application/json');
      expect(request.headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(await request.clone().text()).toBe(JSON.stringify(body));
      expect(result.success).toBe(true);
    });

    test('resolves a Core failure to a failed envelope', async () => {
      fetch.mockResponseOnce(JSON.stringify({ error: { code: 'Denied', message: 'No access' } }), {
        status: 403,
        headers: JSON_HEADERS,
      });

      const result = await instance[method](TOKEN_MOCK, { ...body });

      expect(result).toMatchObject({ success: false, status: 403, errorHeader: 'Denied', errorMessage: 'No access' });
    });
  });
});
