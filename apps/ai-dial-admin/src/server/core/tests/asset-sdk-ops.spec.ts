import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { ResourceType } from '@/src/types/resource-type';
import { AssetApi } from '../asset-api';
import { splitBucketPath } from '@/src/server/core/asset-sdk-ops';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { 'content-type': 'application/json' };

/**
 * `MODEL` is the first type through the SDK, and the only one these cases exercise: a platform-bucket type sends
 * `/v1/models/platform/{name}`. Each case asserts the expected request literally.
 */
const urlOf = (index: number): string => (fetch.mock.calls[index][0] as unknown as Request).url;

/** [label, name, the name as it reaches Core] */
const NAMES: Array<[string, string, string]> = [
  ['a plain name', 'gpt-4', 'gpt-4'],
  ['a percent sign', '100%', '100%25'],
  ['a plus sign', 'a+b', 'a%2Bb'],
  ['a query and a fragment delimiter', 'q?x#y', 'q%3Fx%23y'],
  ['an existing percent escape', 'm%20n', 'm%2520n'],
  ['a space', 'my model', 'my%20model'],
  ['non-ASCII letters', 'modèle-é', 'mod%C3%A8le-%C3%A9'],
  ['a nested path', 'a b/c d', 'a%20b/c%20d'],
  ['a reserved sub-delimiter set', 'a;b,c[1]', 'a%3Bb%2Cc%5B1%5D'],
];

describe('Server :: Core :: AssetApi :: model request paths', () => {
  const instance = new AssetApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
    fetch.mockResponse('{}', { headers: JSON_HEADERS });
  });

  test.each(NAMES)('every verb with %s reaches Core as the encoded name', async (_, name, encoded) => {
    await instance.getContent(TOKEN_MOCK, ResourceType.MODEL, name);
    await instance.getMetadata(TOKEN_MOCK, ResourceType.MODEL, name);
    await instance.put(TOKEN_MOCK, ResourceType.MODEL, name, { a: 1 });
    await instance.delete(TOKEN_MOCK, ResourceType.MODEL, name);

    expect([0, 1, 2, 3].map(urlOf)).toEqual([
      `${CORE_TEST_URL}v1/models/platform/${encoded}`,
      `${CORE_TEST_URL}v1/metadata/models/platform/${encoded}?recursive=false&limit=1000`,
      `${CORE_TEST_URL}v1/models/platform/${encoded}`,
      `${CORE_TEST_URL}v1/models/platform/${encoded}`,
    ]);
  });

  test('a content, save or delete path that begins with platform/ keeps that segment', async () => {
    await instance.getContent(TOKEN_MOCK, ResourceType.MODEL, 'platform/x');
    await instance.put(TOKEN_MOCK, ResourceType.MODEL, 'platform/x', { a: 1 });
    await instance.delete(TOKEN_MOCK, ResourceType.MODEL, 'platform/x');

    expect([0, 1, 2].map(urlOf)).toEqual(Array(3).fill(`${CORE_TEST_URL}v1/models/platform/platform/x`));
  });

  test('only the metadata read strips a leading platform/', async () => {
    await instance.getMetadata(TOKEN_MOCK, ResourceType.MODEL, 'platform/x');

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/models/platform/x?recursive=false&limit=1000`);
  });

  test.each([
    ['an empty path (the root listing)', '', 'platform/?recursive=false&limit=1000'],
    ['platform/ (the root, as a folder tree sends it)', 'platform/', 'platform/?recursive=false&limit=1000'],
    ['a folder path ending in a slash', 'x/', 'platform/x/?recursive=false&limit=1000'],
  ])('metadata get with %s lists %s', async (_, path, expected) => {
    await instance.getMetadata(TOKEN_MOCK, ResourceType.MODEL, path);

    expect(urlOf(0)).toBe(`${CORE_TEST_URL}v1/metadata/models/${expected}`);
  });

  test('the metadata query keeps its order and encodes a token of + / = and non-ASCII', async () => {
    await instance.getMetadata(TOKEN_MOCK, ResourceType.MODEL, 'x/', {
      recursive: true,
      nextToken: 'ab+/=é',
      limit: 50,
    });

    expect(urlOf(0)).toBe(
      `${CORE_TEST_URL}v1/metadata/models/platform/x/?recursive=true&token=ab%2B%2F%3D%C3%A9&limit=50`,
    );
  });

  test("a token with a space or ~ ! ' ( ) * is sent and decodes to the same value", async () => {
    const token = "a b~!'()*&?#";

    await instance.getMetadata(TOKEN_MOCK, ResourceType.MODEL, '', { nextToken: token });

    expect(new URL(urlOf(0)).searchParams.get('token')).toBe(token);
    expect([...new URL(urlOf(0)).searchParams.keys()]).toEqual(['recursive', 'token', 'limit']);
  });
});

describe('Server :: Core :: AssetApi :: a 304 on a conditional read', () => {
  const instance = new AssetApi({ host: CORE_TEST_URL });
  const notModified = () => new Response(null, { status: 304, headers: { etag: '"e1"', traceparent: 'trace-304' } });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each([
    ['a model', ResourceType.MODEL, 'm'],
    ['an application', ResourceType.APPLICATION, 'platform/r'],
    ['a toolset', ResourceType.TOOLSET, 'platform/r'],
  ])('getMergedWithEtag of %s fails with the literal 304 envelope', async (_, type, path) => {
    fetch.mockResolvedValueOnce(notModified());
    const sdk = await instance.getMergedWithEtag(TOKEN_MOCK, type, path, '"e1"');

    expect(sdk).toEqual({
      success: false,
      status: 304,
      etag: '"e1"',
      requestId: 'trace-304',
      errorMessage: 'Error status: 304',
      errorHeader: 'Request error',
    });
    expect(fetch.mock.calls).toHaveLength(1);
  });

  test.each([
    ['a model', ResourceType.MODEL, 'm'],
    ['an application', ResourceType.APPLICATION, 'platform/r'],
    ['a toolset', ResourceType.TOOLSET, 'platform/r'],
  ])('getContent of %s with an etag resolves null', async (_, type, path) => {
    fetch.mockResolvedValueOnce(notModified());

    expect(await instance.getContent(TOKEN_MOCK, type, path, '"e1"')).toBeNull();
  });
});

describe('splitBucketPath', () => {
  test('splits a nested path at its first segment, keeping the rest whole', () => {
    expect(splitBucketPath('public/a%20b/c/d.txt', ResourceType.FILE)).toEqual({
      bucket: 'public',
      path: 'a%20b/c/d.txt',
    });
  });

  test('keeps a trailing slash on the rest of a folder path', () => {
    expect(splitBucketPath('bucket-a/folder/', ResourceType.SKILL)).toEqual({ bucket: 'bucket-a', path: 'folder/' });
  });

  test('gives an empty path for a path that is only a bucket', () => {
    expect(splitBucketPath('public', ResourceType.PROJECT)).toEqual({ bucket: 'public', path: '' });
  });

  test('rejects an empty path naming the resource type', () => {
    expect(() => splitBucketPath('', ResourceType.FILE)).toThrow('No bucket in path for resource type: FILE');
  });
});
