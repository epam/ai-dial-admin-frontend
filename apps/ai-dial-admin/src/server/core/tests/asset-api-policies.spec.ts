import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { stripPrefix } from '@/src/server/publications/path';
import { ResourceType } from '@/src/types/resource-type';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { AssetApi } from '../asset-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

/**
 * The two policy records are platform-bucket types with one folder level (the cost object). A bucketed type sends
 * `{prefix}{bucket}/{path}`, so the still-hand-written `APPLICATION` reaches the same request when its path starts with
 * `platform/`, and a policy request equals it once the type segment is mapped. A change in how the SDK treats a path
 * then fails here instead of reaching Core as a different URL.
 */
const REFERENCE_TYPE = ResourceType.APPLICATION;
const REFERENCE_SEGMENT = 'applications';

/** [label, type, the URL segment of its `RESOURCE_TYPE_PREFIX`] */
const TYPES: Array<[string, ResourceType, string]> = [
  ['policy', ResourceType.POLICY, 'policies'],
  ['policy assignment', ResourceType.POLICY_ASSIGNMENT, 'policy_assignments'],
];

const contentPath = (type: ResourceType, path: string): string => (type === REFERENCE_TYPE ? `platform/${path}` : path);
/**
 * Only the metadata read of a platform type strips a leading `platform/`, so the SDK type gets the path as given (and
 * `AssetApi` must strip it) while the reference, which never strips, gets it already stripped.
 */
const metadataPath = (type: ResourceType, path: string): string =>
  type === REFERENCE_TYPE ? `platform/${stripPrefix(path, 'platform/')}` : path;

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
  expect(isSdkRequest(0)).toBe(false);
  return {
    reference: urlOf(0),
    sdk: urlOf(1).replace(`/${segment}/platform/`, `/${REFERENCE_SEGMENT}/platform/`),
    isSdkBacked: isSdkRequest(1),
  };
};

