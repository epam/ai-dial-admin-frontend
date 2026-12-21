import { Token } from '@/src/models/auth';
import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';
import { CoreApi } from '../core-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

/** Exposes the protected adapters over two real SDK operations. */
class TestCoreApi extends CoreApi {
  action(token: Token | undefined, headers?: Record<string, string>) {
    return this.sdkAction(token, (init) => this.sdk.getUserInfo(init), headers);
  }

  value(token: Token | undefined, headers?: Record<string, string>) {
    return this.sdkGet(token, (init) => this.sdk.getUserBucket(init), headers);
  }

  remove(token: Token | undefined, headers?: Record<string, string>) {
    return this.sdkDelete(token, (init) => this.sdk.deleteModel('platform', 'm', init), headers);
  }

  text(token: Token | undefined) {
    return this.sdkText(token, (init) => this.sdk.getUserInfo(init));
  }

  download(token: Token | undefined, fileName: string, isPreview?: boolean) {
    return this.sdkStream(token, (init) => this.sdk.downloadFile('bucket', 'dir/file.txt', init), fileName, isPreview);
  }
}

const sentHeaders = (): Headers => {
  const [, init] = fetch.mock.calls[0] as [Request, RequestInit];
  return new Headers(init.headers);
};

describe.each([
  ['sdkAction', (api: TestCoreApi) => api.action.bind(api)],
  ['sdkGet', (api: TestCoreApi) => api.value.bind(api)],
])('CoreApi.%s extra headers', (_, adapter) => {
  const call = adapter(new TestCoreApi({ host: CORE_TEST_URL }));

  beforeEach(() => {
    fetch.resetMocks();
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });
  });

  test('sends an extra header alongside the caller token', async () => {
    await call(TOKEN_MOCK, { 'If-None-Match': '"abc"' });

    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
    expect(sentHeaders().get('If-None-Match')).toBe('"abc"');
  });

  test('keeps exactly the caller authorization when an extra header names it in another casing', async () => {
    await call(TOKEN_MOCK, { Authorization: 'Bearer someone_else' });

    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
  });

  test('does not send an extra authorization header when the caller has no token', async () => {
    await call(undefined, { authorization: 'Bearer someone_else' });

    expect(sentHeaders().has('authorization')).toBe(false);
  });

  test('sends no conditional header the method did not set', async () => {
    await call(TOKEN_MOCK);

    expect(sentHeaders().has('If-Match')).toBe(false);
    expect(sentHeaders().has('If-None-Match')).toBe(false);
  });
});

describe('CoreApi.sdkAction', () => {
  const api = new TestCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the parsed JSON body with the etag on success', async () => {
    fetch.mockResponseOnce(JSON.stringify({ userId: 'u1' }), { headers: { ...JSON_HEADERS, etag: '"v1"' } });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toEqual({ success: true, response: { userId: 'u1' }, etag: '"v1"' });
  });

  test('sends the caller token as the authorization header', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await api.action(TOKEN_MOCK);

    const [, init] = fetch.mock.calls[0] as [Request, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer access_token_mock');
  });

  test('returns a text/plain success body as text', async () => {
    fetch.mockResponseOnce('{"not":"parsed"}', { headers: { 'content-type': 'text/plain' } });

    const result = await api.action(TOKEN_MOCK);

    expect(result.response).toBe('{"not":"parsed"}');
  });

  test('returns a non-JSON success body as its raw text instead of throwing', async () => {
    fetch.mockResponseOnce('plain words', { headers: JSON_HEADERS });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toEqual({ success: true, response: 'plain words', etag: undefined });
  });

  test('returns an empty string for a whitespace-only success body', async () => {
    fetch.mockResponseOnce('  \n', { headers: JSON_HEADERS });

    expect(await api.action(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('returns an empty string for an empty success body', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toEqual({ success: true, response: '', etag: undefined });
  });

  test('treats a success body carrying an error field as a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'Conflict', message: 'Already exists' }), {
      headers: JSON_HEADERS,
    });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toMatchObject({
      success: false,
      status: 200,
      errorHeader: 'Conflict',
      errorMessage: 'Already exists',
    });
  });

  test('normalizes a nested JSON error body', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: { message: 'Bad input', code: '400' } }), {
      status: 400,
      headers: { ...JSON_HEADERS, traceparent: 'trace-1', etag: '"v2"' },
    });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toMatchObject({
      success: false,
      status: 400,
      errorMessage: 'Bad input',
      requestId: 'trace-1',
      etag: '"v2"',
    });
  });

  test('normalizes a plain-text error body', async () => {
    fetch.mockResponseOnce('Resource is locked', { status: 409 });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toMatchObject({ success: false, status: 409, errorMessage: 'Resource is locked' });
  });

  test('fails an empty-body error with the status fallback message', async () => {
    fetch.mockResponseOnce('', { status: 404, headers: { 'content-length': '0' } });

    const result = await api.action(TOKEN_MOCK);

    expect(result).toMatchObject({ success: false, status: 404, errorHeader: 'Not Found' });
  });

  test('resolves an aborted call to the cancelled envelope instead of throwing', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    const result = await api.action(TOKEN_MOCK);

    expect(result).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });

  test('rethrows a network error that is not an abort', async () => {
    fetch.mockRejectOnce(new Error('Network error'));

    await expect(api.action(TOKEN_MOCK)).rejects.toThrow('Network error');
  });
});

