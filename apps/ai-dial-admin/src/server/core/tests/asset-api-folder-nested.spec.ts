import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { ResourceType } from '@/src/types/resource-type';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { AssetApi } from '../asset-api';
import { splitBucketPath } from '../asset-sdk-ops';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

/**
 * Prompts, conversations and aliases are bucketed: the caller's path starts with the bucket, and the SDK takes
 * `(bucket, path)`. A bucketed type sends `{prefix}{path}`, so the still-hand-written `APPLICATION` reaches the same
 * request for the same path, and a request of these types equals it once the type segment is mapped. A change in how
 * the SDK or the bucket split treats a path then fails here instead of reaching Core as a different URL.
 */
const REFERENCE_TYPE = ResourceType.APPLICATION;
const REFERENCE_SEGMENT = 'applications';

/** [label, type, the URL segment of its `RESOURCE_TYPE_PREFIX`] */
const TYPES: Array<[string, ResourceType, string]> = [
  ['prompt', ResourceType.PROMPT, 'prompts'],
  ['conversation', ResourceType.CONVERSATION, 'conversations'],
  ['alias', ResourceType.ALIAS, 'aliases'],
];

const sentCall = (index: number): unknown => fetch.mock.calls[index][0] as unknown;
const isSdkRequest = (index: number): boolean => typeof sentCall(index) !== 'string';
const sentRequest = (index = 0): Request => sentCall(index) as Request;
const sentBody = (index = 0): Promise<string> => sentRequest(index).clone().text();
const urlOf = (index: number): string => {
  const sent = sentCall(index);
  return typeof sent === 'string' ? sent : (sent as Request).url;
};

const instance = new AssetApi({ host: CORE_TEST_URL });

/** Runs `read` for the reference type, then for `type`, and returns both URLs in the reference's terms. */
const readPair = async (type: ResourceType, segment: string, read: (type: ResourceType) => Promise<unknown>) => {
  fetch.resetMocks();
  fetch.mockResponse('{}', { headers: JSON_HEADERS });
  await read(REFERENCE_TYPE);
  await read(type);
  // The guard: the reference must still be hand-written, or the comparison proves nothing.
  expect(isSdkRequest(0)).toBe(false);
  return {
    reference: urlOf(0),
    sdk: urlOf(1).replace(`/${segment}/`, `/${REFERENCE_SEGMENT}/`),
    isSdkBacked: isSdkRequest(1),
  };
};

/** [label, path] — both sides send the same path; the bucket is the first segment. */
const PATHS: Array<[string, string]> = [
  ['an item in a folder', 'public/f/x'],
  ['a nested folder item', 'bucket-a/f/g/x'],
  ['a folder', 'public/f/'],
  ['the root of a bucket', 'public/'],
  ['a platform item', 'platform/x'],
];

