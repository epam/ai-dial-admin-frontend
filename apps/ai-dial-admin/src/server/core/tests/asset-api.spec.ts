import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { ResourceType } from '@/src/types/resource-type';
import { AssetApi } from '../asset-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

/** The SDK hands `fetch` a `Request` (which needs an absolute host), so read its `url`, `method` and `headers`. */
const sentUrl = (index: number): string => (fetch.mock.calls[index][0] as unknown as Request).url;
const sentRequest = (index: number): Request => fetch.mock.calls[index][0] as unknown as Request;

describe('Server :: Core :: AssetApi', () => {
  const sdkInstance = new AssetApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('getMetadata calls the per-type metadata endpoint with recursive flag', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'ITEM', items: [] }));

    await sdkInstance.getMetadata(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/x', { recursive: true });

    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/metadata/toolsets/folder/x?recursive=true&limit=1000`);
  });

  test('getMetadata defaults path to public/ for conversation and prompt when omitted', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'x', nodeType: 'FOLDER', items: [] }));
    await sdkInstance.getMetadata(TOKEN_MOCK, ResourceType.CONVERSATION, '');
    expect(sentUrl(0)).toContain('/v1/metadata/conversations/public/');
  });

  test('getMetadata does not default an omitted path for an application: it has no bucket, so nothing is sent', async () => {
    await expect(sdkInstance.getMetadata(TOKEN_MOCK, ResourceType.APPLICATION, '')).rejects.toThrow(
      'No bucket in path for resource type: APPLICATION',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  test('getMetadata strips the redundant platform root segment for a platform-bucket type (already baked into the prefix)', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'platform', nodeType: 'FOLDER', items: [] }));
    await sdkInstance.getMetadata(TOKEN_MOCK, ResourceType.POLICY, 'platform/');
    expect(sentUrl(0)).toContain('/v1/metadata/policies/platform/?');
    expect(sentUrl(0)).not.toContain('platform/platform');
  });

  test('getMetadata leaves a bare item path (no platform segment) unchanged for a platform-bucket type', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'my-policy', nodeType: 'ITEM' }));
    await sdkInstance.getMetadata(TOKEN_MOCK, ResourceType.POLICY, 'my-policy');
    expect(sentUrl(0)).toContain('/v1/metadata/policies/platform/my-policy');
  });

  test('list maps both ITEM and FOLDER nodes into resource info rows, tagged with nodeType and bucket', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({
        name: 'folder',
        nodeType: 'FOLDER',
        items: [
          { name: 'a', nodeType: 'ITEM', url: 'prompts/folder/a__1.0', author: 'me', updatedAt: 123, bucket: 'public' },
          { name: 'sub', nodeType: 'FOLDER', url: 'prompts/folder/sub/', bucket: 'platform' },
        ],
      }),
      { headers: { 'content-type': 'application/json' } },
    );

    const result = await sdkInstance.list(TOKEN_MOCK, ResourceType.PROMPT, 'folder/');

    // Prompts are versionless: `a__1.0` is the name verbatim, no version grafted.
    expect(result).toEqual([
      {
        name: 'a__1.0',
        folderId: 'folder/',
        path: 'folder/a__1.0',
        author: 'me',
        updatedAt: '123',
        nodeType: 'item',
        bucket: 'public',
      },
      {
        name: 'sub',
        folderId: 'folder/',
        path: 'folder/sub/',
        version: undefined,
        author: undefined,
        updatedAt: undefined,
        nodeType: 'folder',
        bucket: 'platform',
      },
    ]);
  });

  test('getContent sends If-None-Match when an etag is supplied', async () => {
    fetch.mockResponseOnce(JSON.stringify({ content: 'hi' }));
    await sdkInstance.getContent(TOKEN_MOCK, ResourceType.PROMPT, 'folder/a__1.0', 'etag-1');
    expect(sentRequest(0).headers.get(IF_NONE_MATCH)).toBe('etag-1');
  });

  test('getMerged combines content and metadata using the type mapper', async () => {
    fetch.mockResponseOnce(JSON.stringify({ content: 'hello' }), {
      headers: { 'content-type': 'application/json' },
    });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'a__1.0', nodeType: 'ITEM', url: 'prompts/folder/a__1.0', author: 'me', updatedAt: 5 }),
      { headers: { 'content-type': 'application/json' } },
    );

    const result = await sdkInstance.getMerged(TOKEN_MOCK, ResourceType.PROMPT, 'folder/a__1.0');

    expect(result).toMatchObject({
      content: 'hello',
      _metadata: {
        name: 'a__1.0',
        folderId: 'folder/',
        path: 'folder/a__1.0',
        author: 'me',
        updatedAt: '5',
      },
    });
    expect((result as { _metadata?: { version?: string } })._metadata?.version).toBeUndefined();
  });

  test('getMergedWithEtag returns the merged resource plus the content resource etag', async () => {
    fetch.mockResponseOnce(JSON.stringify({ content: 'hello' }), {
      headers: { 'content-type': 'application/json', etag: 'etag-9' },
    });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'a__1.0', nodeType: 'ITEM', url: 'prompts/folder/a__1.0', author: 'me', updatedAt: 5 }),
      { headers: { 'content-type': 'application/json' } },
    );

    const result = await sdkInstance.getMergedWithEtag(TOKEN_MOCK, ResourceType.PROMPT, 'folder/a__1.0');

    expect(result.success).toBe(true);
    expect(result.etag).toBe('etag-9');
    expect(result.response).toMatchObject({ content: 'hello', _metadata: { name: 'a__1.0' } });
    expect((result.response as { _metadata?: { version?: string } })._metadata?.version).toBeUndefined();
  });

  test('getMergedWithEtag reads the etag from metadata for an unversioned type (Alias), not the content response', async () => {
    fetch.mockResponseOnce(JSON.stringify({ type: 'chat' }), {
      headers: { 'content-type': 'application/json' },
    });
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'my-alias', nodeType: 'ITEM', url: 'aliases/platform/my-alias', etag: 'meta-etag-1' }),
      { headers: { 'content-type': 'application/json' } },
    );

    const result = await sdkInstance.getMergedWithEtag(TOKEN_MOCK, ResourceType.ALIAS, 'platform/my-alias');

    expect(result.success).toBe(true);
    expect(result.etag).toBe('meta-etag-1');
    expect(result.response).toMatchObject({
      type: 'chat',
      _metadata: { name: 'my-alias', path: 'platform/my-alias', folderId: 'platform/' },
    });
  });

  test('getMergedWithEtag propagates a failed content fetch without calling metadata', async () => {
    fetch.mockResponseOnce('not found', { status: 404 });

    const result = await sdkInstance.getMergedWithEtag(TOKEN_MOCK, ResourceType.PROMPT, 'folder/missing');

    expect(result.success).toBe(false);
    expect(result.status).toBe(404);
    expect(fetch.mock.calls).toHaveLength(1);
  });

  test.each([403, 404, 500])(
    'getMergedWithEtag keeps a metadata status %i indeterminate after content succeeds',
    async (status) => {
      fetch.mockResponseOnce(JSON.stringify({ name: 'my-alias' }), {
        headers: { 'content-type': 'application/json' },
      });
      fetch.mockResponseOnce('metadata unavailable', { status });

      const result = await sdkInstance.getMergedWithEtag(TOKEN_MOCK, ResourceType.ALIAS, 'platform/my-alias');

      expect(result).toMatchObject({ success: false, errorMessage: 'Resource metadata not found' });
      expect(result.status).toBeUndefined();
    },
  );

  test('move calls the generic Core ops/resource/move endpoint with prefixed, encoded URLs', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));

    await sdkInstance.move(TOKEN_MOCK, ResourceType.PROMPT, 'folder/a__1.0', 'new folder/a__1.0', true);

    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/ops/resource/move`);
    expect(sentRequest(0).method).toBe('POST');
    const body = JSON.parse(await sentRequest(0).clone().text());
    expect(body).toEqual({
      sourceUrl: 'prompts/folder/a__1.0',
      destinationUrl: 'prompts/new%20folder/a__1.0',
      overwrite: true,
    });
  });

  test.each([
    [ResourceType.APPLICATION, 'applications/'],
    [ResourceType.TOOLSET, 'toolsets/'],
    [ResourceType.PROMPT, 'prompts/'],
    [ResourceType.FILE, 'files/'],
    [ResourceType.SKILL, 'skills/'],
  ])('copy sends encoded %s paths with overwrite to Core', async (type, prefix) => {
    fetch.mockResponseOnce('');

    await sdkInstance.copy(TOKEN_MOCK, type, 'public/source folder/item', 'public/target folder/item', true);

    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/ops/resource/copy`);
    expect(sentRequest(0).method).toBe('POST');
    expect(JSON.parse(await sentRequest(0).clone().text())).toEqual({
      sourceUrl: `${prefix}public/source%20folder/item`,
      destinationUrl: `${prefix}public/target%20folder/item`,
      overwrite: true,
    });
  });

  test('put without an etag or override rejects existing resources (If-None-Match: *)', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t__1', { name: 't' });
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/toolsets/folder/t__1`);
    expect(sentRequest(0).method).toBe('PUT');
    expect(sentRequest(0).headers.get(IF_NONE_MATCH)).toBe('*');
  });

  test.each([
    [ResourceType.TOOLSET, 'analytics_secured'],
    [ResourceType.APPLICATION, 'analytics_secured'],
  ])('put sends the analytics-secured flag of a %s unchanged', async (type, field) => {
    fetch.mockResponseOnce(JSON.stringify({}));

    await sdkInstance.put(TOKEN_MOCK, type, 'platform/x', { name: 'x', [field]: true });

    expect(JSON.parse(await sentRequest(0).clone().text())).toMatchObject({ [field]: true });
  });

  test('put sends the analytics-secured flag of a MODEL unchanged through the SDK', async () => {
    // A model goes through the SDK, which needs an absolute host and hands `fetch` a `Request`.
    fetch.mockResponseOnce(JSON.stringify({}));

    await new AssetApi({ host: CORE_TEST_URL }).put(TOKEN_MOCK, ResourceType.MODEL, 'platform/x', {
      name: 'x',
      analyticsSecured: true,
    });

    const request = fetch.mock.calls[0][0] as unknown as Request;
    expect(JSON.parse(await request.text())).toMatchObject({ analyticsSecured: true });
  });

  test('plugin creates use If-None-Match and updates use the supplied ETag', async () => {
    // A plugin goes through the SDK, which needs an absolute host and hands `fetch` a `Request`.
    const sdkInstance = new AssetApi({ host: CORE_TEST_URL });
    const sentHeaders = (index: number): Headers => (fetch.mock.calls[index][0] as unknown as Request).headers;

    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(TOKEN_MOCK, ResourceType.PLUGIN, 'my-plugin', { pluginId: 'forward', settings: {} });
    expect(sentHeaders(0).get(IF_NONE_MATCH)).toBe('*');

    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(
      TOKEN_MOCK,
      ResourceType.PLUGIN,
      'my-plugin',
      { pluginId: 'forward', settings: {} },
      { etag: 'abc' },
    );
    expect(sentHeaders(1).get(IF_MATCH)).toBe('abc');
  });

  test('put sends no query string for a type whose SDK row ignores the query options', async () => {
    // Only the key row reads `query` (covered in asset-api-platform-config.spec.ts); the toolset row drops it.
    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(
      TOKEN_MOCK,
      ResourceType.TOOLSET,
      'folder/t__1',
      { name: 't' },
      { etag: 'abc', query: { copyCounters: 'true' } },
    );

    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/toolsets/folder/t__1`);
  });

  test('put with an etag sends If-Match', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t__1', { name: 't' }, { etag: 'abc' });
    expect(sentRequest(0).headers.get(IF_MATCH)).toBe('abc');
  });

  test('put injects a prefixed-path id for prompts, matching the backend PromptClientMapper', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(TOKEN_MOCK, ResourceType.PROMPT, 'folder/p__1.0', { name: 'p', id: 'stale-id' });
    const body = JSON.parse(await sentRequest(0).text());
    expect(body).toEqual({ name: 'p', id: 'prompts/folder/p__1.0' });
  });

  test('put does not inject an id for toolsets/applications, which have no id field', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));
    await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t__1', { name: 't' });
    const body = JSON.parse(await sentRequest(0).clone().text());
    expect(body).toEqual({ name: 't' });
  });

  test('put merges admin-format path fields (path/folderId/name/version) onto a successful response', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({ name: 't__1.0', url: 'toolsets/folder/t__1.0', bucket: 'b', nodeType: 'ITEM' }),
      {
        headers: { 'content-type': 'application/json' },
      },
    );

    const result = await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t__1.0', { name: 't' });

    expect(result.success).toBe(true);
    expect(result.response).toMatchObject({
      // Core-format fields preserved
      url: 'toolsets/folder/t__1.0',
      bucket: 'b',
      // admin-format identity fields grafted under `_metadata`, derived from the written path
      _metadata: {
        path: 'folder/t__1.0',
        folderId: 'folder/',
        name: 't',
        version: '1.0',
      },
    });
  });

  test('put leaves version undefined for an unversioned path', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: 'toolsets/folder/t' }), {
      headers: { 'content-type': 'application/json' },
    });

    const result = await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t', { name: 't' });

    expect(result.response).toMatchObject({ _metadata: { path: 'folder/t', folderId: 'folder/', name: 't' } });
    expect((result.response as { _metadata?: { version?: string } })._metadata?.version).toBeUndefined();
  });

  test('put merges folder-nested path fields onto a prompt response — the `__` name stays verbatim, no version', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'p__1.0', url: 'prompts/folder/p__1.0', bucket: 'b', nodeType: 'ITEM' }),
      {
        headers: { 'content-type': 'application/json' },
      },
    );

    const result = await sdkInstance.put(TOKEN_MOCK, ResourceType.PROMPT, 'folder/p__1.0', { name: 'p__1.0' });

    expect(result.success).toBe(true);
    expect(result.response).toMatchObject({
      url: 'prompts/folder/p__1.0',
      _metadata: {
        path: 'folder/p__1.0',
        folderId: 'folder/',
        // The whole last segment is the name — `__1.0` is not split off as a version.
        name: 'p__1.0',
      },
    });
    expect((result.response as { _metadata?: { version?: string } })._metadata?.version).toBeUndefined();
  });

  test('put does not throw on a slashless path and returns the response unchanged', async () => {
    fetch.mockResponseOnce(JSON.stringify({ url: 'toolsets/publict' }), {
      headers: { 'content-type': 'application/json' },
    });

    const result = await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'publict', { name: 't' });

    expect(result.success).toBe(true);
    // A bare bucket has an empty path, which the SDK sends with a trailing slash.
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/toolsets/publict/`);
    expect(result.response).toEqual({ url: 'toolsets/publict' });
    expect(result.response).not.toHaveProperty('folderId');
  });

  test('put returns a failed response unchanged, with no path fields added', async () => {
    fetch.mockResponseOnce('conflict', { status: 412 });

    const result = await sdkInstance.put(TOKEN_MOCK, ResourceType.TOOLSET, 'folder/t__1.0', { name: 't' });

    expect(result.success).toBe(false);
    expect(result.response).toBeUndefined();
  });

  test('delete sends If-Match when an etag is supplied, no header otherwise', async () => {
    // bucket='folder', path='c' - both arbitrary; only the If-Match behavior is under test.
    fetch.mockResponseOnce('');
    await sdkInstance.delete(TOKEN_MOCK, ResourceType.CONVERSATION, 'folder/c', 'etag-2');
    expect(sentRequest(0).headers.get(IF_MATCH)).toBe('etag-2');

    fetch.mockResponseOnce('');
    await sdkInstance.delete(TOKEN_MOCK, ResourceType.CONVERSATION, 'folder/c');
    expect(sentRequest(1).headers.has(IF_MATCH)).toBe(false);
  });
});

