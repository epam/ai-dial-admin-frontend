import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { ApprovedResource, ResourceAccess } from '@/src/models/dial/resource-dependency';
import { AdminConsentApi, toAdminConsentStatus } from '../admin-consent-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
const sentHeaders = (index = 0): Headers => new Headers(fetch.mock.calls[index][1]?.headers);

const RESOURCES: ApprovedResource[] = [
  { path: 'skills/{current-user}/', access: [ResourceAccess.Read, ResourceAccess.Write] },
];
const GRANT_BODY = '{"resources":[{"url":"skills/{current-user}/","access":["READ","WRITE"]}]}';

/** [label, app path, expected id after `v1/admin-consent/`] */
const PATHS: Array<[string, string, string]> = [
  ['a platform application', 'platform/my-app', 'my-app'],
  ['a platform application with a space and non-ASCII', 'platform/a b/ключ/x', 'a%20b/%D0%BA%D0%BB%D1%8E%D1%87/x'],
  ['a platform application with %, +, ? and #', 'platform/100%/a+b/c?d#e', '100%25/a%2Bb/c%3Fd%23e'],
  ['a public application', 'public/my app__1.0', 'applications/public/my%20app__1.0'],
  ['a nested public application', 'public/f/g/app__1', 'applications/public/f/g/app__1'],
  ['a public application with %, +, ? and #', 'public/100%/a+b/c?d#e', 'applications/public/100%25/a%2Bb/c%3Fd%23e'],
  // The SDK builds a `Request`, which resolves dot-segments, as `fetch` resolves a string URL (design D1).
  ['a public application with a dot-segment', 'public/a/./b', 'applications/public/a/b'],
  ['a public application with a parent segment', 'public/a/../b', 'applications/public/b'],
];

