import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { ResourceType } from '@/src/types/resource-type';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { AssetApi } from '../asset-api';
import { ASSET_SDK_OPS } from '../asset-sdk-ops';
import { CoreSdkCallInit } from '../models';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

const instance = new AssetApi({ host: CORE_TEST_URL });

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
const sentBody = (index = 0): Promise<string> => sentRequest(index).clone().text();

/** [label, type, the URL segment of its `RESOURCE_TYPE_PREFIX`] */
const TYPES: Array<[string, ResourceType, string]> = [
  ['application', ResourceType.APPLICATION, 'applications'],
  ['toolset', ResourceType.TOOLSET, 'toolsets'],
];

/** [label, path] - the bucket is the first segment. `platform/x` is the flat, unversioned platform case. */
const PATHS: Array<[string, string]> = [
  ['a platform item', 'platform/x'],
  ['a platform item with a version', 'platform/x__1'],
  ['a custom item in a folder', 'public/f/x__1'],
  ['a nested custom item', 'bucket-a/f/g/x__2'],
  ['a folder', 'public/f/'],
  ['the root of the public bucket', 'public/'],
  ['the root of the platform bucket', 'platform/'],
];

/** [name, encoded] - a name inside the `public` bucket. */
const NAMES: Array<[string, string]> = [
  ['100%', '100%25'],
  ['a+b', 'a%2Bb'],
  ['q?x#y', 'q%3Fx%23y'],
  ['m%20n', 'm%2520n'],
  ['my name', 'my%20name'],
  ['café', 'caf%C3%A9'],
  ['f g/a b', 'f%20g/a%20b'],
];