describe('Server :: Core :: AssetApi :: flat app-runner listing', () => {
  const instance = new AssetApi({ host: CORE_TEST_URL });

  const runnerNode = (encodedName: string) => ({
    name: encodedName,
    nodeType: 'ITEM',
    url: `schemas/platform/${encodedName}`,
  });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('an empty path lists the whole platform bucket rather than defaulting to public/', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }));

    await instance.list(TOKEN_MOCK, ResourceType.APP_TYPE_SCHEMA, '');

    const calledUrl = sentUrl(0);
    expect(calledUrl).toContain('/v1/metadata/schemas/platform/?');
    expect(calledUrl).not.toContain('public/');
    expect(calledUrl).not.toContain('platform/platform');
  });

  test('follows nextToken so a paged bucket is returned whole', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({
        name: '',
        nodeType: 'FOLDER',
        nextToken: 'page-2',
        items: [runnerNode('http%253A%252F%252Fa')],
      }),
      { headers: { 'content-type': 'application/json' } },
    );
    fetch.mockResponseOnce(
      JSON.stringify({ name: '', nodeType: 'FOLDER', items: [runnerNode('http%253A%252F%252Fb')] }),
      { headers: { 'content-type': 'application/json' } },
    );

    const result = await instance.list(TOKEN_MOCK, ResourceType.APP_TYPE_SCHEMA, '');

    expect(fetch.mock.calls).toHaveLength(2);
    expect(sentUrl(1)).toContain('token=page-2');
    expect(result.map((r) => r.name)).toEqual(['http://a', 'http://b']);
  });

  test('yields the decoded $id as name and the singly-encoded form as path', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({
        name: '',
        nodeType: 'FOLDER',
        items: [runnerNode('https%253A%252F%252Fhost%252Fcustom_application_schemas%252Fchart')],
      }),
      { headers: { 'content-type': 'application/json' } },
    );

    const [row] = await instance.list(TOKEN_MOCK, ResourceType.APP_TYPE_SCHEMA, '');

    expect(row.name).toBe('https://host/custom_application_schemas/chart');
    expect(row.path).toBe('https%3A%2F%2Fhost%2Fcustom_application_schemas%2Fchart');
  });
});