describe.each(TYPES)('Server :: Core :: AssetApi :: %s through the SDK', (_label, type, segment) => {
  const resourceUrl = `${CORE_TEST_URL}v1/${segment}/platform/my-res`;
  const metadataUrl = `${CORE_TEST_URL}v1/metadata/${segment}/platform`;

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('getContent reads /v1/{type}/platform/{name} with the caller token', async () => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: JSON_HEADERS });

    const content = await instance.getContent(TOKEN_MOCK, type, 'my-res');

    expect(content).toEqual({ a: 1 });
    expect(sentRequest().method).toBe('GET');
    expect(sentRequest().url).toBe(resourceUrl);
    expect(sentRequest().headers.get('authorization')).toBe('Bearer access_token_mock');
  });

  test('getContent sends If-None-Match only for a real etag', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });
    await instance.getContent(TOKEN_MOCK, type, 'my-res', '"e1"');
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });
    await instance.getContent(TOKEN_MOCK, type, 'my-res', '*');

    expect(sentRequest(0).headers.get(IF_NONE_MATCH)).toBe('"e1"');
    expect(sentRequest(1).headers.has(IF_NONE_MATCH)).toBe(false);
  });

  test('getMetadata of one resource asks for the item, non-recursively', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'my-res', nodeType: 'ITEM' }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'my-res');

    expect(sentRequest().method).toBe('GET');
    expect(sentRequest().url).toBe(`${metadataUrl}/my-res?recursive=false&limit=1000`);
  });

  test.each(['', 'platform/'])('getMetadata lists the bucket root for the path "%s"', async (path) => {
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, path, { recursive: true, nextToken: 'page-2' });

    expect(sentRequest().url).toBe(`${metadataUrl}/?recursive=true&token=page-2&limit=1000`);
  });

  test('getMetadata lists a cost-object folder with its trailing slash', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'cost-a', nodeType: 'FOLDER', items: [] }), {
      headers: JSON_HEADERS,
    });

    await instance.getMetadata(TOKEN_MOCK, type, 'cost-a/');

    expect(sentRequest().url).toBe(`${metadataUrl}/cost-a/?recursive=false&limit=1000`);
  });

  test('put without an etag or override creates with If-None-Match: * and sends the body as given', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: `${segment}/platform/my-res` }), { headers: JSON_HEADERS });

    const result = await instance.put(TOKEN_MOCK, type, 'my-res', { a: 1, nested: { b: [1, 2] } });

    expect(result.success).toBe(true);
    expect(sentRequest().method).toBe('PUT');
    expect(sentRequest().url).toBe(resourceUrl);
    expect(sentRequest().headers.get(IF_NONE_MATCH)).toBe('*');
    expect(JSON.parse(await sentBody())).toEqual({ a: 1, nested: { b: [1, 2] } });
  });

  test('put with an etag sends If-Match and no If-None-Match', async () => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await instance.put(TOKEN_MOCK, type, 'my-res', { a: 1 }, { etag: '"e1"' });

    expect(sentRequest().headers.get(IF_MATCH)).toBe('"e1"');
    expect(sentRequest().headers.has(IF_NONE_MATCH)).toBe(false);
  });

  test('put grafts the admin-format path fields for a root record and for a cost-object record', async () => {
    fetch.mockResponse(JSON.stringify({ url: 'x' }), { headers: JSON_HEADERS });

    const root = await instance.put(TOKEN_MOCK, type, 'my-res', { a: 1 });
    const nested = await instance.put(TOKEN_MOCK, type, 'cost-a/my-res', { a: 1 });

    expect((root.response as { _metadata: unknown })._metadata).toEqual({
      path: 'my-res',
      folderId: '',
      name: 'my-res',
    });
    expect((nested.response as { _metadata: unknown })._metadata).toEqual({
      path: 'cost-a/my-res',
      folderId: 'cost-a/',
      name: 'my-res',
    });
  });

  test.each([200, 204])('delete sends DELETE with If-Match and resolves to the empty text for a %i', async (status) => {
    fetch.mockResolvedValueOnce(new Response(null, { status }));

    const result = await instance.delete(TOKEN_MOCK, type, 'my-res', '"e2"');

    expect(result).toEqual({ success: true, response: '', etag: undefined });
    expect(sentRequest().method).toBe('DELETE');
    expect(sentRequest().url).toBe(resourceUrl);
    expect(sentRequest().headers.get(IF_MATCH)).toBe('"e2"');
  });

  test('getMergedWithEtag takes the etag from the metadata node, not the content response', async () => {
    fetch.mockResponseOnce(JSON.stringify({ a: 1 }), { headers: { ...JSON_HEADERS, etag: '"content-etag"' } });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'my-res', nodeType: 'ITEM', url: `${segment}/platform/my-res`, etag: 'meta-etag-1' }),
      { headers: JSON_HEADERS },
    );

    const result = await instance.getMergedWithEtag(TOKEN_MOCK, type, 'my-res');

    expect(result.success).toBe(true);
    expect(result.etag).toBe('meta-etag-1');
    expect(sentRequest(0).url).toBe(resourceUrl);
    expect(sentRequest(1).url).toBe(`${metadataUrl}/my-res?recursive=false&limit=1000`);
  });

  test.each([
    [403, undefined],
    [404, null],
    [500, null],
  ])('a content or metadata read answered with %i resolves to %s', async (status, expected) => {
    fetch.mockResponseOnce('no', { status });
    fetch.mockResponseOnce('no', { status });

    expect(await instance.getContent(TOKEN_MOCK, type, 'my-res')).toBe(expected);
    expect(await instance.getMetadata(TOKEN_MOCK, type, 'my-res')).toBe(expected);
  });

  test('the metadata query keeps its order and is byte-identical for a token of + / = and non-ASCII', async () => {
    const options = { recursive: true, nextToken: 'ab+/=é', limit: 50 };
    const { reference, sdk } = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, 'cost-a/'), options),
    );

    expect(sdk).toBe(reference);
    expect(sdk).toBe(
      `${CORE_TEST_URL}v1/metadata/applications/platform/cost-a/?recursive=true&token=ab%2B%2F%3D%C3%A9&limit=50`,
    );
  });

  test.each([
    ['content get', (t: ResourceType) => instance.getContent(TOKEN_MOCK, t, contentPath(t, 'my-res'))],
    ['metadata get', (t: ResourceType) => instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, 'my-res'))],
    [
      'root listing',
      (t: ResourceType) => instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, ''), { recursive: true, limit: 50 }),
    ],
    ['save', (t: ResourceType) => instance.put(TOKEN_MOCK, t, contentPath(t, 'my-res'), { a: 1 })],
    ['delete', (t: ResourceType) => instance.delete(TOKEN_MOCK, t, contentPath(t, 'my-res'))],
  ])('the %s request URL equals the hand-written client URL of the reference type', async (_verb, read) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, read);

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });
});

