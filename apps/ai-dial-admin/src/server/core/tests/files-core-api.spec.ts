import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_NONE_MATCH } from '@/src/constants/api-headers';
import { FilesCoreApi } from '../files-core-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };
const FILES = `${CORE_TEST_URL}v1/files/`;
const FILES_METADATA = `${CORE_TEST_URL}v1/metadata/files/`;

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
const sentHeaders = (index = 0): Headers => new Headers(fetch.mock.calls[index][1]?.headers);
const headerNames = (index = 0): string[] => [...sentHeaders(index).keys()].sort();

/** [label, path, the path as it reaches Core] - the bucket is the first segment. */
const PATHS: Array<[string, string, string]> = [
  ['a file in the public bucket', 'public/f/doc.txt', 'public/f/doc.txt'],
  ['a file in a custom bucket', 'bucket-a/publications_updates/doc.txt', 'bucket-a/publications_updates/doc.txt'],
  ['literal percent escapes and punctuation', 'public/a%20b;a&=.txt', 'public/a%2520b%3Ba%26%3D.txt'],
  [
    'a nested path with a space, non-ASCII, %, +, ? and #',
    'bucket-a/my folder/ключ/100%/a+b/c?d#e.txt',
    'bucket-a/my%20folder/%D0%BA%D0%BB%D1%8E%D1%87/100%25/a%2Bb/c%3Fd%23e.txt',
  ],
  // The SDK builds a `Request`, which resolves dot-segments, as `fetch` resolves a string URL.
  ['a path with a dot-segment', 'public/a/./b.txt', 'public/a/b.txt'],
  ['a path with a parent segment', 'public/a/../b.txt', 'public/b.txt'],
];

