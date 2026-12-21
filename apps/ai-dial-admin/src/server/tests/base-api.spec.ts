import { describe, test, expect, beforeEach, vi } from 'vitest';
import { BaseApi } from '../base-api';
import { DEFAULT_ETAG, IF_MATCH } from '@/src/constants/api-headers';
import { requestRegistry } from '@/src/utils/api/request-registry';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import * as sendRequestModule from '@/src/utils/api/send-request';

describe('BaseApi request cancellation', () => {
  let api: TestApi;

  class TestApi extends BaseApi {
    // Expose protected methods for testing
    public async testSendRequest(url: string, type: string) {
      return this.sendRequest(url, type);
    }

    public async testSendActionRequest(url: string, type: string) {
      return this.sendActionRequest(url, type);
    }

    public async testPutActionWithEtag(url: string, dto: object, etag: string | undefined) {
      return this.putActionWithEtag(url, dto, TOKEN_MOCK, etag);
    }
  }

  beforeEach(() => {
    vi.clearAllMocks();
    requestRegistry.cancelAll();
    api = new TestApi({ host: 'http://test.com' });
  });

  test('sendRequest registers and unregisters controller on success', async () => {
    const registerSpy = vi.spyOn(requestRegistry, 'register');
    const unregisterSpy = vi.spyOn(requestRegistry, 'unregister');

    // Mock successful response
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response(JSON.stringify({ data: 'test' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await api.testSendRequest('/test', 'GET');

    expect(registerSpy).toHaveBeenCalledOnce();
    expect(unregisterSpy).toHaveBeenCalledOnce();

    const registeredId = registerSpy.mock.calls[0][0];
    const unregisteredId = unregisterSpy.mock.calls[0][0];
    expect(registeredId).toBe(unregisteredId);
  });

  test('sendRequest unregisters controller even on error', async () => {
    const unregisterSpy = vi.spyOn(requestRegistry, 'unregister');

    // Mock error response
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response('Server Error', {
        status: 500,
        headers: { 'content-type': 'text/plain' },
      }),
    );

    await api.testSendRequest('/test', 'GET');

    expect(unregisterSpy).toHaveBeenCalledOnce();
  });

  test('sendRequest handles AbortError gracefully', async () => {
    const unregisterSpy = vi.spyOn(requestRegistry, 'unregister');

    // Mock AbortError
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    vi.spyOn(sendRequestModule, 'sendRequest').mockRejectedValue(abortError);

    const result = await api.testSendRequest('/test', 'GET');

    expect(result).toBeNull();
    expect(unregisterSpy).toHaveBeenCalledOnce();
  });

  test('cancelAll aborts in-flight request', async () => {
    let abortController: AbortController | undefined;
    let markStarted!: () => void;
    const hasStarted = new Promise<void>((resolve) => {
      markStarted = resolve;
    });

    // Capture the AbortController passed to sendRequest and keep the request in flight until it is aborted
    vi.spyOn(sendRequestModule, 'sendRequest').mockImplementation(async (_url, _type, _headers, _dto, signal) => {
      if (signal) {
        abortController = { signal } as AbortController;
      }
      markStarted();

      await new Promise<void>((resolve) => {
        if (signal?.aborted) {
          resolve();
        }
        signal?.addEventListener('abort', () => resolve());
      });

      // If aborted, throw AbortError
      if (signal?.aborted) {
        const error = new Error('The operation was aborted');
        error.name = 'AbortError';
        throw error;
      }

      return new Response(JSON.stringify({ data: 'test' }), { status: 200 });
    });

    // Start request (don't await yet)
    const requestPromise = api.testSendRequest('/test', 'GET');

    // Cancel all requests once the request is in flight
    await hasStarted;
    requestRegistry.cancelAll();

    // Wait for request to complete
    const result = await requestPromise;

    // Should have been aborted
    expect(result).toBeNull();
    expect(abortController?.signal.aborted).toBe(true);
  });

  test('sendActionRequest handles AbortError gracefully', async () => {
    const unregisterSpy = vi.spyOn(requestRegistry, 'unregister');

    // Mock AbortError
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    vi.spyOn(sendRequestModule, 'sendRequest').mockRejectedValue(abortError);

    const result = await api.testSendActionRequest('/test', 'POST');

    expect(result).toEqual({
      success: false,
      status: 0,
      errorMessage: 'Request cancelled',
    });
    expect(unregisterSpy).toHaveBeenCalledOnce();
  });
});

describe('BaseApi putActionWithEtag', () => {
  class TestApi extends BaseApi {
    public async testPutActionWithEtag(url: string, dto: object, etag: string | undefined) {
      return this.putActionWithEtag(url, dto, TOKEN_MOCK, etag);
    }
  }

  let api: TestApi;

  beforeEach(() => {
    vi.clearAllMocks();
    api = new TestApi({ host: 'http://test.com' });
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
  });

  test('sends If-Match with the given etag when one is defined', async () => {
    await api.testPutActionWithEtag('/test', {}, 'real-etag');

    expect(sendRequestModule.sendRequest).toHaveBeenCalledWith(
      expect.anything(),
      'PUT',
      expect.objectContaining({ [IF_MATCH]: 'real-etag' }),
      expect.anything(),
      expect.anything(),
    );
  });

  test('sends If-Match: * when DEFAULT_ETAG is passed explicitly', async () => {
    await api.testPutActionWithEtag('/test', {}, DEFAULT_ETAG);

    expect(sendRequestModule.sendRequest).toHaveBeenCalledWith(
      expect.anything(),
      'PUT',
      expect.objectContaining({ [IF_MATCH]: DEFAULT_ETAG }),
      expect.anything(),
      expect.anything(),
    );
  });

  test('omits If-Match entirely when etag is undefined', async () => {
    await api.testPutActionWithEtag('/test', {}, undefined);

    const headers = (sendRequestModule.sendRequest as ReturnType<typeof vi.fn>).mock.calls[0][2];
    expect(headers).not.toHaveProperty(IF_MATCH);
  });
});

describe('BaseApi 2xx body parsing', () => {
  class TestApi extends BaseApi {
    public async testSendRequest(url: string, type = 'GET') {
      return this.sendRequest(url, type);
    }

    public async testSendActionRequest(url: string, type = 'GET') {
      return this.sendActionRequest(url, type);
    }
  }

  let api: TestApi;

  // Always pass `contentType`: a `Response` built from a string defaults to `text/plain`, which
  // would route the body through the text branch and skip the JSON parsing under test.
  const mockResponse = (body: string, contentType?: string) =>
    vi
      .spyOn(sendRequestModule, 'sendRequest')
      .mockResolvedValue(
        new Response(body, { status: 200, headers: contentType ? { 'content-type': contentType } : undefined }),
      );

  // A `Response` always gets a default content-type, so a header-less one has to be a stand-in.
  const mockResponseWithoutContentType = (body: string) =>
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue({
      status: 200,
      url: 'http://test.com/test',
      headers: new Headers(),
      text: async () => body,
    } as unknown as Response);

  beforeEach(() => {
    vi.clearAllMocks();
    api = new TestApi({ host: 'http://test.com' });
  });

  test('sendRequest returns an empty string for a non-JSON 2xx body', async () => {
    mockResponse('not json', 'application/json');

    expect(await api.testSendRequest('/test')).toBe('');
  });

  test('sendRequest returns an empty string for an empty 2xx body', async () => {
    mockResponse('', 'application/json');

    expect(await api.testSendRequest('/test')).toBe('');
  });

  test('sendRequest returns an empty string for a whitespace-only 2xx body', async () => {
    mockResponse('  \n', 'application/json');

    expect(await api.testSendRequest('/test')).toBe('');
  });

  test('sendRequest keeps a text/plain body as text even when it looks like JSON', async () => {
    mockResponse('{"a":1}', 'text/plain');

    expect(await api.testSendRequest('/test')).toBe('{"a":1}');
  });

  test('sendRequest parses a JSON body', async () => {
    mockResponse('{"a":1}', 'application/json');

    expect(await api.testSendRequest('/test')).toEqual({ a: 1 });
  });

  test('sendActionRequest returns the raw text for a non-JSON 2xx body', async () => {
    mockResponse('not json', 'application/json');

    expect(await api.testSendActionRequest('/test')).toEqual({
      success: true,
      response: 'not json',
      etag: undefined,
    });
  });

  test('sendActionRequest returns an empty string for an empty 2xx body', async () => {
    mockResponse('', 'application/json');

    expect(await api.testSendActionRequest('/test')).toEqual({ success: true, response: '', etag: undefined });
  });

  test('sendActionRequest keeps a text/plain body as text', async () => {
    mockResponse('{"a":1}', 'text/plain');

    expect(await api.testSendActionRequest('/test')).toEqual({
      success: true,
      response: '{"a":1}',
      etag: undefined,
    });
  });

  test('sendActionRequest parses a JSON body', async () => {
    mockResponse('{"a":1}', 'application/json');

    expect(await api.testSendActionRequest('/test')).toEqual({
      success: true,
      response: { a: 1 },
      etag: undefined,
    });
  });

  test('sendRequest parses a JSON body that has no content-type', async () => {
    mockResponseWithoutContentType('{"a":1}');

    expect(await api.testSendRequest('/test')).toEqual({ a: 1 });
  });

  test('sendActionRequest returns the raw text for a non-JSON body that has no content-type', async () => {
    mockResponseWithoutContentType('not json');

    expect(await api.testSendActionRequest('/test')).toEqual({
      success: true,
      response: 'not json',
      etag: undefined,
    });
  });

  test('sendActionRequest turns a 2xx JSON body with an error field into a failure', async () => {
    mockResponse('{"error":"Bad","message":"boom"}', 'application/json');

    expect(await api.testSendActionRequest('/test')).toMatchObject({
      success: false,
      status: 200,
      errorHeader: 'Bad',
    });
  });

  test('a DELETE response body is returned as unparsed text', async () => {
    mockResponse('{"a":1}', 'application/json');

    expect(await api.testSendActionRequest('/test', 'DELETE')).toEqual({
      success: true,
      response: '{"a":1}',
      etag: undefined,
    });
  });
});

describe('BaseApi postDownloadAction', () => {
  class TestApi extends BaseApi {
    public testPostDownloadAction(url: string, signal?: AbortSignal) {
      return this.postDownloadAction(url, {}, TOKEN_MOCK, signal);
    }
  }

  const api = new TestApi({ host: 'http://test.com' });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('returns a JSON body as a blob under the Content-Disposition name', async () => {
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response('{"a":1}', {
        status: 200,
        headers: { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="bundle.json"' },
      }),
    );

    const res = await api.testPostDownloadAction('/download');

    expect(res.success).toBe(true);
    expect(res.response?.fileName).toBe('bundle.json');
    expect(await res.response?.blob.text()).toBe('{"a":1}');
  });

  test('reads the total count when the service sends one', async () => {
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response('id\r\n', { status: 200, headers: { 'content-type': 'text/csv', 'x-total-count': '4200' } }),
    );

    const res = await api.testPostDownloadAction('/download');

    expect(res.response?.totalCount).toBe(4200);
  });

  test('leaves the total out when the service sends none', async () => {
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response('id\r\n', { status: 200, headers: { 'content-type': 'text/csv' } }),
    );

    const res = await api.testPostDownloadAction('/download');

    expect(res.response).not.toHaveProperty('totalCount');
  });

  test('leaves the total out when the header is not a number', async () => {
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response('id\r\n', { status: 200, headers: { 'content-type': 'text/csv', 'x-total-count': 'n/a' } }),
    );

    const res = await api.testPostDownloadAction('/download');

    expect(res.response).not.toHaveProperty('totalCount');
  });

  // The caller's signal is combined with the registry's, so either one cancels the request.
  test("aborts the request when the caller's signal aborts", async () => {
    const spy = vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(new Response('', { status: 200 }));
    const caller = new AbortController();

    await api.testPostDownloadAction('/download', caller.signal);
    caller.abort();

    expect((spy.mock.calls[0][4] as AbortSignal).aborted).toBe(true);
  });

  test('returns the error envelope for a 403 instead of an empty success', async () => {
    vi.spyOn(sendRequestModule, 'sendRequest').mockResolvedValue(
      new Response(JSON.stringify({ error: 'forbidden', message: 'No access' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const res = await api.testPostDownloadAction('/download');

    expect(res).toEqual(expect.objectContaining({ success: false, status: 403 }));
    expect(res.response).toBeUndefined();
  });

  test('returns the cancelled envelope when the request is aborted', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    vi.spyOn(sendRequestModule, 'sendRequest').mockRejectedValue(abortError);

    const res = await api.testPostDownloadAction('/download');

    expect(res).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});
