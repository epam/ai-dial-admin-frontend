import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { ResourceType } from '@/src/types/resource-type';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { AssetApi } from '../asset-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

/**
 * The two policy records are platform-bucket types with one folder level (the cost object). A bare name reaches Core as
 * `/v1/{segment}/platform/{name}`. Each case asserts the expected request literally.
 */

/** [label, type, the URL segment of its `RESOURCE_TYPE_PREFIX`] */
const TYPES: Array<[string, ResourceType, string]> = [
  ['policy', ResourceType.POLICY, 'policies'],
  ['policy assignment', ResourceType.POLICY_ASSIGNMENT, 'policy_assignments'],
];

const sentCall = (index: number): unknown => fetch.mock.calls[index][0] as unknown;
const sentRequest = (index = 0): Request => sentCall(index) as Request;
const sentBody = (index = 0): Promise<string> => sentRequest(index).clone().text();
const urlOf = (index: number): string => (sentCall(index) as Request).url;

const instance = new AssetApi({ host: CORE_TEST_URL });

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

  test('the metadata query keeps its order and encodes a token of + / = and non-ASCII', async () => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'cost-a/', { recursive: true, nextToken: 'ab+/=é', limit: 50 });

    expect(urlOf(0)).toBe(
      `${CORE_TEST_URL}v1/metadata/${segment}/platform/cost-a/?recursive=true&token=ab%2B%2F%3D%C3%A9&limit=50`,
    );
  });

  test.each([
    ['content get', 'GET', 'v1/{segment}/platform/my-res', () => instance.getContent(TOKEN_MOCK, type, 'my-res')],
    [
      'metadata get',
      'GET',
      'v1/metadata/{segment}/platform/my-res?recursive=false&limit=1000',
      () => instance.getMetadata(TOKEN_MOCK, type, 'my-res'),
    ],
    [
      'root listing',
      'GET',
      'v1/metadata/{segment}/platform/?recursive=true&limit=50',
      () => instance.getMetadata(TOKEN_MOCK, type, '', { recursive: true, limit: 50 }),
    ],
    ['save', 'PUT', 'v1/{segment}/platform/my-res', () => instance.put(TOKEN_MOCK, type, 'my-res', { a: 1 })],
    ['delete', 'DELETE', 'v1/{segment}/platform/my-res', () => instance.delete(TOKEN_MOCK, type, 'my-res')],
  ])('the %s request is %s {host}/%s', async (_verb, method, template, run) => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await run();

    expect(sentRequest().method).toBe(method);
    expect(urlOf(0)).toBe(`${CORE_TEST_URL}${template.replace('{segment}', segment)}`);
  });
});

describe.each(TYPES)('Server :: Core :: AssetApi :: %s path encoding', (_label, type, segment) => {
  /** [label, name, the name as it reaches Core] */
  const NAMES: Array<[string, string, string]> = [
    ['a plain name', 'budget', 'budget'],
    ['a percent sign', '100%', '100%25'],
    ['a plus sign', 'a+b', 'a%2Bb'],
    ['a query and a fragment delimiter', 'q?x#y', 'q%3Fx%23y'],
    ['an existing percent escape', 'm%20n', 'm%2520n'],
    ['a space', 'my policy', 'my%20policy'],
    ['non-ASCII letters', 'politique-é', 'politique-%C3%A9'],
    ['a cost object and a name', 'cost a/budget 1', 'cost%20a/budget%201'],
    ['an encoded cost object and a plus', 'cost%20a/b+c', 'cost%2520a/b%2Bc'],
    ['a reserved sub-delimiter set', 'a;b,c[1]', 'a%3Bb%2Cc%5B1%5D'],
    ['an empty path', '', ''],
    ['a trailing slash', 'cost-a/', 'cost-a/'],
  ];

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each(NAMES)('a name with %s reaches Core as the encoded name for every verb', async (_, name, encoded) => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getContent(TOKEN_MOCK, type, name);
    await instance.getMetadata(TOKEN_MOCK, type, name);
    await instance.put(TOKEN_MOCK, type, name, { a: 1 });
    await instance.delete(TOKEN_MOCK, type, name);

    expect([0, 1, 2, 3].map(urlOf)).toEqual([
      `${CORE_TEST_URL}v1/${segment}/platform/${encoded}`,
      `${CORE_TEST_URL}v1/metadata/${segment}/platform/${encoded}?recursive=false&limit=1000`,
      `${CORE_TEST_URL}v1/${segment}/platform/${encoded}`,
      `${CORE_TEST_URL}v1/${segment}/platform/${encoded}`,
    ]);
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
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, 'platform/cost-a/x');

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/${segment}/platform/cost-a/x?recursive=false&limit=1000`);
  });

  test.each([
    ['an empty path (the root listing)', '', 'platform/?recursive=false&limit=1000'],
    ['platform/ (the root, as a folder tree sends it)', 'platform/', 'platform/?recursive=false&limit=1000'],
    ['a cost-object folder ending in a slash', 'cost-a/', 'platform/cost-a/?recursive=false&limit=1000'],
  ])('a metadata get with %s lists %s', async (_, path, expected) => {
    fetch.mockResponse('{}', { headers: JSON_HEADERS });

    await instance.getMetadata(TOKEN_MOCK, type, path);

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/${segment}/${expected}`);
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
