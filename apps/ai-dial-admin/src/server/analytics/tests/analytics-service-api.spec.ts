import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { TOTAL_COUNT_HEADER } from '@/src/constants/api-headers';
import { Token } from '@/src/models/auth';
import { AnalyticsServiceApi } from '@/src/server/analytics/analytics-service-api';
import { ANALYTICS_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

class TestAnalyticsApi extends AnalyticsServiceApi {
  action(token: Token | undefined, signal?: AbortSignal) {
    return this.sdkAction(token, (init) => this.sdk.getAppRoutes(init), signal);
  }

  remove(token: Token | undefined) {
    return this.sdkDelete(token, (init) => this.sdk.deleteTable('events', init));
  }

  download(token: Token | undefined, signal?: AbortSignal) {
    return this.sdkDownload(token, (init) => this.sdk.executeSqlCsv({ ...init, body: { sql: 'select 1' } }), signal);
  }

  stream(token: Token | undefined, signal?: AbortSignal) {
    return this.sdkStream(token, (init) => this.sdk.executeSqlCsv({ ...init, body: { sql: 'select 1' } }), signal);
  }

  read(token: Token | undefined) {
    return this.sdkGet<object>(token, (init) => this.sdk.getAppRoutes(init));
  }
}

const sentHeaders = (): Headers => {
  const [, init] = fetch.mock.calls[0] as [Request, RequestInit];
  return new Headers(init.headers);
};

const sentSignal = (): AbortSignal => {
  const [, init] = fetch.mock.calls[0] as [Request, RequestInit];
  return init.signal as AbortSignal;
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

  test('returns an empty string for a whitespace-only success body', async () => {
    fetch.mockResponseOnce('  \n', { headers: JSON_HEADERS });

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

  test("puts the caller's signal on the request", async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });
    const controller = new AbortController();

    await api.action(TOKEN_MOCK, controller.signal);
    controller.abort();

    expect(sentSignal().aborted).toBe(true);
  });
});

describe('AnalyticsServiceApi.sdkDelete', () => {
  const api = new TestAnalyticsApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the success body as text without parsing it', async () => {
    fetch.mockResponseOnce('{"deleted":true}', { headers: { ...JSON_HEADERS, etag: '"v3"' } });

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: true, response: '{"deleted":true}', etag: '"v3"' });
  });

  test('returns an empty string for a success with no body', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('carries the service error on a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'table_in_use', message: 'A pipeline reads it' }), {
      status: 409,
      headers: JSON_HEADERS,
    });

    expect(await api.remove(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 409,
      errorHeader: 'table_in_use',
      errorMessage: 'A pipeline reads it',
    });
  });

  test('resolves an aborted call to the cancelled envelope', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});

describe('AnalyticsServiceApi.sdkDownload', () => {
  const api = new TestAnalyticsApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the body as a blob with the file name and the total the service reported', async () => {
    fetch.mockResponseOnce('a,b\n1,2', {
      headers: {
        'content-type': 'text/csv',
        'content-disposition': 'attachment; filename="result.csv"',
        [TOTAL_COUNT_HEADER]: '42',
      },
    });

    const res = await api.download(TOKEN_MOCK);

    expect(res).toMatchObject({ success: true, response: { fileName: 'result.csv', totalCount: 42 } });
    expect(await res.response?.blob.text()).toBe('a,b\n1,2');
  });

  test('leaves the file name empty and the total out when the service sends neither', async () => {
    fetch.mockResponseOnce('a,b', { headers: { 'content-type': 'text/csv' } });

    const res = await api.download(TOKEN_MOCK);

    expect(res.response?.fileName).toBe('');
    expect(res.response).not.toHaveProperty('totalCount');
  });

  test('carries the service error on a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'validation_error', message: 'Unknown table' }), {
      status: 422,
      headers: { ...JSON_HEADERS, traceparent: 'trace-2' },
    });

    expect(await api.download(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 422,
      errorHeader: 'validation_error',
      errorMessage: 'Unknown table',
      requestId: 'trace-2',
    });
  });

  test('resolves an aborted call to the cancelled envelope', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.download(TOKEN_MOCK)).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});

describe('AnalyticsServiceApi.sdkGet', () => {
  const api = new TestAnalyticsApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the parsed body', async () => {
    fetch.mockResponseOnce(JSON.stringify({ routes: ['a'] }), { headers: JSON_HEADERS });

    expect(await api.read(TOKEN_MOCK)).toEqual({ routes: ['a'] });
  });

  test('returns undefined when the caller is forbidden', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: JSON_HEADERS });

    expect(await api.read(TOKEN_MOCK)).toBeUndefined();
  });

  test('returns null on any other failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'boom' }), { status: 500, headers: JSON_HEADERS });

    expect(await api.read(TOKEN_MOCK)).toBeNull();
  });

  test('returns null for an aborted call', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.read(TOKEN_MOCK)).toBeNull();
  });

  test('rethrows a network error that is not an abort', async () => {
    fetch.mockRejectOnce(new Error('Network error'));

    await expect(api.read(TOKEN_MOCK)).rejects.toThrow('Network error');
  });
});

describe('AnalyticsServiceApi.sdkStream', () => {
  const api = new TestAnalyticsApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the service response with its body unread', async () => {
    fetch.mockResponseOnce('a,b\n1,2', { headers: { 'content-type': 'text/csv' } });

    const res = await api.stream(TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(res.response?.bodyUsed).toBe(false);
    expect(await res.response?.text()).toBe('a,b\n1,2');
  });

  test("passes the caller's signal on", async () => {
    fetch.mockResponseOnce('a', { headers: { 'content-type': 'text/csv' } });
    const caller = new AbortController();

    await api.stream(TOKEN_MOCK, caller.signal);
    caller.abort();

    expect(sentSignal().aborted).toBe(true);
  });

  test('carries the service error on a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'csv_stream_limit_reached', message: 'No slot' }), {
      status: 429,
      headers: JSON_HEADERS,
    });

    expect(await api.stream(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 429,
      errorHeader: 'csv_stream_limit_reached',
      errorMessage: 'No slot',
    });
  });
});