describe.each(TYPES)('Server :: Core :: AssetApi :: %s path encoding', (_label, type, segment) => {
  const NAMES: Array<[string, string]> = [
    ['a plain name', 'budget'],
    ['a percent sign', '100%'],
    ['a plus sign', 'a+b'],
    ['a query and a fragment delimiter', 'q?x#y'],
    ['an existing percent escape', 'm%20n'],
    ['a space', 'my policy'],
    ['non-ASCII letters', 'politique-é'],
    ['a cost object and a name', 'cost a/budget 1'],
    ['an encoded cost object and a plus', 'cost%20a/b+c'],
    ['a reserved sub-delimiter set', 'a;b,c[1]'],
    ['an empty path', ''],
    ['a trailing slash', 'cost-a/'],
  ];

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each(NAMES)('a content get with %s equals the hand-written URL', async (_, name) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.getContent(TOKEN_MOCK, t, contentPath(t, name)),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(NAMES)('a metadata get with %s equals the hand-written URL', async (_, name) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, name)),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(NAMES)('a save with %s equals the hand-written URL', async (_, name) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.put(TOKEN_MOCK, t, contentPath(t, name), { a: 1 }),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each(NAMES)('a delete with %s equals the hand-written URL', async (_, name) => {
    const { reference, sdk, isSdkBacked } = await readPair(type, segment, (t) =>
      instance.delete(TOKEN_MOCK, t, contentPath(t, name)),
    );

    expect(isSdkBacked).toBe(true);
    expect(sdk).toBe(reference);
  });

  test.each([
    ['100%', '100%25'],
    ['a+b', 'a%2Bb'],
    ['q?x#y', 'q%3Fx%23y'],
    ['m%20n', 'm%2520n'],
    ['my policy', 'my%20policy'],
    ['cost a/budget 1', 'cost%20a/budget%201'],
    ['cost%20a/b+c', 'cost%2520a/b%2Bc'],
  ])('the name %s reaches Core as %s', async (name, encoded) => {
    fetch.mockResponseOnce('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, type, name);

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/${segment}/platform/${encoded}`);
  });

  test('a content, save or delete path that begins with platform/ keeps that segment', async () => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, type, 'platform/x');
    await instance.put(TOKEN_MOCK, type, 'platform/x', { a: 1 });
    await instance.delete(TOKEN_MOCK, type, 'platform/x');

    expect([0, 1, 2].map(urlOf)).toEqual(Array(3).fill(`${CORE_TEST_URL}v1/${segment}/platform/platform/x`));
  });

  test('only the metadata read strips a leading platform/', async () => {
    const { reference, sdk } = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, 'platform/cost-a/x')),
    );

    expect(sdk).toBe(reference);
    expect(sdk).toBe(`${CORE_TEST_URL}v1/metadata/applications/platform/cost-a/x?recursive=false&limit=1000`);
  });

  test.each([
    ['an empty path (the root listing)', ''],
    ['platform/ (the root, as a folder tree sends it)', 'platform/'],
    ['a cost-object folder ending in a slash', 'cost-a/'],
  ])('a metadata get with %s equals the hand-written URL', async (_, path) => {
    const { reference, sdk } = await readPair(type, segment, (t) =>
      instance.getMetadata(TOKEN_MOCK, t, metadataPath(t, path)),
    );

    expect(sdk).toBe(reference);
  });
});

describe('Server :: Core :: AssetApi :: policy bulk delete', () => {
  beforeEach(() => {
    fetch.resetMocks();
  });

  test('deletes each policy path through the SDK, in order, with no If-Match', async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    await bulkDeleteAssets(instance, TOKEN_MOCK, ResourceType.POLICY, [{ path: 'cost-a/p1' }, { path: 'p2' }]);

    const urls = fetch.mock.calls.map((_, index) => urlOf(index));
    expect([0, 1].every((index) => !sentRequest(index).headers.has(IF_MATCH))).toBe(true);
    expect(urls).toEqual([`${CORE_TEST_URL}v1/policies/platform/cost-a/p1`, `${CORE_TEST_URL}v1/policies/platform/p2`]);
    expect(fetch.mock.calls.every((_, index) => sentRequest(index).method === 'DELETE')).toBe(true);
  });
});