describe.each(TYPES)('Server :: Core :: AssetApi :: %s through the SDK', (_label, type, segment) => {
  const resourceUrl = (path: string) => `${CORE_TEST_URL}v1/${segment}/${path}`;
  const metadataUrl = (path: string) => `${CORE_TEST_URL}v1/metadata/${segment}/${path}`;

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each(PATHS)('getContent of %s reads /v1/{type}/{path} with the caller token', async (_, path) => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: JSON_HEADERS });

    const content = await instance.getContent(TOKEN_MOCK, type, path);

    expect(content).toEqual({ a: 1 });
    expect(sentRequest().method).toBe('GET');
    expect(sentRequest().url).toBe(resourceUrl(path));
    expect(sentRequest().headers.get('authorization')).toBe('Bearer access_token_mock');
  });

  test.each(PATHS)('getMetadata of %s keeps recursive, token and limit in that order', async (_, path) => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, path, { recursive: true, nextToken: 'page-2', limit: 7 });

    expect(sentRequest().url).toBe(metadataUrl(`${path}?recursive=true&token=page-2&limit=7`));
  });

  test('getMetadata sends no limit when none is given and no default applies', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'ITEM' }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'public/f/x__1');

    expect(sentRequest().url).toBe(metadataUrl('public/f/x__1?recursive=false&limit=1000'));
  });

  test.each(PATHS)('put of %s creates with If-None-Match: * and an update sends If-Match', async (_, path) => {
    fetch.mockResponse(JSON.stringify({ url: `${segment}/${path}` }), { headers: JSON_HEADERS });

    await instance.put(TOKEN_MOCK, type, path, { a: 1 });
    await instance.put(TOKEN_MOCK, type, path, { a: 1 }, { etag: '"e1"' });

    expect(sentRequest(0).method).toBe('PUT');
    expect(sentRequest(0).url).toBe(resourceUrl(path));
    expect(sentRequest(0).headers.get(IF_NONE_MATCH)).toBe('*');
    expect(JSON.parse(await sentBody(0))).toEqual({ a: 1 });
    expect(sentRequest(1).url).toBe(resourceUrl(path));
    expect(sentRequest(1).headers.get(IF_MATCH)).toBe('"e1"');
    expect(sentRequest(1).headers.has(IF_NONE_MATCH)).toBe(false);
  });

  test.each(PATHS)('delete of %s sends DELETE, with If-Match only when an etag is supplied', async (_, path) => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    await instance.delete(TOKEN_MOCK, type, path, '"e2"');
    await instance.delete(TOKEN_MOCK, type, path);

    expect(sentRequest(0).method).toBe('DELETE');
    expect(sentRequest(0).url).toBe(resourceUrl(path));
    expect(sentRequest(0).headers.get(IF_MATCH)).toBe('"e2"');
    expect(sentRequest(1).headers.has(IF_MATCH)).toBe(false);
  });

  test.each(NAMES)('a name %s reaches Core as %s for every verb', async (name, encoded) => {
    const path = `public/${name}`;
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, type, path);
    await instance.getMetadata(TOKEN_MOCK, type, path);
    await instance.put(TOKEN_MOCK, type, path, { a: 1 });
    await instance.delete(TOKEN_MOCK, type, path);

    expect([0, 1, 2, 3].map((index) => sentRequest(index).url)).toEqual([
      resourceUrl(`public/${encoded}`),
      metadataUrl(`public/${encoded}?recursive=false&limit=1000`),
      resourceUrl(`public/${encoded}`),
      resourceUrl(`public/${encoded}`),
    ]);
  });

  test('a path under a bucket named like the platform bucket prefix is a custom bucket', async () => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, type, 'platformx/y');

    expect(sentRequest().url).toBe(resourceUrl('platformx/y'));
  });

  test.each([
    ['getContent', (path: string) => instance.getContent(TOKEN_MOCK, type, path)],
    ['put', (path: string) => instance.put(TOKEN_MOCK, type, path, { a: 1 })],
    ['delete', (path: string) => instance.delete(TOKEN_MOCK, type, path)],
  ])('%s of a bare bucket is sent with a trailing slash', async (_, run) => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await run('public');
    await run('platform');

    expect(sentRequest(0).url).toBe(resourceUrl('public/'));
    expect(sentRequest(1).url).toBe(resourceUrl('platform/'));
  });

  test('getMetadata of a bare bucket lists the bucket with a trailing slash', async () => {
    fetch.mockResponse(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'public', { limit: 50 });
    await instance.getMetadata(TOKEN_MOCK, type, 'platform');

    expect(sentRequest(0).url).toBe(metadataUrl('public/?recursive=false&limit=50'));
    expect(sentRequest(1).url).toBe(metadataUrl('platform/?recursive=false&limit=1000'));
  });

  test.each([
    ['getContent', () => instance.getContent(TOKEN_MOCK, type, '')],
    ['getMetadata', () => instance.getMetadata(TOKEN_MOCK, type, '')],
    ['put', () => instance.put(TOKEN_MOCK, type, '', { a: 1 })],
    ['delete', () => instance.delete(TOKEN_MOCK, type, '')],
  ])('%s of an empty path rejects naming the type and sends nothing', async (_, run) => {
    await expect(run()).rejects.toThrow(`No bucket in path for resource type: ${type}`);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('getContent with an etag answered 304 resolves null and sends If-None-Match', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 304, headers: { etag: '"e1"' } }));

    expect(await instance.getContent(TOKEN_MOCK, type, 'public/f/x__1', '"e1"')).toBeNull();
    expect(sentRequest().headers.get(IF_NONE_MATCH)).toBe('"e1"');
  });

  test.each([
    [403, undefined],
    [404, null],
    [500, null],
  ])('a content and a metadata read answered with %i resolve to %s', async (status, expected) => {
    fetch.mockResponseOnce('no', { status });
    fetch.mockResponseOnce('no', { status });

    expect(await instance.getContent(TOKEN_MOCK, type, 'public/f/x__1')).toBe(expected);
    expect(await instance.getMetadata(TOKEN_MOCK, type, 'public/f/x__1')).toBe(expected);
  });

  test('delete returns an empty string for an empty 200 and an empty 204', async () => {
    fetch.mockResolvedValueOnce(new Response('', { status: 200 }));
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

    expect(await instance.delete(TOKEN_MOCK, type, 'public/f/x__1')).toMatchObject({ success: true, response: '' });
    expect(await instance.delete(TOKEN_MOCK, type, 'platform/x')).toMatchObject({ success: true, response: '' });
  });

  test('getMergedWithEtag takes the etag from the content header', async () => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: { ...JSON_HEADERS, etag: 'content-etag' } });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'x', nodeType: 'ITEM', url: `${segment}/public/f/x__1`, etag: 'meta-etag' }),
      { headers: JSON_HEADERS },
    );

    const result = await instance.getMergedWithEtag(TOKEN_MOCK, type, 'public/f/x__1');

    expect(result.success).toBe(true);
    expect(result.etag).toBe('content-etag');
  });

  test('put grafts the admin-format identity of a platform path, which has no folder level and no version', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: `${segment}/platform/x` }), { headers: JSON_HEADERS });

    const result = await instance.put(TOKEN_MOCK, type, 'platform/x', { a: 1 });

    expect(result.response).toMatchObject({ _metadata: { path: 'platform/x', folderId: 'platform/', name: 'x' } });
    expect((result.response as { _metadata: { version?: string } })._metadata.version).toBeUndefined();
  });

  test('put grafts the admin-format identity of a custom path, with its version', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: `${segment}/public/f/x__1.0` }), { headers: JSON_HEADERS });

    const result = await instance.put(TOKEN_MOCK, type, 'public/f/x__1.0', { a: 1 });

    expect(result.response).toMatchObject({
      _metadata: { path: 'public/f/x__1.0', folderId: 'public/f/', name: 'x', version: '1.0' },
    });
  });

  test('bulkDeleteAssets deletes each path through the SDK, in order, with no If-Match', async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    await bulkDeleteAssets(instance, TOKEN_MOCK, type, [{ path: 'public/f/a__1' }, { path: 'platform/b' }]);

    expect([0, 1].map((index) => sentRequest(index).url)).toEqual([
      resourceUrl('public/f/a__1'),
      resourceUrl('platform/b'),
    ]);
    expect([0, 1].map((index) => sentRequest(index).headers.has(IF_MATCH))).toEqual([false, false]);
  });
});

