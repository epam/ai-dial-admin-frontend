import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { Token } from '@/src/models/auth';
import { AnalyticsServiceApi } from '@/src/server/analytics/analytics-service-api';
import { ANALYTICS_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

class TestAnalyticsApi extends AnalyticsServiceApi {
  action(token: Token | undefined) {
    return this.sdkAction(token, (init) => this.sdk.getAppRoutes(init));
  }
}

const sentHeaders = (): Headers => {
  const [, init] = fetch.mock.calls[0] as [Request, RequestInit];
  return new Headers(init.headers);
};

describe('AnalyticsServiceApi.sdkAction', () => {
  const api = new TestAnalyticsApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the parsed JSON body with the etag on success', async () => {
    fetch.mockResponseOnce(JSON.stringify({ routes: [] }), { headers: { ...JSON_HEADERS, etag: '"v1"' } });

    expect(await api.action(TOKEN_MOCK)).toEqual({ success: true, response: { routes: [] }, etag: '"v1"' });
  });

  test('sends the caller token as the authorization header', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await api.action(TOKEN_MOCK);

    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
  });

  test('sends no authorization header for a caller without a token', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await api.action(undefined);

    expect(sentHeaders().has('authorization')).toBe(false);
  });

  test('returns a text/plain success body as text', async () => {
    fetch.mockResponseOnce('{"not":"parsed"}', { headers: { 'content-type': 'text/plain' } });

    expect((await api.action(TOKEN_MOCK)).response).toBe('{"not":"parsed"}');
  });

  test('returns a non-JSON success body as its raw text instead of throwing', async () => {
    fetch.mockResponseOnce('plain words', { headers: JSON_HEADERS });

    expect(await api.action(TOKEN_MOCK)).toEqual({ success: true, response: 'plain words', etag: undefined });
  });

  test('returns an empty string for an empty success body', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    expect(await api.action(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('treats a success body carrying an error field as a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'conflict', message: 'Already exists' }), {
      headers: JSON_HEADERS,
    });

    expect(await api.action(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 200,
      errorHeader: 'conflict',
      errorMessage: 'Already exists',
    });
  });

  test('carries the service error, message, trace id and etag on a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'validation_error', message: 'Unknown field' }), {
      status: 422,
      headers: { ...JSON_HEADERS, traceparent: 'trace-1', etag: '"v2"' },
    });

    expect(await api.action(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 422,
      errorHeader: 'validation_error',
      errorMessage: 'Unknown field',
      requestId: 'trace-1',
      etag: '"v2"',
    });
  });

  test('fails an empty-body error with that status', async () => {
    fetch.mockResponseOnce('', { status: 404, headers: { 'content-length': '0' } });

    expect(await api.action(TOKEN_MOCK)).toMatchObject({ success: false, status: 404 });
  });

  test('resolves an aborted call to the cancelled envelope instead of throwing', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.action(TOKEN_MOCK)).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });

  test('rethrows a network error that is not an abort', async () => {
    fetch.mockRejectOnce(new Error('Network error'));

    await expect(api.action(TOKEN_MOCK)).rejects.toThrow('Network error');
  });
});
