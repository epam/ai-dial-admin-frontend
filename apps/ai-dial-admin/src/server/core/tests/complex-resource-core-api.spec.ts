import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { ResourceType } from '@/src/types/resource-type';
import { ComplexResourceCoreApi, ComplexResourceGroup } from '../complex-resource-core-api';
import { PROJECT_SDK_OPS, SKILL_SDK_OPS } from '../complex-resource-sdk-ops';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
const sentHeaders = (index = 0): Headers => new Headers(fetch.mock.calls[index][1]?.headers);
const headerNames = (index = 0): string[] => [...sentHeaders(index).keys()].sort();

/** [label, group, the group's URL segment] */
const GROUPS: Array<[string, ComplexResourceGroup, string]> = [
  [
    'skills',
    {
      type: ResourceType.SKILL,
      manifestFile: 'SKILL.md',
      sdkOps: SKILL_SDK_OPS,
    },
    'skills',
  ],
  [
    'projects',
    {
      type: ResourceType.PROJECT,
      manifestFile: 'PROJECT.md',
      sdkOps: PROJECT_SDK_OPS,
    },
    'projects',
  ],
];

/** [label, path, the path as it reaches Core] - the bucket is the first segment. */
const PATHS: Array<[string, string, string]> = [
  ['a resource in the public bucket', 'public/a', 'public/a'],
  ['a nested resource in a custom bucket', 'bucket-a/f/a', 'bucket-a/f/a'],
  [
    'a nested path with a space, non-ASCII, %, +, ? and #',
    'public/a b/ключ/100%/a+b/c?d#e',
    'public/a%20b/%D0%BA%D0%BB%D1%8E%D1%87/100%25/a%2Bb/c%3Fd%23e',
  ],
  // The SDK builds a `Request`, which resolves dot-segments, as `fetch` resolves a string URL.
  ['a path with a dot-segment', 'public/a/./b', 'public/a/b'],
  ['a path with a parent segment', 'public/a/../b', 'public/b'],
];

/** Exposes the protected operations so the shared client is exercised without a group subclass. */
class TestApi extends ComplexResourceCoreApi {
  constructor(group: ComplexResourceGroup) {
    super({ host: CORE_TEST_URL }, group);
  }

  metadata = (path: string) => this.getResourceMetadata(TOKEN_MOCK, path);
  files = (path: string) => this.getResourceFiles(TOKEN_MOCK, path);
  create = (path: string, content: string) => this.createResource(TOKEN_MOCK, path, content);
  createFolder = (path: string) => this.createResourceFolder(TOKEN_MOCK, path);
  remove = (path: string, etag: string) => this.deleteResource(TOKEN_MOCK, path, etag);
  removeFolder = (path: string, etag = '"e1"') => this.deleteResourceFolder(TOKEN_MOCK, path, etag);
  removeFile = (path: string, file: string, etag?: string) => this.deleteResourceFile(TOKEN_MOCK, path, file, etag);
  list = (path: string, options?: { nextToken?: string; limit?: number; recursive?: boolean }) =>
    this.listResourceMetadata(TOKEN_MOCK, path, options);
  manifest = (path: string) => this.getManifestContent(TOKEN_MOCK, path);
  upload = (path: string, file: string, content: File, options?: { overwrite?: boolean }) =>
    this.uploadResourceFile(TOKEN_MOCK, path, file, content, options);
  download = (path: string, file: string) => this.downloadResourceFile(TOKEN_MOCK, path, file);
  preview = (path: string, file: string) => this.previewResourceFile(TOKEN_MOCK, path, file);
}