/** [name, encoded] — a name inside the `public` bucket. */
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

  test.each(PATHS)('getContent of %s equals the hand-written URL', async (_, path) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.getContent(TOKEN_MOCK, t, path),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(PATHS)('getMetadata of %s equals the hand-written URL', async (_, path) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, path, { recursive: true, nextToken: 'ab+/=é', limit: 50 }),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(PATHS)('put of %s equals the hand-written URL for a create and an update', async (_, path) => {
    const create = await readPair(type, segment, (t) => instance.put(TOKEN_MOCK, t, path, { a: 1 }));
    const update = await readPair(type, segment, (t) => instance.put(TOKEN_MOCK, t, path, { a: 1 }, { etag: '"e1"' }));

    expect(create.isSdkBacked).toBe(true);
    expect(create.sdk).toBe(create.reference);
    expect(update.isSdkBacked).toBe(true);
    expect(update.sdk).toBe(update.reference);
  });

  test.each(PATHS)('delete of %s equals the hand-written URL', async (_, path) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) => instance.delete(TOKEN_MOCK, t, path));

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(NAMES)(
    'a name %s reaches Core as %s for every verb, equal to the hand-written URL',
    async (name, encoded) => {
      const path = `public/${name}`;
      const reads = [
        (t: ResourceType) => instance.getContent(TOKEN_MOCK, t, path),
        (t: ResourceType) => instance.getMetadata(TOKEN_MOCK, t, path, { limit: 50 }),
        (t: ResourceType) => instance.put(TOKEN_MOCK, t, path, { a: 1 }),
        (t: ResourceType) => instance.delete(TOKEN_MOCK, t, path),
      ];

      for (const read of reads) {
        const { reference, sdk, isSdkBacked } = await readPair(type, segment, read);
        expect(isSdkBacked).toBe(true);
        expect(sdk).toBe(reference);
      }

      fetch.resetMocks();
      fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });
      await instance.getContent(TOKEN_MOCK, type, path);
      expect(urlOf(0)).toBe(resourceUrl(`public/${encoded}`));
    },
  );

  test('getContent reads /v1/{type}/{bucket}/{path} with the caller token', async () => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: JSON_HEADERS });

    const content = await instance.getContent(TOKEN_MOCK, type, 'bucket-a/f/x');

    expect(content).toEqual({ a: 1 });
    expect(sentRequest().method).toBe('GET');
    expect(sentRequest().url).toBe(resourceUrl('bucket-a/f/x'));
    expect(sentRequest().headers.get('authorization')).toBe('Bearer access_token_mock');
  });

  test('getMetadata of one resource asks for the item, non-recursively', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'ITEM' }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'bucket-a/f/x', { limit: 50 });

    expect(sentRequest().url).toBe(metadataUrl('bucket-a/f/x?recursive=false&limit=50'));
  });

  test('getMetadata lists a folder with recursive, token and limit in that order', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'f', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'public/f/', { recursive: true, nextToken: 'page-2', limit: 7 });

    expect(sentRequest().url).toBe(metadataUrl('public/f/?recursive=true&token=page-2&limit=7'));
  });

  test('getMetadata of a bare bucket lists the bucket with a trailing slash', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'public', { limit: 50 });

    expect(sentRequest().url).toBe(metadataUrl('public/?recursive=false&limit=50'));
  });

  test.each([
    ['getContent', (path: string) => instance.getContent(TOKEN_MOCK, type, path)],
    ['put', (path: string) => instance.put(TOKEN_MOCK, type, path, { a: 1 })],
    ['delete', (path: string) => instance.delete(TOKEN_MOCK, type, path)],
  ])('%s of a bare bucket is sent with a trailing slash', async (_, run) => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await run('public');

    expect(sentRequest().url).toBe(resourceUrl('public/'));
  });

  test('put without an etag or override creates with If-None-Match: * and sends the body', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: `${segment}/public/f/x` }), { headers: JSON_HEADERS });

    const result = await instance.put(TOKEN_MOCK, type, 'public/f/x', { a: 1 });

    expect(result.success).toBe(true);
    expect(sentRequest().method).toBe('PUT');
    expect(sentRequest().url).toBe(resourceUrl('public/f/x'));
    expect(sentRequest().headers.get(IF_NONE_MATCH)).toBe('*');
    expect(JSON.parse(await sentBody())).toMatchObject({ a: 1 });
  });

  test('put with an etag sends If-Match', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await instance.put(TOKEN_MOCK, type, 'public/f/x', { a: 1 }, { etag: '"e1"' });

    expect(sentRequest().headers.get(IF_MATCH)).toBe('"e1"');
    expect(sentRequest().headers.has(IF_NONE_MATCH)).toBe(false);
  });

  test('put grafts the admin-format path, folder and name onto a successful response', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: `${segment}/public/f/x` }), { headers: JSON_HEADERS });

    const result = await instance.put(TOKEN_MOCK, type, 'public/f/x', { a: 1 });

    expect(result.response).toMatchObject({
      url: `${segment}/public/f/x`,
      _metadata: { path: 'public/f/x', folderId: 'public/f/', name: 'x' },
    });
  });

  test('delete sends If-Match only when an etag is supplied and returns an empty string for an empty 204', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const first = await instance.delete(TOKEN_MOCK, type, 'public/f/x', '"e2"');
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await instance.delete(TOKEN_MOCK, type, 'public/f/x');

    expect(first).toMatchObject({ success: true, response: '' });
    expect(sentRequest(0).method).toBe('DELETE');
    expect(sentRequest(0).headers.get(IF_MATCH)).toBe('"e2"');
    expect(sentRequest(1).headers.has(IF_MATCH)).toBe(false);
  });

  test('delete returns an empty string for an empty 200', async () => {
    fetch.mockResolvedValueOnce(new Response('', { status: 200 }));

    expect(await instance.delete(TOKEN_MOCK, type, 'public/f/x')).toMatchObject({ success: true, response: '' });
  });

  test('getContent with an etag answered 304 resolves null and sends If-None-Match', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 304, headers: { etag: '"e1"' } }));

    expect(await instance.getContent(TOKEN_MOCK, type, 'public/f/x', '"e1"')).toBeNull();
    expect(sentRequest().headers.get(IF_NONE_MATCH)).toBe('"e1"');
  });

  test.each([
    [403, undefined],
    [404, null],
    [500, null],
  ])('a content and a metadata read answered with %i resolve to %s', async (status, expected) => {
    fetch.mockResponseOnce('no', { status });
    fetch.mockResponseOnce('no', { status });

    expect(await instance.getContent(TOKEN_MOCK, type, 'public/f/x')).toBe(expected);
    expect(await instance.getMetadata(TOKEN_MOCK, type, 'public/f/x')).toBe(expected);
  });
});