describe('Server :: Core :: FilesCoreApi', () => {
  const instance = new FilesCoreApi({ host: CORE_TEST_URL });
  let append: MockInstance<FormData['append']>;

  beforeEach(() => {
    fetch.resetMocks();
    // jsdom's `File` does not serialize through undici, so the parts are read where the client builds the form.
    append = vi.spyOn(FormData.prototype, 'append');
  });

  afterEach(() => {
    append.mockRestore();
  });

  describe('getFileMetadata', () => {
    test.each(PATHS)('reads the metadata endpoint for %s', async (_, path, sent) => {
      fetch.mockResponseOnce(JSON.stringify({ name: 'doc.txt', nodeType: 'ITEM' }), JSON_HEADERS);

      await instance.getFileMetadata(TOKEN_MOCK, path);

      expect(sentRequest().url).toBe(`${FILES_METADATA}${sent}?recursive=false&permissions=false&limit=1000`);
      expect(sentRequest().method).toBe('GET');
      expect(headerNames()).toEqual(['accept', 'authorization']);
      expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
    });

    test('keeps recursive, permissions, limit and token in that order when paginating', async () => {
      fetch.mockResponseOnce(JSON.stringify({ items: [] }), JSON_HEADERS);

      await instance.getFileMetadata(TOKEN_MOCK, 'public/f/', true, 'page-2');

      expect(sentRequest().url).toBe(
        `${FILES_METADATA}public/f/?recursive=true&permissions=false&limit=1000&token=page-2`,
      );
    });

    test('a bucket-only path is sent with a trailing slash', async () => {
      fetch.mockResponse(JSON.stringify({ items: [] }), JSON_HEADERS);

      await instance.getFileMetadata(TOKEN_MOCK, 'public');

      expect(sentRequest().url).toBe(`${FILES_METADATA}public/?recursive=false&permissions=false&limit=1000`);
    });

    test('returns the parsed node', async () => {
      fetch.mockResponseOnce(JSON.stringify({ name: 'doc.txt', nodeType: 'ITEM' }), JSON_HEADERS);

      expect(await instance.getFileMetadata(TOKEN_MOCK, 'public/doc.txt')).toEqual({
        name: 'doc.txt',
        nodeType: 'ITEM',
      });
    });

    test.each([
      [403, undefined],
      [404, null],
      [500, null],
    ])('a read answered with %i resolves to %s', async (status, expected) => {
      fetch.mockResponseOnce('no', { status });

      expect(await instance.getFileMetadata(TOKEN_MOCK, 'public/doc.txt')).toBe(expected);
    });

    test('an empty 200 resolves to an empty body', async () => {
      fetch.mockResponseOnce('', { status: 200 });

      expect(await instance.getFileMetadata(TOKEN_MOCK, 'public/doc.txt')).toBe('');
    });
  });

  describe('uploadFile', () => {
    test.each(PATHS)('PUTs multipart form data with a "file" part for %s', async (_, path, sent) => {
      fetch.mockResponseOnce(JSON.stringify({ success: true }), JSON_HEADERS);
      const file = new File(['data'], 'doc.txt', { type: 'text/plain' });

      await instance.uploadFile(TOKEN_MOCK, path, file);

      expect(sentRequest().url).toBe(`${FILES}${sent}`);
      expect(sentRequest().method).toBe('PUT');
      expect(sentHeaders().get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      expect(append).toHaveBeenCalledOnce();
      expect(append.mock.calls[0][0]).toBe('file');
      expect(append.mock.calls[0][1]).toMatchObject({ name: 'doc.txt', type: 'text/plain' });
    });

    test('defaults to overwrite semantics (no conflict header)', async () => {
      fetch.mockResponseOnce(JSON.stringify({ success: true }), JSON_HEADERS);

      await instance.uploadFile(TOKEN_MOCK, 'bucket/doc.txt', new File(['data'], 'doc.txt', { type: 'text/plain' }));

      expect(headerNames()).toEqual(['accept', 'authorization', 'content-type']);
    });

    test('with overwrite: false sends If-None-Match: *', async () => {
      fetch.mockResponseOnce(JSON.stringify({ success: true }), JSON_HEADERS);

      await instance.uploadFile(TOKEN_MOCK, 'bucket/doc.txt', new File(['data'], 'doc.txt'), { overwrite: false });

      expect(headerNames()).toEqual(['accept', 'authorization', 'content-type', IF_NONE_MATCH.toLowerCase()].sort());
      expect(sentHeaders().get(IF_NONE_MATCH)).toBe('*');
    });

    test.each([
      [403, 'Forbidden'],
      [404, 'Not Found'],
      [409, 'Conflict'],
      [500, 'Internal Server Error'],
    ])('an upload answered with %i resolves to a failed envelope', async (status, header) => {
      fetch.mockResponseOnce('Nope', { status, headers: { traceparent: 'trace-1' } });

      const result = await instance.uploadFile(TOKEN_MOCK, 'bucket/doc.txt', new File(['data'], 'doc.txt'));

      expect(result).toMatchObject({ success: false, status, errorHeader: header, requestId: 'trace-1' });
    });
  });

  describe('downloadFile / previewFile', () => {
    test.each(PATHS)('GETs the file route asking for any content type for %s', async (_, path, sent) => {
      fetch.mockResponse('content');

      await instance.downloadFile(TOKEN_MOCK, path, 'doc.txt');
      await instance.previewFile(TOKEN_MOCK, path, 'doc.txt');

      for (const index of [0, 1]) {
        expect(sentRequest(index).url).toBe(`${FILES}${sent}`);
        expect(sentRequest(index).method).toBe('GET');
        expect(headerNames(index)).toEqual(['accept', 'authorization']);
        expect(sentHeaders(index).get('accept')).toBe('*/*');
      }
    });

    test('a download streams the content as an attachment named by Content-Disposition', async () => {
      fetch.mockResponseOnce('content', {
        headers: { 'content-type': 'text/plain', 'content-disposition': 'attachment; filename="real.txt"' },
      });

      const response = await instance.downloadFile(TOKEN_MOCK, 'public/doc.txt', 'doc.txt');

      expect(response.status).toBe(200);
      expect(response.headers.get('content-disposition')).toContain('attachment');
      expect(response.headers.get('content-disposition')).toContain('real.txt');
      expect(await response.text()).toBe('content');
    });

    test('a preview streams the content inline', async () => {
      fetch.mockResponseOnce('content', { headers: { 'content-type': 'text/plain' } });

      const response = await instance.previewFile(TOKEN_MOCK, 'public/doc.txt', 'doc.txt');

      expect(response.headers.get('content-disposition')).toContain('inline');
    });

    test('an upstream 404 is forwarded with a null body', async () => {
      fetch.mockResponseOnce('missing', { status: 404 });

      const response = await instance.downloadFile(TOKEN_MOCK, 'public/doc.txt', 'doc.txt');

      expect(response.status).toBe(404);
      expect(response.body).toBeNull();
    });

    test('a request that throws answers 502', async () => {
      fetch.mockRejectOnce(new Error('connection reset'));

      const response = await instance.previewFile(TOKEN_MOCK, 'public/doc.txt', 'doc.txt');

      expect(response.status).toBe(502);
      expect(response.body).toBeNull();
    });
  });
});
