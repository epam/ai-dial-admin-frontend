import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { ExternalServiceConsentApi } from '../core/external-service-consent-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;

describe('Server :: ExternalServiceConsentApi', () => {
  const instance = new ExternalServiceConsentApi({ host: CORE_TEST_URL });

  /** [label, app path, service id, expected URL tail after `v1/applications/`] */
  const CASES: Array<[string, string, string, string]> = [
    ['a platform app', 'platform/my-app', 'svc', 'platform/my-app/external-services/svc/consent'],
    ['a nested custom app', 'public/f/g/app__1', 'svc', 'public/f/g/app__1/external-services/svc/consent'],
    [
      'a spaced non-ASCII app and a service id with a slash',
      'public/als code apps/ключ',
      'svc 1/é',
      'public/als%20code%20apps/%D0%BA%D0%BB%D1%8E%D1%87/external-services/svc%201%2F%C3%A9/consent',
    ],
    [
      'an app with %, + ? and #',
      'public/100%/a+b/c?d#e',
      'svc',
      'public/100%25/a%2Bb/c%3Fd%23e/external-services/svc/consent',
    ],
  ];

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each(CASES)('grant sends POST with no body for %s', async (_label, appPath, serviceId, tail) => {
    fetch.mockResponseOnce('', { status: 200 });

    const result = await instance.grant(TOKEN_MOCK, appPath, serviceId);

    const request = sentRequest();
    expect(request.url).toBe(`${CORE_TEST_URL}v1/applications/${tail}`);
    expect(request.method).toBe('POST');
    expect(request.headers.get('authorization')).toBe('Bearer access_token_mock');
    expect(await request.clone().text()).toBe('');
    expect(result.success).toBe(true);
  });

  test.each(CASES)('withdraw sends DELETE with no body for %s', async (_label, appPath, serviceId, tail) => {
    fetch.mockResponseOnce('', { status: 200 });

    const result = await instance.withdraw(TOKEN_MOCK, appPath, serviceId);

    const request = sentRequest();
    expect(request.url).toBe(`${CORE_TEST_URL}v1/applications/${tail}`);
    expect(request.method).toBe('DELETE');
    expect(request.headers.get('authorization')).toBe('Bearer access_token_mock');
    expect(await request.clone().text()).toBe('');
    expect(result).toMatchObject({ success: true, response: '' });
  });

  test.each(['grant', 'withdraw'] as const)('%s resolves a Core failure to a failed envelope', async (method) => {
    fetch.mockResponseOnce(JSON.stringify({ error: { code: 'Missing', message: 'No such service' } }), {
      status: 404,
      headers: JSON_HEADERS,
    });

    const result = await instance[method](TOKEN_MOCK, 'public/app__1', 'svc');

    expect(result).toMatchObject({
      success: false,
      status: 404,
      errorHeader: 'Missing',
      errorMessage: 'No such service',
    });
  });

  test('a Core text body of true is still a successful grant', async () => {
    fetch.mockResponseOnce('true');

    const res = await instance.grant(TOKEN_MOCK, 'public/my-app', 'dial');

    expect(res.success).toBe(true);
  });

  test('a withdrawal that removed nothing is still a success', async () => {
    fetch.mockResponseOnce('false');

    const res = await instance.withdraw(TOKEN_MOCK, 'public/my-app', 'dial');

    expect(res.success).toBe(true);
  });

  test('surfaces a plain-text 404 from a stale declaration', async () => {
    fetch.mockResponseOnce('Not found', { status: 404 });

    const res = await instance.grant(TOKEN_MOCK, 'public/my-app', 'dial');

    expect(res.success).toBe(false);
    expect(res.status).toBe(404);
  });
});
