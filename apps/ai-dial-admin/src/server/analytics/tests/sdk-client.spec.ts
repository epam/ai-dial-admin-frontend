import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { getAnalyticsSdk } from '@/src/server/analytics/sdk-client';
import { requestRegistry } from '@/src/utils/api/request-registry';
import { ANALYTICS_TEST_URL } from '@/src/utils/tests/mock/api.mock';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

const hangUntilAborted = (_request: unknown, init?: RequestInit) =>
  new Promise<Response>((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  });

describe('getAnalyticsSdk', () => {
  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the same instance for the same host', () => {
    expect(getAnalyticsSdk(ANALYTICS_TEST_URL)).toBe(getAnalyticsSdk(ANALYTICS_TEST_URL));
  });

  test('returns a separate instance for a different host', () => {
    expect(getAnalyticsSdk(ANALYTICS_TEST_URL)).not.toBe(getAnalyticsSdk('http://other-analytics.test/'));
  });

  test.each(['', 'test/', 'analytics.example.com', 'ftp://analytics.example.com'])(
    'rejects %j with an error naming DIAL_ANALYTICS_API_URL',
    (host) => {
      expect(() => getAnalyticsSdk(host)).toThrow(/DIAL_ANALYTICS_API_URL must be an absolute http\(s\) URL/);
    },
  );

  test('joins a slash-terminated host with the SDK paths without a double slash', async () => {
    fetch.mockResponseOnce(JSON.stringify({ routes: [] }), JSON_HEADERS);

    await getAnalyticsSdk(ANALYTICS_TEST_URL).getAppRoutes();

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'http://analytics.test/v1/settings/app-routes' }),
      expect.anything(),
    );
  });

  test('keeps a path prefix of the host in front of the SDK paths', async () => {
    fetch.mockResponseOnce(JSON.stringify({ routes: [] }), JSON_HEADERS);

    await getAnalyticsSdk('http://gateway.test/analytics/').getAppRoutes();

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'http://gateway.test/analytics/v1/settings/app-routes' }),
      expect.anything(),
    );
  });

  test('sends the request uncached', async () => {
    fetch.mockResponseOnce(JSON.stringify({ routes: [] }), JSON_HEADERS);

    await getAnalyticsSdk(ANALYTICS_TEST_URL).getAppRoutes();

    expect((fetch.mock.lastCall?.[1] as RequestInit).cache).toBe('no-store');
  });

  test('is aborted when the registry cancels all requests', async () => {
    fetch.mockImplementationOnce(hangUntilAborted);

    const pending = getAnalyticsSdk(ANALYTICS_TEST_URL).getAppRoutes();
    requestRegistry.cancelAll();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});
