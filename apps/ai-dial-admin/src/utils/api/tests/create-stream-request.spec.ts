import { expect, test, describe, vi, beforeEach } from 'vitest';

import { NextAuthToken } from '@/src/models/auth';

import {
  streamRequest,
  createReadableStream,
  getContentType,
  buildFilenameDisposition,
  toStreamResponse,
} from '../create-stream-request';
import { sendRequest } from '../send-request';

vi.mock('../send-request', () => ({
  sendRequest: vi.fn(),
}));

describe('Utils :: api :: streamRequest', () => {
  const mockToken: NextAuthToken = {
    access_token: 'token',
    providerId: 'keycloak',
    userId: 'user-1',
    refreshToken: 'refresh',
  };
  const mockUrl = 'https://example.com/file';
  const mockFileName = 'file.txt';

  const createMockReadableStream = (): ReadableStream<Uint8Array> =>
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([72, 73])); // "HI"
        controller.close();
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should return a Response with streamed content and inline header', async () => {
    const mockStream = createMockReadableStream();
    const mockResponse = new Response(mockStream);

    vi.mocked(sendRequest).mockResolvedValue(mockResponse);

    const response = await streamRequest(mockUrl, mockFileName, mockToken, true);

    expect(sendRequest).toHaveBeenCalledWith(mockUrl, 'GET', expect.any(Object));

    expect(response).toBeInstanceOf(Response);
    expect(response.headers.get('Content-Disposition')).toBe('inline');
  });

  test('should return a Response with streamed content and attachment header', async () => {
    const mockStream = createMockReadableStream();
    const mockResponse = new Response(mockStream);

    vi.mocked(sendRequest).mockResolvedValue(mockResponse);

    const response = await streamRequest(mockUrl, mockFileName, mockToken, false);

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="${mockFileName}"; filename*=UTF-8''${mockFileName}`,
    );
  });

  test('does not throw for a filename with a character outside the Latin1 range (regression)', async () => {
    // Headers values must be ByteString-safe; a raw `filename=<name with U+2122>` used to throw
    // "Cannot convert argument to a ByteString" at headers.append, which the surrounding
    // try/catch swallowed into a promise that never resolves — hanging any caller awaiting it.
    const mockStream = createMockReadableStream();
    const mockResponse = new Response(mockStream);
    vi.mocked(sendRequest).mockResolvedValue(mockResponse);

    const response = await streamRequest(mockUrl, 'Brand™.txt', mockToken, false);

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="Brand_.txt"; filename*=UTF-8''Brand%E2%84%A2.txt`,
    );
  });

  test('uses the backend response filename over the caller-supplied fallback (e.g. ZIP export)', async () => {
    const mockStream = createMockReadableStream();
    const mockResponse = new Response(mockStream, {
      headers: { 'Content-Disposition': 'attachment; filename="dataset_123_export.zip"' },
    });

    vi.mocked(sendRequest).mockResolvedValue(mockResponse);

    const response = await streamRequest(mockUrl, 'dataset_123_export.csv', mockToken, false);

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="dataset_123_export.zip"; filename*=UTF-8''dataset_123_export.zip`,
    );
    expect(response.headers.get('Content-Type')).toBe('application/zip');
  });

  test('forwards the backend response Content-Type as-is when present', async () => {
    const mockStream = createMockReadableStream();
    const mockResponse = new Response(mockStream, { headers: { 'Content-Type': 'application/zip' } });

    vi.mocked(sendRequest).mockResolvedValue(mockResponse);

    const response = await streamRequest(mockUrl, mockFileName, mockToken, false);

    expect(response.headers.get('Content-Type')).toBe('application/zip');
  });

  test.each(['text/markdown', 'text/markdown; charset=utf-8', 'application/octet-stream', undefined])(
    'serves Markdown previews as plain text when the backend Content-Type is %s',
    async (contentType) => {
      const mockResponse = new Response(createMockReadableStream(), {
        headers: contentType ? { 'Content-Type': contentType } : {},
      });
      vi.mocked(sendRequest).mockResolvedValue(mockResponse);

      const response = await streamRequest(mockUrl, 'notes.MD', mockToken, true);

      expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
      expect(response.headers.get('Content-Disposition')).toBe('inline');
      expect(await response.text()).toBe('HI');
    },
  );

  test('preserves the Markdown content type and filename for downloads', async () => {
    vi.mocked(sendRequest).mockResolvedValue(
      new Response(createMockReadableStream(), { headers: { 'Content-Type': 'text/markdown' } }),
    );

    const response = await streamRequest(mockUrl, 'notes.md', mockToken, false);

    expect(response.headers.get('Content-Type')).toBe('text/markdown');
    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="notes.md"; filename*=UTF-8''notes.md`,
    );
  });

  test('preserves the JSON content type for previews', async () => {
    vi.mocked(sendRequest).mockResolvedValue(
      new Response(createMockReadableStream(), { headers: { 'Content-Type': 'application/json' } }),
    );

    const response = await streamRequest(mockUrl, 'data.json', mockToken, true);

    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(response.headers.get('Content-Disposition')).toBe('inline');
  });

  describe('preview of a file whose backend Content-Type is generic', () => {
    test.each([
      ['logo.png', 'application/octet-stream', 'image/png'],
      ['logo.PNG', 'application/octet-stream; charset=binary', 'image/png'],
      ['paper.pdf', undefined, 'application/pdf'],
    ])('serves %s (%s) as %s so nosniff does not block it', async (fileName, upstream, expected) => {
      vi.mocked(sendRequest).mockResolvedValue(
        new Response(createMockReadableStream(), { headers: upstream ? { 'Content-Type': upstream } : {} }),
      );

      const response = await streamRequest(mockUrl, fileName, mockToken, true);

      expect(response.headers.get('Content-Type')).toBe(expected);
    });

    test('keeps the generic type when the extension is unknown', async () => {
      vi.mocked(sendRequest).mockResolvedValue(
        new Response(createMockReadableStream(), { headers: { 'Content-Type': 'application/octet-stream' } }),
      );

      const response = await streamRequest(mockUrl, 'blob.unknownext', mockToken, true);

      expect(response.headers.get('Content-Type')).toBe('application/octet-stream');
    });

    test('keeps a specific backend type for a preview', async () => {
      vi.mocked(sendRequest).mockResolvedValue(
        new Response(createMockReadableStream(), { headers: { 'Content-Type': 'image/webp' } }),
      );

      const response = await streamRequest(mockUrl, 'logo.png', mockToken, true);

      expect(response.headers.get('Content-Type')).toBe('image/webp');
    });

    test('leaves the backend type alone for a download', async () => {
      vi.mocked(sendRequest).mockResolvedValue(
        new Response(createMockReadableStream(), { headers: { 'Content-Type': 'application/octet-stream' } }),
      );

      const response = await streamRequest(mockUrl, 'logo.png', mockToken, false);

      expect(response.headers.get('Content-Type')).toBe('application/octet-stream');
    });
  });

  describe('getContentType', () => {
    test('returns null for unknown extension', () => {
      expect(getContentType('file.unknown')).toBe(null);
    });

    test('returns "image/svg+xml" for unknown extension', () => {
      expect(getContentType('file.svg')).toBe('image/svg+xml');
    });
  });

  describe('buildFilenameDisposition', () => {
    test('leaves a plain ASCII filename unchanged in both parts', () => {
      expect(buildFilenameDisposition('doc.txt')).toBe(`filename="doc.txt"; filename*=UTF-8''doc.txt`);
    });

    test('substitutes a non-Latin1 character in the ASCII fallback but preserves it percent-encoded', () => {
      expect(buildFilenameDisposition('Brand™.txt')).toBe(`filename="Brand_.txt"; filename*=UTF-8''Brand%E2%84%A2.txt`);
    });

    test('escapes a double quote in the ASCII fallback', () => {
      expect(buildFilenameDisposition('a"b.txt')).toBe(`filename="a'b.txt"; filename*=UTF-8''a%22b.txt`);
    });
  });

  describe('createReadableStream', () => {
    test('returns a ReadableStream instance', () => {
      const mockStream = {
        getReader: () => ({
          read: vi.fn().mockResolvedValue({ done: true }),
        }),
      };
      const result = createReadableStream(mockStream as any);
      expect(result).toBeInstanceOf(ReadableStream);
    });
  });

  describe('streamRequest error handling', () => {
    test('forwards an upstream failure status instead of streaming an empty 200', async () => {
      vi.mocked(sendRequest).mockResolvedValue(new Response(null, { status: 404 }));

      const response = await streamRequest(mockUrl, 'doc.pdf', mockToken, true);

      expect(response.status).toBe(404);
      expect(response.headers.get('Content-Type')).toBeNull();
      expect(response.headers.get('Content-Disposition')).toBeNull();
    });

    test('returns promise resolving to null on error', async () => {
      vi.mocked(sendRequest).mockImplementation(() => {
        throw new Error('fail');
      });
      const promise = streamRequest('url', 'file.txt', mockToken, true);
      expect(promise).toBeInstanceOf(Promise);
    });

    test('never settles when the request throws', async () => {
      vi.mocked(sendRequest).mockRejectedValue(new Error('fail'));
      const sentinel = Symbol('pending');

      const winner = await Promise.race([streamRequest('url', 'file.txt', mockToken, true), Promise.resolve(sentinel)]);

      expect(winner).toBe(sentinel);
    });
  });
});