describe('CoreApi.sdkDelete', () => {
  const api = new TestCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('sends a DELETE with the caller token and the conditional header', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    await api.remove(TOKEN_MOCK, { 'If-Match': '"e1"' });

    const [request] = fetch.mock.calls[0] as [Request];
    expect(request.method).toBe('DELETE');
    expect(request.url).toBe(`${CORE_TEST_URL}v1/models/platform/m`);
    expect(sentHeaders().get('If-Match')).toBe('"e1"');
    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
  });

  test('resolves an empty 200 to an empty string', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('resolves a 204 to an empty string', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('keeps a JSON success body as text instead of parsing it', async () => {
    fetch.mockResponseOnce('{"deleted":true}', { headers: JSON_HEADERS });

    const result = await api.remove(TOKEN_MOCK);

    expect(result).toEqual({ success: true, response: '{"deleted":true}', etag: undefined });
  });

  test('treats a 200 body carrying an error field as a success with that text', async () => {
    fetch.mockResponseOnce('{"error":"x"}', { headers: JSON_HEADERS });

    const result = await api.remove(TOKEN_MOCK);

    expect(result).toEqual({ success: true, response: '{"error":"x"}', etag: undefined });
  });

  test('returns the etag header on success', async () => {
    fetch.mockResponseOnce('', { status: 200, headers: { etag: '"v9"' } });

    expect(await api.remove(TOKEN_MOCK)).toMatchObject({ success: true, etag: '"v9"' });
  });

  test('fails a stale-etag 412 with the normalized message', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: { message: 'Etag mismatch' } }), {
      status: 412,
      headers: { ...JSON_HEADERS, traceparent: 'trace-412' },
    });

    expect(await api.remove(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 412,
      errorMessage: 'Etag mismatch',
      requestId: 'trace-412',
    });
  });

  test('resolves an aborted call to the cancelled envelope', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.remove(TOKEN_MOCK)).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});

describe('CoreApi.sdkGet', () => {
  const api = new TestCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the parsed body on success', async () => {
    fetch.mockResponseOnce(JSON.stringify({ bucket: 'b' }), { headers: JSON_HEADERS });

    expect(await api.value(TOKEN_MOCK)).toEqual({ bucket: 'b' });
  });

  test('returns undefined on 403', async () => {
    fetch.mockResponseOnce('Forbidden', { status: 403 });

    expect(await api.value(TOKEN_MOCK)).toBeUndefined();
  });

  test('returns null on any other failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: { message: 'boom' } }), { status: 500, headers: JSON_HEADERS });

    expect(await api.value(TOKEN_MOCK)).toBeNull();
  });

  test('returns null when the call is aborted', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.value(TOKEN_MOCK)).toBeNull();
  });
});