describe.each(GROUPS)('Server :: Core :: ComplexResourceCoreApi :: %s group', (_name, group, segment) => {
  const api = new TestApi(group);
  const contentUrl = (path: string) => `${CORE_TEST_URL}v2/${segment}/${path}`;
  const metadataUrl = (path: string) => `${CORE_TEST_URL}v2/metadata/${segment}/${path}`;
  let append: MockInstance<FormData['append']>;

  beforeEach(() => {
    fetch.resetMocks();
    // jsdom's `File` does not serialize through undici, so the parts are read where the client builds the form.
    append = vi.spyOn(FormData.prototype, 'append');
  });

  afterEach(() => {
    append.mockRestore();
  });

  const expectSingleFilePart = async (name: string, type: string) => {
    expect(append).toHaveBeenCalledOnce();
    const [field, value] = append.mock.calls[0];
    expect(field).toBe('file');
    expect((value as File).name).toBe(name);
    expect((value as File).type).toBe(type);
    const body = await sentRequest().clone().text();
    expect(body.match(/name="file"/g)).toHaveLength(1);
    expect(body).toContain(`Content-Type: ${type}`);
  };

  describe('URLs', () => {
    test.each(PATHS)(
      'getResourceMetadata of %s reads the item and its recursive files listing',
      async (_, path, sent) => {
        fetch.mockResponse(JSON.stringify({ nodeType: 'ITEM', items: [] }), JSON_HEADERS);

        await api.metadata(path);

        const calls = fetch.mock.calls.map((_call, index) => sentRequest(index));
        expect(calls.map((request) => request.method)).toEqual(['GET', 'GET']);
        expect(calls.map((request) => request.url).sort()).toEqual(
          [metadataUrl(sent), metadataUrl(`${sent}/files/?recursive=true`)].sort(),
        );
      },
    );

    test.each(PATHS)(
      'listResourceMetadata of %s keeps recursive, token and limit in that order',
      async (_, path, sent) => {
        fetch.mockResponse(JSON.stringify({ items: [] }), JSON_HEADERS);

        await api.list(path);
        await api.list(path, { nextToken: 'page-2', limit: 7, recursive: true });

        expect(sentRequest(0).url).toBe(metadataUrl(`${sent}?recursive=false&limit=1000`));
        expect(sentRequest(1).url).toBe(metadataUrl(`${sent}?recursive=true&token=page-2&limit=7`));
        expect(sentRequest(0).method).toBe('GET');
      },
    );

    test.each(PATHS)('createResource of %s PUTs the whole-bundle route', async (_, path, sent) => {
      fetch.mockResponseOnce('');

      await api.create(path, '---\nname: a\n---\n');

      expect(sentRequest().url).toBe(contentUrl(sent));
      expect(sentRequest().method).toBe('PUT');
    });

    test.each(PATHS)('deleteResource of %s DELETEs the whole-bundle route', async (_, path, sent) => {
      fetch.mockResponseOnce('');

      await api.remove(path, '"e1"');

      expect(sentRequest().url).toBe(contentUrl(sent));
      expect(sentRequest().method).toBe('DELETE');
    });

    test.each(PATHS)('grouping folder create and delete of %s end in exactly one slash', async (_, path, sent) => {
      fetch.mockResponse('');

      await api.createFolder(path);
      await api.createFolder(`${path}/`);
      await api.removeFolder(path);
      await api.removeFolder(`${path}/`);

      expect([0, 1, 2, 3].map((index) => sentRequest(index).url)).toEqual(Array(4).fill(contentUrl(`${sent}/`)));
      expect([0, 1, 2, 3].map((index) => sentRequest(index).method)).toEqual(['PUT', 'PUT', 'DELETE', 'DELETE']);
    });

    test.each(PATHS)('per-file operations of %s target the encoded files route', async (_, path, sent) => {
      fetch.mockResponse('');
      const fileUrl = contentUrl(`${sent}/files/my%20dir/x%2B1.csv`);

      await api.upload(path, 'my dir/x+1.csv', new File(['x'], 'x+1.csv'));
      await api.removeFile(path, 'my dir/x+1.csv');
      await api.download(path, 'my dir/x+1.csv');
      await api.preview(path, 'my dir/x+1.csv');

      expect([0, 1, 2, 3].map((index) => [sentRequest(index).method, sentRequest(index).url])).toEqual([
        ['PUT', fileUrl],
        ['DELETE', fileUrl],
        ['GET', fileUrl],
        ['GET', fileUrl],
      ]);
    });

    test.each(PATHS)('getManifestContent of %s reads the group manifest file', async (_, path, sent) => {
      fetch.mockResponseOnce('body', { headers: { 'content-type': 'text/markdown' } });

      await api.manifest(path);

      expect(sentRequest().url).toBe(contentUrl(`${sent}/files/${group.manifestFile}`));
      expect(sentRequest().method).toBe('GET');
    });

    test('a bucket-only path is sent with a trailing slash', async () => {
      fetch.mockResponse(JSON.stringify({ items: [] }), JSON_HEADERS);

      await api.list('public');
      await api.list('bucket-a');

      expect(sentRequest(0).url).toBe(metadataUrl('public/?recursive=false&limit=1000'));
      expect(sentRequest(1).url).toBe(metadataUrl('bucket-a/?recursive=false&limit=1000'));
    });
  });

  describe('headers', () => {
    test('bodiless reads send only accept and the caller authorization', async () => {
      fetch.mockResponse(JSON.stringify({ items: [] }), JSON_HEADERS);

      await api.list('public/');
      await api.files('public/a');

      for (const index of [0, 1]) {
        expect(headerNames(index)).toEqual(['accept', 'authorization']);
        expect(sentHeaders(index).get('authorization')).toBe('Bearer access_token_mock');
        expect(sentHeaders(index).get('accept')).toBe('application/json');
      }
    });

    test('create sends If-None-Match: * with a single manifest part', async () => {
      fetch.mockResponseOnce('');

      await api.create('public/a', '---\nname: a\n---\n');

      expect(headerNames()).toEqual(['accept', 'authorization', 'content-type', IF_NONE_MATCH.toLowerCase()].sort());
      expect(sentHeaders().get(IF_NONE_MATCH)).toBe('*');
      expect(sentHeaders().get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      await expectSingleFilePart(group.manifestFile, 'text/markdown');
    });

    test('file upload defaults to overwrite and sends If-None-Match: * only with overwrite: false', async () => {
      fetch.mockResponse('');

      await api.upload('public/a', 'context/x.csv', new File(['x'], 'x.csv', { type: 'text/csv' }));
      await api.upload('public/a', 'context/x.csv', new File(['x'], 'x.csv', { type: 'text/csv' }), {
        overwrite: false,
      });

      expect(headerNames(0)).toEqual(['accept', 'authorization', 'content-type']);
      expect(sentHeaders(0).get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      expect(sentHeaders(1).get(IF_NONE_MATCH)).toBe('*');
    });

    test('file upload hands Core a single file part with its name and type', async () => {
      fetch.mockResponseOnce('');

      await api.upload('public/a', 'context/x.csv', new File(['x'], 'x.csv', { type: 'text/csv' }));

      await expectSingleFilePart('x.csv', 'text/csv');
    });

    test('grouping folder create sends no body and no content-type', async () => {
      fetch.mockResponseOnce('');

      await api.createFolder('public/dir');

      expect(headerNames()).toEqual(['accept', 'authorization']);
      expect(await sentRequest().clone().text()).toBe('');
    });

    test.each([
      ['deleteResource', () => api.remove('public/a', '"e1"')],
      ['deleteResourceFolder', () => api.removeFolder('public/dir', '"e1"')],
      ['deleteResourceFile', () => api.removeFile('public/a', 'x.csv', '"e1"')],
    ])('%s sends If-Match with the etag and no content-type', async (_, run) => {
      fetch.mockResponseOnce('');

      await run();

      expect(headerNames()).toEqual(['accept', 'authorization', IF_MATCH.toLowerCase()].sort());
      expect(sentHeaders().get(IF_MATCH)).toBe('"e1"');
    });

    test('deleteResourceFile without an etag sends no If-Match', async () => {
      fetch.mockResponseOnce('');

      await api.removeFile('public/a', 'x.csv');

      expect(headerNames()).toEqual(['accept', 'authorization']);
    });

    test('downloads and previews ask for any content type', async () => {
      fetch.mockResponse('content');

      await api.download('public/a', 'x.csv');
      await api.preview('public/a', 'x.csv');

      for (const index of [0, 1]) {
        expect(headerNames(index)).toEqual(['accept', 'authorization']);
        expect(sentHeaders(index).get('accept')).toBe('*/*');
      }
    });
  });

  describe('required etags', () => {
    test('delete rejects without a request when the etag is empty', async () => {
      await expect(api.remove('public/a', '')).rejects.toThrow();
      expect(fetch).not.toHaveBeenCalled();
    });

    test('folder delete rejects without a request when the etag is empty', async () => {
      await expect(api.removeFolder('public/dir/', '')).rejects.toThrow(/etag/);
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('responses', () => {
    test('files listing names stay relative to the resource root for an encoded path', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({
          items: [
            { name: 'scripts', url: `${segment}/public/a%20b/files/scripts`, nodeType: 'FOLDER' },
            { name: group.manifestFile, url: `${segment}/public/a%20b/files/${group.manifestFile}`, nodeType: 'ITEM' },
            { name: 'run it.sh', url: `${segment}/public/a%20b/files/scripts/run%20it.sh`, nodeType: 'ITEM' },
          ],
        }),
        JSON_HEADERS,
      );

      expect(await api.files('public/a b')).toEqual([{ name: group.manifestFile }, { name: 'scripts/run it.sh' }]);
    });

    test('files listing falls back to the row name without a url and skips a row with neither', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({
          items: [{ name: 'notes.txt', nodeType: 'ITEM' }, { nodeType: 'ITEM' }, { name: null, nodeType: 'ITEM' }],
        }),
        JSON_HEADERS,
      );

      expect(await api.files('public/a')).toEqual([{ name: 'notes.txt' }]);
    });

    test.each([
      [403, undefined],
      [404, null],
      [500, null],
    ])('a listing answered with %i resolves to %s', async (status, expected) => {
      fetch.mockResponseOnce('no', { status });

      expect(await api.list('public/')).toBe(expected);
    });

    test.each([
      ['text/plain', 'OK'],
      ['text/html', '<html>proxy</html>'],
    ])('a 200 files listing with a %s body is an empty list', async (contentType, body) => {
      fetch.mockResponseOnce(body, { status: 200, headers: { 'Content-Type': contentType } });

      expect(await api.files('public/a')).toEqual([]);
    });

    test.each([403, 404, 500])('a files listing answered with %i is an empty list', async (status) => {
      fetch.mockResponseOnce('no', { status });

      expect(await api.files('public/a')).toEqual([]);
    });

    test('an empty 200 listing resolves to an empty body and an empty files list', async () => {
      fetch.mockResponse('', { status: 200 });

      expect(await api.list('public/')).toBe('');
      expect(await api.files('public/a')).toEqual([]);
    });

    test('manifest content is returned as raw text, even when it looks like JSON', async () => {
      fetch.mockResponseOnce('{"name":"a"}', JSON_HEADERS);

      expect(await api.manifest('public/a')).toEqual({ success: true, response: '{"name":"a"}', etag: undefined });
    });

    test('a manifest read failure maps to an error response carrying the request id', async () => {
      fetch.mockResponseOnce('missing', { status: 404, headers: { traceparent: 'trace-1' } });

      const result = await api.manifest('public/a');

      expect(result).toMatchObject({ success: false, status: 404, errorHeader: 'Not Found', requestId: 'trace-1' });
    });

    test.each([
      [403, 'Forbidden'],
      [404, 'Not Found'],
      [409, 'Conflict'],
      [500, 'Internal Server Error'],
    ])('a create answered with %i resolves to a failed envelope', async (status, header) => {
      fetch.mockResponseOnce('Nope', { status });

      const result = await api.create('public/a', 'x');

      expect(result).toMatchObject({ success: false, status, errorHeader: header, errorMessage: 'Nope' });
    });

    test('a delete answered with an empty 200 is a success with an empty body', async () => {
      fetch.mockResponseOnce('', { status: 200 });

      expect(await api.remove('public/a', '"e1"')).toMatchObject({ success: true, response: '' });
    });

    test('a download streams the content as an attachment named by Content-Disposition', async () => {
      fetch.mockResponseOnce('content', {
        headers: { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="real.csv"' },
      });

      const response = await api.download('public/a', 'context/x.csv');

      expect(response.status).toBe(200);
      expect(response.headers.get('content-disposition')).toContain('attachment');
      expect(response.headers.get('content-disposition')).toContain('real.csv');
      expect(await response.text()).toBe('content');
    });

    test('a preview streams the content inline', async () => {
      fetch.mockResponseOnce('content', { headers: { 'content-type': 'text/csv' } });

      const response = await api.preview('public/a', 'context/x.csv');

      expect(response.headers.get('content-disposition')).toContain('inline');
    });

    test('an upstream 404 on a download is forwarded with a null body', async () => {
      fetch.mockResponseOnce('missing', { status: 404 });

      const response = await api.download('public/a', 'x.csv');

      expect(response.status).toBe(404);
      expect(response.body).toBeNull();
    });

    test('a download whose request throws answers 502', async () => {
      fetch.mockRejectOnce(new Error('connection reset'));

      const response = await api.download('public/a', 'x.csv');

      expect(response.status).toBe(502);
      expect(response.body).toBeNull();
    });
  });
});