/**
 * The platform and the custom operation have the same URL, so the dispatch is invisible in a request. These cases call
 * the row against a stand-in SDK and assert which operation received which arguments.
 */
describe.each([
  [
    ResourceType.APPLICATION,
    {
      get: 'getPlatformApplication',
      meta: 'getPlatformApplicationMetadata',
      save: 'savePlatformApplication',
      del: 'deletePlatformApplication',
    },
    {
      get: 'getCustomApplication',
      meta: 'getApplicationMetadata',
      save: 'saveCustomApplication',
      del: 'deleteCustomApplication',
    },
  ],
  [
    ResourceType.TOOLSET,
    {
      get: 'getPlatformToolSet',
      meta: 'getPlatformToolSetMetadata',
      save: 'savePlatformToolSet',
      del: 'deletePlatformToolSet',
    },
    { get: 'getCustomToolSet', meta: 'getToolSetMetadata', save: 'saveToolSet', del: 'deleteToolSet' },
  ],
])('Server :: Core :: ASSET_SDK_OPS :: %s dispatch', (type, platform, custom) => {
  const names = [...Object.values(platform), ...Object.values(custom)];
  const stub = () => {
    const sdk: Record<string, ReturnType<typeof vi.fn>> = {};
    names.forEach((name) => (sdk[name] = vi.fn()));
    return sdk;
  };
  const ops = () => ASSET_SDK_OPS[type]!;
  const init: CoreSdkCallInit = { headers: {}, parseAs: 'text' };
  const query = { recursive: false };

  test.each([
    ['getContent', 'get'],
    ['delete', 'del'],
  ] as const)('%s sends platform/x to the platform operation with the rest as the path', (verb, key) => {
    const sdk = stub();

    ops()[verb](sdk as never, 'platform/x', init);

    expect(sdk[platform[key]]).toHaveBeenCalledWith('x', init);
    expect(sdk[custom[key]]).not.toHaveBeenCalled();
  });

  test.each([
    ['getContent', 'get'],
    ['delete', 'del'],
  ] as const)('%s sends a path of another bucket to the custom operation with the bucket split off', (verb, key) => {
    const sdk = stub();

    ops()[verb](sdk as never, 'public/f/x__1', init);

    expect(sdk[custom[key]]).toHaveBeenCalledWith('public', 'f/x__1', init);
    expect(sdk[platform[key]]).not.toHaveBeenCalled();
  });

  test('getMetadata sends platform/ to the platform operation with an empty path and the query', () => {
    const sdk = stub();

    ops().getMetadata(sdk as never, 'platform/', query, init);

    expect(sdk[platform.meta]).toHaveBeenCalledWith('', { ...init, params: { query } });
    expect(sdk[custom.meta]).not.toHaveBeenCalled();
  });

  test('getMetadata sends public/ to the custom operation with an empty path and the query', () => {
    const sdk = stub();

    ops().getMetadata(sdk as never, 'public/', query, init);

    expect(sdk[custom.meta]).toHaveBeenCalledWith('public', '', { ...init, params: { query } });
    expect(sdk[platform.meta]).not.toHaveBeenCalled();
  });

  test('save sends the body to the platform operation for platform/x and to the custom one otherwise', () => {
    const sdk = stub();

    ops().save(sdk as never, 'platform/x', { a: 1 }, init);
    ops().save(sdk as never, 'public/x__1', { a: 1 }, init);

    expect(sdk[platform.save]).toHaveBeenCalledWith('x', { ...init, body: { a: 1 } });
    expect(sdk[custom.save]).toHaveBeenCalledWith('public', 'x__1', { ...init, body: { a: 1 } });
  });

  test('platformx/y is a custom bucket, not the platform bucket', () => {
    const sdk = stub();

    ops().getContent(sdk as never, 'platformx/y', init);

    expect(sdk[custom.get]).toHaveBeenCalledWith('platformx', 'y', init);
    expect(sdk[platform.get]).not.toHaveBeenCalled();
  });
});