describe('CoreApi.sdkText', () => {
  const api = new TestCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns a markdown body as its unparsed text with the etag', async () => {
    fetch.mockResponseOnce('{"a":1}', { headers: { 'content-type': 'text/markdown', etag: '"m1"' } });

    expect(await api.text(TOKEN_MOCK)).toEqual({ success: true, response: '{"a":1}', etag: '"m1"' });
  });

  test('resolves an empty 200 to an empty string', async () => {
    fetch.mockResponseOnce('', { status: 200 });

    expect(await api.text(TOKEN_MOCK)).toEqual({ success: true, response: '', etag: undefined });
  });

  test('normalizes a plain-text failure and carries the request id', async () => {
    fetch.mockResponseOnce('Not here', { status: 404, headers: { traceparent: 'trace-t' } });

    expect(await api.text(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 404,
      errorMessage: 'Not here',
      requestId: 'trace-t',
    });
  });

  test('normalizes a JSON failure and carries the request id', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'Conflict', message: 'Locked' }), {
      status: 409,
      headers: { ...JSON_HEADERS, traceparent: 'trace-j' },
    });

    expect(await api.text(TOKEN_MOCK)).toMatchObject({
      success: false,
      status: 409,
      errorHeader: 'Conflict',
      errorMessage: 'Locked',
      requestId: 'trace-j',
    });
  });

  test('resolves an aborted call to the cancelled envelope', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    expect(await api.text(TOKEN_MOCK)).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});

describe('CoreApi.sdkStream', () => {
  const api = new TestCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('asks for any content type with the caller token', async () => {
    fetch.mockResponseOnce('HI', { headers: { 'content-type': 'text/plain' } });

    await api.download(TOKEN_MOCK, 'file.txt');

    expect(sentHeaders().get('Accept')).toBe('*/*');
    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
  });

  test('streams a download body as an attachment', async () => {
    fetch.mockResponseOnce('HI', { headers: { 'content-type': 'text/plain' } });

    const response = await api.download(TOKEN_MOCK, 'file.txt', false);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="file.txt"; filename*=UTF-8''file.txt`,
    );
    expect(response.headers.get('Content-Type')).toBe('text/plain');
    expect(await response.text()).toBe('HI');
  });

  test('streams a preview inline and replaces a generic type with the file type', async () => {
    fetch.mockResponseOnce('PNG', { headers: { 'content-type': 'application/octet-stream' } });

    const response = await api.download(TOKEN_MOCK, 'logo.png', true);

    expect(response.headers.get('Content-Disposition')).toBe('inline');
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect(await response.text()).toBe('PNG');
  });

  test('previews markdown as plain text', async () => {
    fetch.mockResponseOnce('# T', { headers: { 'content-type': 'text/markdown' } });

    const response = await api.download(TOKEN_MOCK, 'notes.md', true);

    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
  });

  test.each([403, 404, 500])('forwards a %s with a null body', async (status) => {
    fetch.mockResponseOnce('nope', { status });

    const response = await api.download(TOKEN_MOCK, 'file.txt');

    expect(response.status).toBe(status);
    expect(response.body).toBeNull();
  });

  test('answers an aborted call with 502 and a null body', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    const response = await api.download(TOKEN_MOCK, 'file.txt');

    expect(response.status).toBe(502);
    expect(response.body).toBeNull();
  });

  test('answers a fetch failure without a timeout cause with 502', async () => {
    fetch.mockRejectOnce(new TypeError('fetch failed'));

    const response = await api.download(TOKEN_MOCK, 'file.txt');

    expect(response.status).toBe(502);
    expect(response.body).toBeNull();
  });

  test('answers a TimeoutError with 504', async () => {
    fetch.mockRejectOnce(new DOMException('timed out', 'TimeoutError'));

    const response = await api.download(TOKEN_MOCK, 'file.txt');

    expect(response.status).toBe(504);
    expect(response.body).toBeNull();
  });

  test.each(['UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'])(
    'answers a fetch failure caused by %s with 504',
    async (code) => {
      fetch.mockRejectOnce(new TypeError('fetch failed', { cause: { code } }));

      const response = await api.download(TOKEN_MOCK, 'file.txt');

      expect(response.status).toBe(504);
      expect(response.body).toBeNull();
    },
  );
});