describe('Server :: Core :: AssetApi :: listStrict', () => {
  const instance = new AssetApi({ host: CORE_TEST_URL });
  const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };
  const routeNode = (name: string) => ({ name, nodeType: 'ITEM', url: `routes/platform/${name}`, bucket: 'platform' });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('returns the rows of every page in order', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({ name: '', nodeType: 'FOLDER', nextToken: 'page-2', items: [routeNode('a')] }),
      JSON_HEADERS,
    );
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [routeNode('b')] }), JSON_HEADERS);

    const result = await instance.listStrict(TOKEN_MOCK, ResourceType.ROUTE, 'platform/');

    expect(fetch.mock.calls).toHaveLength(2);
    expect(sentUrl(1)).toContain('token=page-2');
    expect(result?.map((row) => row.name)).toEqual(['a', 'b']);
  });

  test('returns an empty array for a listing with no rows', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: '', nodeType: 'FOLDER', items: [] }), JSON_HEADERS);

    expect(await instance.listStrict(TOKEN_MOCK, ResourceType.ROUTE, 'platform/')).toEqual([]);
  });

  test('returns null when the first page fails', async () => {
    fetch.mockResponseOnce('', { status: 500 });

    expect(await instance.listStrict(TOKEN_MOCK, ResourceType.ROUTE, 'platform/')).toBeNull();
  });

  test('returns null, not the rows so far, when a later page fails', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({ name: '', nodeType: 'FOLDER', nextToken: 'page-2', items: [routeNode('a')] }),
      JSON_HEADERS,
    );
    fetch.mockResponseOnce('', { status: 500 });

    expect(await instance.listStrict(TOKEN_MOCK, ResourceType.ROUTE, 'platform/')).toBeNull();
  });

  test('list still reads a failed page as no rows', async () => {
    fetch.mockResponseOnce('', { status: 500 });

    expect(await instance.list(TOKEN_MOCK, ResourceType.ROUTE, 'platform/')).toEqual([]);
  });
});