describe('Server :: Core :: AssetApi :: move through the SDK', () => {
  const MOVE_URL = `${CORE_TEST_URL}v1/ops/resource/move`;

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each([
    [ResourceType.APPLICATION, 'applications/'],
    [ResourceType.TOOLSET, 'toolsets/'],
    [ResourceType.FILE, 'files/'],
    [ResourceType.PROJECT, 'projects/'],
    [ResourceType.SKILL, 'skills/'],
  ])('a %s move posts the encoded prefixed urls with overwrite false by default', async (type, prefix) => {
    fetch.mockResolvedValueOnce(new Response('', { status: 200 }));

    await instance.move(TOKEN_MOCK, type, 'public/a b/x', 'public/c d/x');

    expect(sentRequest().method).toBe('POST');
    expect(sentRequest().url).toBe(MOVE_URL);
    expect(sentRequest().headers.get('authorization')).toBe('Bearer access_token_mock');
    expect(JSON.parse(await sentBody())).toEqual({
      sourceUrl: `${prefix}public/a%20b/x`,
      destinationUrl: `${prefix}public/c%20d/x`,
      overwrite: false,
    });
  });

  test('overwrite true is sent as given', async () => {
    fetch.mockResolvedValueOnce(new Response('', { status: 200 }));

    await instance.move(TOKEN_MOCK, ResourceType.APPLICATION, 'public/x__1', 'public/y__1', true);

    expect(JSON.parse(await sentBody())).toMatchObject({ overwrite: true });
  });

  test.each([
    ['Content-Length: 0', () => new Response('', { status: 200, headers: { 'content-length': '0' } })],
    ['no length', () => new Response(null, { status: 200 })],
  ])('an empty 200 with %s resolves to the empty success envelope', async (_, response) => {
    fetch.mockResolvedValueOnce(response());

    expect(await instance.move(TOKEN_MOCK, ResourceType.APPLICATION, 'public/x__1', 'public/y__1')).toEqual({
      success: true,
      response: '',
      etag: undefined,
    });
  });

  test('an ETag header of the response is returned as the etag', async () => {
    fetch.mockResolvedValueOnce(new Response('', { status: 200, headers: { etag: '"m1"' } }));

    expect(await instance.move(TOKEN_MOCK, ResourceType.APPLICATION, 'public/x__1', 'public/y__1')).toMatchObject({
      success: true,
      etag: '"m1"',
    });
  });

  test.each([400, 403, 404, 409])('a %i answer resolves to a failure carrying the status', async (status) => {
    fetch.mockResponseOnce(JSON.stringify({ error: { message: 'nope' } }), { status, headers: JSON_HEADERS });

    expect(await instance.move(TOKEN_MOCK, ResourceType.APPLICATION, 'public/x__1', 'public/y__1')).toMatchObject({
      success: false,
      status,
    });
  });
});

describe('Server :: Core :: AssetApi :: a type with no SDK operation', () => {
  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each([ResourceType.FILE, ResourceType.SKILL, ResourceType.PROJECT, 'unknown-type' as ResourceType])(
    '%s throws synchronously from getContent, getMetadata and delete, and rejects from put, naming the type',
    async (type) => {
      expect(() => instance.getContent(TOKEN_MOCK, type, 'x')).toThrow(`No SDK operation for resource type: ${type}`);
      expect(() => instance.getMetadata(TOKEN_MOCK, type, 'x')).toThrow(`No SDK operation for resource type: ${type}`);
      expect(() => instance.delete(TOKEN_MOCK, type, 'x')).toThrow(`No SDK operation for resource type: ${type}`);
      await expect(instance.put(TOKEN_MOCK, type, 'x', { a: 1 })).rejects.toThrow(
        `No SDK operation for resource type: ${type}`,
      );
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