describe('Server :: Core :: AssetApi :: the bucket split', () => {
  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each([
    [ResourceType.PROMPT, 'prompts'],
    [ResourceType.CONVERSATION, 'conversations'],
  ])('an omitted list path of %s lists public/ with the default limit of 1000', async (type, segment) => {
    const pair = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, t === type ? '' : 'public/', { limit: 1000 }),
    );

    expect(pair.isSdkBacked).toBe(true);
    expect(pair.sdk).toBe(pair.reference);

    fetch.resetMocks();
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });
    await instance.getMetadata(TOKEN_MOCK, type, '');
    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/${segment}/public/?recursive=false&limit=1000`);
  });

  test.each([
    [ResourceType.PROMPT, 'prompts'],
    [ResourceType.CONVERSATION, 'conversations'],
  ])('a single-resource metadata read of %s sends limit=1000 by default', async (type, segment) => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'ITEM' }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'public/f/x');

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/${segment}/public/f/x?recursive=false&limit=1000`);
  });

  test('an alias list path is sent as given, with no default path and the default limit', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, ResourceType.ALIAS, 'platform/');

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/aliases/platform/?recursive=false&limit=1000`);
  });

  test.each(['platform/x', 'public/x'])('the alias %s keeps its bucket for every verb', async (path) => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, ResourceType.ALIAS, path);
    await instance.getMetadata(TOKEN_MOCK, ResourceType.ALIAS, path);
    await instance.put(TOKEN_MOCK, ResourceType.ALIAS, path, { a: 1 });
    await instance.delete(TOKEN_MOCK, ResourceType.ALIAS, path);

    expect([0, 1, 2, 3].map(urlOf)).toEqual([
      `${CORE_TEST_URL}v1/aliases/${path}`,
      `${CORE_TEST_URL}v1/metadata/aliases/${path}?recursive=false&limit=1000`,
      `${CORE_TEST_URL}v1/aliases/${path}`,
      `${CORE_TEST_URL}v1/aliases/${path}`,
    ]);
  });

  test.each([
    ['getContent', () => instance.getContent(TOKEN_MOCK, ResourceType.ALIAS, '')],
    ['getMetadata', () => instance.getMetadata(TOKEN_MOCK, ResourceType.ALIAS, '')],
    ['put', () => instance.put(TOKEN_MOCK, ResourceType.ALIAS, '', { a: 1 })],
    ['delete', () => instance.delete(TOKEN_MOCK, ResourceType.ALIAS, '')],
  ])('%s of an empty alias path rejects naming the type and sends nothing', async (_, run) => {
    await expect(run()).rejects.toThrow('No bucket in path for resource type: ALIAS');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('a path that starts with a slash has no bucket and rejects', async () => {
    await expect(instance.getContent(TOKEN_MOCK, ResourceType.PROMPT, '/x')).rejects.toThrow(
      'No bucket in path for resource type: PROMPT',
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('Server :: Core :: AssetApi :: folder-nested writes and merged reads', () => {
  beforeEach(() => {
    fetch.resetMocks();
  });

  test('a prompt put sends an id equal to the prefixed path through the SDK', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await instance.put(TOKEN_MOCK, ResourceType.PROMPT, 'public/f/p', { name: 'p', id: 'stale-id' });

    expect(JSON.parse(await sentBody())).toEqual({ name: 'p', id: 'prompts/public/f/p' });
  });

  test.each([
    [ResourceType.CONVERSATION, 'conversations'],
    [ResourceType.ALIAS, 'aliases'],
  ])('a %s put does not inject an id', async (type) => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await instance.put(TOKEN_MOCK, type, 'public/f/x', { name: 'x' });

    expect(JSON.parse(await sentBody())).toEqual({ name: 'x' });
  });

  test.each([
    [ResourceType.PROMPT, 'prompts'],
    [ResourceType.CONVERSATION, 'conversations'],
  ])('getMergedWithEtag of %s takes the etag from the content header', async (type, segment) => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: { ...JSON_HEADERS, etag: 'content-etag' } });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'x', nodeType: 'ITEM', url: `${segment}/public/f/x`, etag: 'meta-etag' }),
      { headers: JSON_HEADERS },
    );

    const result = await instance.getMergedWithEtag(TOKEN_MOCK, type, 'public/f/x');

    expect(result.success).toBe(true);
    expect(result.etag).toBe('content-etag');
  });

  test('getMergedWithEtag of an alias takes the etag from the metadata node', async () => {
    fetch.mockResponseOnce(JSON.stringify({ type: 'chat' }), { headers: { ...JSON_HEADERS, etag: 'content-etag' } });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'x', nodeType: 'ITEM', url: 'aliases/public/x', etag: 'meta-etag' }),
      { headers: JSON_HEADERS },
    );

    const result = await instance.getMergedWithEtag(TOKEN_MOCK, ResourceType.ALIAS, 'public/x');

    expect(result.etag).toBe('meta-etag');
    expect(result.response).toMatchObject({ type: 'chat', _metadata: { name: 'x', path: 'public/x' } });
  });

  test('bulkDeleteAssets deletes each prompt path through the SDK, in order, with no If-Match', async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    await bulkDeleteAssets(instance, TOKEN_MOCK, ResourceType.PROMPT, [{ path: 'public/f/p1' }, { path: 'public/p2' }]);

    expect([0, 1].map(urlOf)).toEqual([
      `${CORE_TEST_URL}v1/prompts/public/f/p1`,
      `${CORE_TEST_URL}v1/prompts/public/p2`,
    ]);
    expect([0, 1].map((index) => sentRequest(index).method)).toEqual(['DELETE', 'DELETE']);
    expect([0, 1].map((index) => sentRequest(index).headers.has(IF_MATCH))).toEqual([false, false]);
  });
});

describe('Server :: Core :: splitBucketPath', () => {
  test.each([
    ['public/f/g/x', { bucket: 'public', path: 'f/g/x' }],
    ['bucket-a/x', { bucket: 'bucket-a', path: 'x' }],
    ['public/f/', { bucket: 'public', path: 'f/' }],
    ['public/', { bucket: 'public', path: '' }],
    ['public', { bucket: 'public', path: '' }],
    ['public/a%2Fb/x', { bucket: 'public', path: 'a%2Fb/x' }],
  ])('splits %s on its first slash', (encodedPath, expected) => {
    expect(splitBucketPath(encodedPath, ResourceType.PROMPT)).toEqual(expected);
  });

  test.each(['', '/x'])('rejects the path "%s", which has no bucket, naming the type', (encodedPath) => {
    expect(() => splitBucketPath(encodedPath, ResourceType.ALIAS)).toThrow(
      'No bucket in path for resource type: ALIAS',
    );
  });
});