describe('Utils :: api :: toStreamResponse', () => {
  const body = (): ReadableStream<Uint8Array> =>
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([72, 73]));
        controller.close();
      },
    });
  const upstream = (headers: Record<string, string> = {}): Response => new Response(body(), { headers });

  test('forwards a non-ok status with a null body', () => {
    const response = toStreamResponse(new Response('nope', { status: 500 }), 'file.txt');

    expect(response.status).toBe(500);
    expect(response.body).toBeNull();
  });

  test('takes the file name from Content-Disposition', () => {
    const response = toStreamResponse(upstream({ 'Content-Disposition': 'attachment; filename="real.zip"' }), 'x.txt');

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="real.zip"; filename*=UTF-8''real.zip`,
    );
  });

  test('falls back to the given file name', () => {
    const response = toStreamResponse(upstream(), 'fallback.txt');

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="fallback.txt"; filename*=UTF-8''fallback.txt`,
    );
  });

  test('previews markdown as utf-8 plain text', () => {
    const response = toStreamResponse(upstream({ 'Content-Type': 'text/markdown' }), 'notes.md', true);

    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
  });

  test.each([['application/octet-stream'], [undefined]])('replaces a %s preview type with the file type', (type) => {
    const response = toStreamResponse(upstream(type ? { 'Content-Type': type } : {}), 'logo.png', true);

    expect(response.headers.get('Content-Type')).toBe('image/png');
  });

  test('serves a preview inline', async () => {
    const response = toStreamResponse(upstream(), 'file.txt', true);

    expect(response.headers.get('Content-Disposition')).toBe('inline');
    expect(await response.text()).toBe('HI');
  });

  test('builds filename*= for a non-ASCII name', () => {
    const response = toStreamResponse(upstream(), 'Звіт.txt');

    expect(response.headers.get('Content-Disposition')).toBe(
      `attachment; filename="____.txt"; filename*=UTF-8''${encodeURIComponent('Звіт.txt')}`,
    );
  });
});