describe('Server :: Core :: AdminConsentApi', () => {
  const instance = new AdminConsentApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  describe('getStatus', () => {
    test.each(PATHS)('sends GET v1/admin-consent/{id} with no body for %s', async (_label, appPath, id) => {
      fetch.mockResponseOnce(JSON.stringify({ consented: false }), JSON_HEADERS);

      const result = await instance.getStatus(TOKEN_MOCK, appPath);

      const request = sentRequest();
      const headers = sentHeaders();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/admin-consent/${id}`);
      expect(request.method).toBe('GET');
      expect([...headers.keys()].sort()).toEqual(['accept', 'authorization']);
      expect(headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(await request.clone().text()).toBe('');
      expect(result).toMatchObject({ success: true, response: { consented: false } });
    });

    test('maps approved targets from url to path', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({
          consented: true,
          grantedBy: 'admin',
          grantedAt: 1700000000000,
          grantedResources: [{ url: 'skills/{current-user}/', access: ['WRITE', 'READ'] }],
        }),
        JSON_HEADERS,
      );

      const result = await instance.getStatus(TOKEN_MOCK, 'public/app');

      expect(result.response).toEqual({
        consented: true,
        grantedBy: 'admin',
        grantedAt: 1700000000000,
        grantedResources: [{ path: 'skills/{current-user}/', access: ['WRITE', 'READ'] }],
      });
    });

    test('defaults a missing consented to false', async () => {
      fetch.mockResponseOnce(JSON.stringify({ stale: true }), JSON_HEADERS);

      const result = await instance.getStatus(TOKEN_MOCK, 'public/app');

      expect(result.response).toEqual({ consented: false, stale: true });
    });

    test('keeps a granted resource without url or access, in order, and passes SHARE through', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({
          consented: true,
          grantedResources: [{ access: ['READ'] }, { url: 'files/public/x' }, { url: 'skills/s/', access: ['SHARE'] }],
        }),
        JSON_HEADERS,
      );

      const result = await instance.getStatus(TOKEN_MOCK, 'public/app');

      expect(result.response?.grantedResources).toEqual([
        { path: '', access: ['READ'] },
        { path: 'files/public/x', access: [] },
        { path: 'skills/s/', access: ['SHARE'] },
      ]);
    });

    test('returns a success with an empty body unchanged', async () => {
      fetch.mockResponseOnce('', { status: 200 });

      const result = await instance.getStatus(TOKEN_MOCK, 'public/app');

      expect(result).toMatchObject({ success: true, response: '' });
    });

    test.each([
      [403, 'Only administrators may consent', 'Forbidden'],
      [404, 'No such application', 'Not Found'],
      [500, 'Boom', 'Internal Server Error'],
    ])('resolves a plain-text %i to a failed envelope with no body', async (status, message, header) => {
      fetch.mockResponseOnce(message, { status });

      const result = await instance.getStatus(TOKEN_MOCK, 'public/app');

      expect(result).toMatchObject({ success: false, status, errorHeader: header, errorMessage: message });
      expect(result.response).toBeUndefined();
    });
  });

  describe('grant', () => {
    test.each(PATHS)('sends POST v1/admin-consent/{id} with the JSON body for %s', async (_label, appPath, id) => {
      fetch.mockResponseOnce('', { status: 200 });

      const result = await instance.grant(TOKEN_MOCK, appPath, RESOURCES);

      const request = sentRequest();
      const headers = sentHeaders();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/admin-consent/${id}`);
      expect(request.method).toBe('POST');
      expect([...headers.keys()].sort()).toEqual(['accept', 'authorization', 'content-type']);
      expect(headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(headers.get('content-type')).toBe('application/json');
      expect(await request.clone().text()).toBe(GRANT_BODY);
      expect(result.success).toBe(true);
    });

    test('resolves a 409 for a changed declaration to the normalized failure', async () => {
      fetch.mockResponseOnce('Reviewed resources differ from the current declaration', { status: 409 });

      const result = await instance.grant(TOKEN_MOCK, 'public/app', RESOURCES);

      expect(result).toMatchObject({
        success: false,
        status: 409,
        errorHeader: 'Conflict',
        errorMessage: 'Reviewed resources differ from the current declaration',
      });
    });

    test.each([
      [400, 'Application declares no resource dependencies', 'Bad Request'],
      [403, 'Only administrators may consent', 'Forbidden'],
      [404, 'No such application', 'Not Found'],
      [500, 'Boom', 'Internal Server Error'],
    ])('resolves a plain-text %i to a failed envelope', async (status, message, header) => {
      fetch.mockResponseOnce(message, { status });

      const result = await instance.grant(TOKEN_MOCK, 'public/app', []);

      expect(result).toMatchObject({ success: false, status, errorHeader: header, errorMessage: message });
    });

    test('resolves a nested JSON error to its code and message', async () => {
      fetch.mockResponseOnce(JSON.stringify({ error: { code: 'Stale', message: 'Declaration changed' } }), {
        status: 409,
        ...JSON_HEADERS,
      });

      const result = await instance.grant(TOKEN_MOCK, 'public/app', RESOURCES);

      expect(result).toMatchObject({
        success: false,
        status: 409,
        errorHeader: 'Stale',
        errorMessage: 'Declaration changed',
      });
    });
  });

  describe('withdraw', () => {
    test.each(PATHS)('sends DELETE v1/admin-consent/{id} with no body for %s', async (_label, appPath, id) => {
      fetch.mockResponseOnce('', { status: 200 });

      const result = await instance.withdraw(TOKEN_MOCK, appPath);

      const request = sentRequest();
      const headers = sentHeaders();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/admin-consent/${id}`);
      expect(request.method).toBe('DELETE');
      expect([...headers.keys()].sort()).toEqual(['accept', 'authorization']);
      expect(headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(await request.clone().text()).toBe('');
      expect(result).toMatchObject({ success: true, response: '' });
    });

    test.each([
      [403, 'Only administrators may consent', 'Forbidden'],
      [404, 'No such application', 'Not Found'],
      [500, 'Boom', 'Internal Server Error'],
    ])('resolves a plain-text %i to a failed envelope', async (status, message, header) => {
      fetch.mockResponseOnce(message, { status });

      const result = await instance.withdraw(TOKEN_MOCK, 'public/app');

      expect(result).toMatchObject({ success: false, status, errorHeader: header, errorMessage: message });
    });
  });
});

describe('toAdminConsentStatus', () => {
  test('leaves a status without a record untouched', () => {
    expect(toAdminConsentStatus({ consented: false })).toEqual({ consented: false });
  });

  test('defaults missing access to an empty list', () => {
    expect(
      toAdminConsentStatus({ consented: false, stale: true, grantedResources: [{ url: 'files/public/x' }] }),
    ).toEqual({
      consented: false,
      stale: true,
      grantedResources: [{ path: 'files/public/x', access: [] }],
    });
  });

  test('defaults a missing consented to false and a missing url to an empty path', () => {
    expect(toAdminConsentStatus({ grantedResources: [{ access: ['SHARE'] }] })).toEqual({
      consented: false,
      grantedResources: [{ path: '', access: ['SHARE'] }],
    });
  });
});