describe('Server :: Core :: AssetApi :: packages', () => {
  const instance = new AssetApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('lists packages from the platform metadata endpoint without repeating the bucket', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'platform', nodeType: 'FOLDER', items: [] }));
    await instance.getMetadata(TOKEN_MOCK, ResourceType.PACKAGE, 'platform/');
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/metadata/packages/platform/?recursive=false&limit=1000`);
  });

  test('reads a package at its platform url', async () => {
    fetch.mockResponseOnce(JSON.stringify({ deployments: ['weak'] }));
    await instance.getContent(TOKEN_MOCK, ResourceType.PACKAGE, 'engineering');
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/packages/platform/engineering`);
    expect(sentRequest(0).method).toBe('GET');
  });

  test('creates a package with If-None-Match and updates it with the supplied ETag', async () => {
    fetch.mockResponseOnce(JSON.stringify({}));
    await instance.put(TOKEN_MOCK, ResourceType.PACKAGE, 'engineering', { deployments: ['weak'] });
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/packages/platform/engineering`);
    expect(sentRequest(0).method).toBe('PUT');
    expect(sentRequest(0).headers.get(IF_NONE_MATCH)).toBe('*');
    expect(JSON.parse(await sentRequest(0).clone().text())).toEqual({ deployments: ['weak'] });

    fetch.mockResponseOnce(JSON.stringify({}));
    await instance.put(TOKEN_MOCK, ResourceType.PACKAGE, 'engineering', { deployments: ['weak'] }, { etag: 'e1' });
    expect(sentRequest(1).headers.get(IF_MATCH)).toBe('e1');
  });

  test('deletes a package at its platform url', async () => {
    fetch.mockResponseOnce('');
    await instance.delete(TOKEN_MOCK, ResourceType.PACKAGE, 'engineering');
    expect(sentUrl(0)).toBe(`${CORE_TEST_URL}v1/packages/platform/engineering`);
    expect(sentRequest(0).method).toBe('DELETE');
  });
});
