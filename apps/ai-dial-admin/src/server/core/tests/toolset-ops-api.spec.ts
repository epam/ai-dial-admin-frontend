import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { ResourceType } from '@/src/types/resource-type';
import { ToolsetOpsApi } from '../toolset-ops-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;

/** [label, path, expected id segment]. A platform path is the bare name; any other is prefixed by the caller. */
const PATHS: Array<[string, string, string]> = [
  ['a platform item', 'platform/my-toolset', 'my-toolset'],
  ['a platform item with a space and a non-ASCII letter', 'platform/my tool é', 'my%20tool%20%C3%A9'],
  ['a custom item', 'public/name__1.0', 'public/name__1.0'],
  ['a nested custom item', 'public/f/g/x__1', 'public/f/g/x__1'],
  ['a custom item with a space and non-ASCII', 'public/a b/ключ/x__1', 'public/a%20b/%D0%BA%D0%BB%D1%8E%D1%87/x__1'],
  ['a custom item with %, + ? and #', 'public/100%/a+b/c?d#e', 'public/100%25/a%2Bb/c%3Fd%23e'],
  // The SDK builds a `Request`, which resolves dot-segments; a string URL given to `fetch` is resolved the same way.
  ['a custom item with a dot-segment', 'public/a/./b', 'public/a/b'],
  ['a custom item with a parent segment', 'public/a/../b', 'public/b'],
];

describe('Server :: Core :: ToolsetOpsApi', () => {
  const instance = new ToolsetOpsApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  describe('discoveredTools', () => {
    test.each(PATHS)('sends GET v1/toolset/{id}/tools for %s as a toolset', async (_label, path, id) => {
      fetch.mockResponseOnce(JSON.stringify({ tools: [] }), { headers: JSON_HEADERS });
      const isPlatform = path.startsWith('platform/');

      const result = await instance.discoveredTools(TOKEN_MOCK, path);

      const request = sentRequest();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/toolset/${isPlatform ? '' : 'toolsets/'}${id}/tools`);
      expect(request.method).toBe('GET');
      expect(request.headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(result).toMatchObject({ success: true, response: { tools: [] } });
    });

    test.each(PATHS)('sends GET v1/toolset/{id}/tools for %s as an application', async (_label, path, id) => {
      fetch.mockResponseOnce(JSON.stringify({ tools: [] }), { headers: JSON_HEADERS });
      const isPlatform = path.startsWith('platform/');

      await instance.discoveredTools(TOKEN_MOCK, path, ResourceType.APPLICATION);

      expect(sentRequest().url).toBe(`${CORE_TEST_URL}v1/toolset/${isPlatform ? '' : 'applications/'}${id}/tools`);
    });

    test.each([
      [403, 'a forbidden', 'Forbidden'],
      [404, 'a missing', 'Not found'],
      [500, 'a failing', 'Boom'],
    ])('resolves %i (%s deployment) to a failed envelope', async (status, _label, message) => {
      fetch.mockResponseOnce(JSON.stringify({ error: { code: 'E', message } }), { status, headers: JSON_HEADERS });

      const result = await instance.discoveredTools(TOKEN_MOCK, 'public/x__1');

      expect(result).toMatchObject({ success: false, status, errorHeader: 'E', errorMessage: message });
    });

    test('resolves an empty 200 to a success', async () => {
      fetch.mockResponseOnce('', { status: 200 });

      const result = await instance.discoveredTools(TOKEN_MOCK, 'public/x__1');

      expect(result.success).toBe(true);
    });
  });

  describe('allowedApplicationTools', () => {
    test.each([
      [
        'public asset',
        'public/folder name/app & one__1.0',
        true,
        'applications/public/folder%20name/app%20%26%20one__1.0',
      ],
      ['platform asset', 'platform/my app & one', true, 'my%20app%20%26%20one'],
      ['config application', 'platform/my app & one', false, 'platform/my%20app%20%26%20one'],
      ['config name', 'my app & one', false, 'my%20app%20%26%20one'],
      ['platform asset with a nested non-ASCII path', 'platform/ключ/x', true, '%D0%BA%D0%BB%D1%8E%D1%87/x'],
      ['public asset with %, +, ? and #', 'public/100%/a+b/c?d#e', true, 'applications/public/100%25/a%2Bb/c%3Fd%23e'],
      ['config name with %, +, ? and #', '100%/a+b/c?d#e', false, '100%25/a%2Bb/c%3Fd%23e'],
      // Dot-segments are resolved by the SDK `Request`, as `fetch` resolves a string URL.
      ['public asset with a dot-segment', 'public/a/./b', true, 'applications/public/a/b'],
      ['public asset with a parent segment', 'public/a/../b', true, 'applications/public/b'],
    ])('resolves the %s identity and returns all definitions', async (_kind, id, isAsset, encodedId) => {
      const tools = {
        tools: [
          { name: 'first', description: 'First tool', inputSchema: { type: 'object' } },
          { name: 'second', annotations: { readOnlyHint: true }, outputSchema: { type: 'object' } },
        ],
      };
      fetch.mockResponseOnce(JSON.stringify(tools), { headers: JSON_HEADERS });

      const result = await instance.allowedApplicationTools(TOKEN_MOCK, id, isAsset);

      expect(fetch).toHaveBeenCalledOnce();
      const request = sentRequest();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/toolset/${encodedId}/allowed-tools`);
      expect(request.method).toBe('GET');
      expect(request.headers.get('authorization')).toBe('Bearer access_token_mock');
      expect(result).toMatchObject({ success: true, response: tools });
    });

    test('preserves Core failure details without falling back to discovery', async () => {
      fetch.mockResponseOnce(JSON.stringify({ error: { code: 'DiscoveryFailed', message: 'Tools unavailable' } }), {
        status: 500,
        headers: JSON_HEADERS,
      });

      const result = await instance.allowedApplicationTools(TOKEN_MOCK, 'public/my-app', true);

      expect(fetch).toHaveBeenCalledOnce();
      expect(result).toMatchObject({
        success: false,
        status: 500,
        errorHeader: 'DiscoveryFailed',
        errorMessage: 'Tools unavailable',
      });
      expect(result.response).toBeUndefined();
    });
  });

  describe.each([
    ['signIn', 'signin', { url: 'toolsets/public/name__1.0', credentialsLevel: 'user', authenticationType: 'oauth' }],
    ['signOut', 'signout', { url: 'toolsets/public/name__1.0', credentialsLevel: 'global' }],
  ] as const)('%s', (method, segment, body) => {
    test(`sends POST v1/ops/toolset/${segment} with the JSON body and the token`, async () => {
      fetch.mockResponseOnce(JSON.stringify({}), { headers: JSON_HEADERS });

      const result = await instance[method](TOKEN_MOCK, { ...body });

      const request = sentRequest();
      expect(request.url).toBe(`${CORE_TEST_URL}v1/ops/toolset/${segment}`);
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
