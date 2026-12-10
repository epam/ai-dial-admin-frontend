import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { ConversationPublication, PromptPublication } from '@/src/models/dial/publications';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

/** SDK-backed calls reach `fetch` as a `Request`, the hand-written ones as a URL string. */
const requestUrl = (input: unknown): string => (input instanceof Request ? input.url : String(input));

/**
 * Exercises the *real* `publicationsApi` export (not a mock of `EnrichmentClients`) to prove
 * the actual wiring in `src/app/api/api.ts` re-points enrichment through `AssetApi` end to end
 * — the acceptance bar for `migrate-publications-enrichment-to-core` (design's fidelity goal).
 * Per-type field-mapping correctness itself is already covered by `add-core-asset-client`'s
 * `asset-metadata.spec.ts`; this test is about the wiring, not re-deriving that mapping.
 */
describe('Server :: api :: publications enrichment re-pointed to AssetApi', () => {
  // `api.ts` reads the Core host once, when first imported, and the publication calls are SDK-backed, which
  // need an absolute host. CI sets no `DIAL_CORE_API_URL`.
  beforeAll(() => {
    vi.stubEnv('DIAL_CORE_API_URL', CORE_TEST_URL);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('getPublication enriches a pending prompt resource via direct Core calls, not the admin BE', async () => {
    const { publicationsApi } = await import('@/src/app/api/api');

    // 0. POST /v1/ops/publication/get
    fetch.mockResponseOnce(
      JSON.stringify({
        url: 'publications/public/req',
        status: 'PENDING',
        resourceTypes: ['PROMPT'],
        resources: [
          {
            action: 'ADD',
            sourceUrl: 'prompts/src/P__1.0',
            reviewUrl: 'prompts/review/P__1.0',
            targetUrl: 'prompts/public/P__1.0',
          },
        ],
      }),
      JSON_HEADERS,
    );
    // 1. Target-exists check: content GET at the target path — not found
    fetch.mockResponseOnce('not found', { status: 404 });
    // 2. Real fetch: content GET at the review path
    fetch.mockResponseOnce(JSON.stringify({ content: 'prompt body' }), JSON_HEADERS);
    // 3. Real fetch: metadata GET at the review path
    fetch.mockResponseOnce(
      JSON.stringify({ name: 'P__1.0', nodeType: 'ITEM', url: 'prompts/review/P__1.0', author: 'me', updatedAt: 123 }),
      JSON_HEADERS,
    );

    const result = (await publicationsApi.getPublication(TOKEN_MOCK, 'public/req')) as PromptPublication;

    // Every request must have gone to Core (the admin BE URL never appears).
    for (const call of fetch.mock.calls) {
      expect(requestUrl(call[0])).not.toContain('DIAL_ADMIN_API_URL');
    }
    // Requests 1-3 hit the prompt content/metadata endpoints, not any /api/v1/... BE path.
    expect(requestUrl(fetch.mock.calls[1][0])).toContain('v1/prompts/');
    expect(requestUrl(fetch.mock.calls[2][0])).toContain('v1/prompts/');
    expect(requestUrl(fetch.mock.calls[3][0])).toContain('v1/metadata/prompts/');

    expect(result.resourceIssues).toEqual([]);
    const prompts = result.prompts as { prompt: Record<string, unknown> }[];
    // Identity grafts nest under `_metadata` (the merged Core read); the name is the last URL
    // segment verbatim — a `__` in it is part of the name, and no `version` is grafted from anywhere.
    expect(prompts[0].prompt).toMatchObject({
      content: 'prompt body',
      _metadata: {
        name: 'P__1.0',
        folderId: 'review/',
        author: 'me',
      },
    });
    expect((prompts[0].prompt as { _metadata?: Record<string, unknown> })._metadata).not.toHaveProperty('version');
  });

  test('getPublication enriches a pending conversation whose name contains `__` verbatim, like prompts', async () => {
    const { publicationsApi } = await import('@/src/app/api/api');

    // 0. POST /v1/ops/publication/get
    fetch.mockResponseOnce(
      JSON.stringify({
        url: 'publications/public/req2',
        status: 'PENDING',
        resourceTypes: ['CONVERSATION'],
        resources: [
          {
            action: 'ADD',
            sourceUrl: 'conversations/src/C__2.0',
            reviewUrl: 'conversations/review/C__2.0',
            targetUrl: 'conversations/public/C__2.0',
          },
        ],
      }),
      JSON_HEADERS,
    );
    // 1. Target-exists check: content GET at the target path — not found
    fetch.mockResponseOnce('not found', { status: 404 });
    // 2. Real fetch: content GET at the review path
    fetch.mockResponseOnce(JSON.stringify({ content: 'conversation body' }), JSON_HEADERS);
    // 3. Real fetch: metadata GET at the review path
    fetch.mockResponseOnce(
      JSON.stringify({
        name: 'C__2.0',
        nodeType: 'ITEM',
        url: 'conversations/review/C__2.0',
        author: 'me',
        updatedAt: 123,
      }),
      JSON_HEADERS,
    );

    const result = (await publicationsApi.getPublication(TOKEN_MOCK, 'public/req2')) as ConversationPublication;

    expect(requestUrl(fetch.mock.calls[1][0])).toContain('v1/conversations/');
    expect(requestUrl(fetch.mock.calls[2][0])).toContain('v1/conversations/');
    expect(requestUrl(fetch.mock.calls[3][0])).toContain('v1/metadata/conversations/');

    expect(result.resourceIssues).toEqual([]);
    const conversations = result.conversations ?? [];
    // Same versionless contract as prompts: identity grafts nest under `_metadata`, the `__` in
    // the name is part of the name, no version.
    expect(conversations[0].conversation).toMatchObject({
      content: 'conversation body',
      _metadata: {
        name: 'C__2.0',
        folderId: 'review/',
        author: 'me',
      },
    });
    expect(
      (conversations[0].conversation as unknown as { _metadata?: Record<string, unknown> })._metadata,
    ).not.toHaveProperty('version');
  });

  test('updatePublication persists a prompt resource body (identity fields intact, no version) to Core with no conditional header', async () => {
    const { publicationsApi } = await import('@/src/app/api/api');
    const { IF_MATCH, IF_NONE_MATCH } = await import('@/src/constants/api-headers');

    fetch.mockResponse(JSON.stringify({ success: true }));

    const publication = {
      path: 'public/req',
      requestName: 'My request',
      folderId: 'public/folder',
      rules: [],
      prompts: [
        {
          action: 'ADD',
          sourceUrl: 'prompts/src/P__1',
          targetUrl: 'prompts/old/P__1',
          reviewUrl: 'prompts/review/P__1',
          // Carries `_metadata` the way an enriched review copy now does — the write strips it.
          prompt: {
            name: 'P__1',
            content: 'body',
            path: 'old/P__1',
            _metadata: { name: 'P__1', folderId: 'old/', path: 'old/P__1', author: 'me' },
          },
        },
      ],
    };
    const formData = new FormData();
    formData.append('publication', new Blob([JSON.stringify(publication)], { type: 'application/json' }));

    const result = await publicationsApi.updatePublication(TOKEN_MOCK, formData);

    expect(result.success).toBe(true);
    // Last call is the per-resource PUT to Core; DEFAULT_ETAG ('*') means no real precondition.
    const putCall = fetch.mock.calls[fetch.mock.calls.length - 1];
    expect(requestUrl(putCall[0])).toContain('v1/prompts/');
    const putRequest = putCall[0] as unknown as Request;
    expect(putRequest.method).toBe('PUT');
    const headers = putRequest.headers;
    expect(headers.has(IF_MATCH)).toBe(false);
    expect(headers.has(IF_NONE_MATCH)).toBe(false);

    // Core's prompt (and conversation) content DTO requires `path`/`folderId` back on the body —
    // stripping them (as `stripAssetIdentityFields` does for application/toolset) 400s against a
    // real Core instance, so prompts stay out of `RESOURCE_TYPES_STRIPPED_BEFORE_PUT`. The
    // no-`version` guarantee is met by the model no longer carrying the field. `id` is separately
    // recomputed by `AssetApi.put`'s `withContentId`.
    const body = JSON.parse(await putRequest.clone().text());
    expect(body).toMatchObject({ name: 'P__1', content: 'body', path: 'old/P__1' });
    expect(body).not.toHaveProperty('version');
    expect(body).not.toHaveProperty('_metadata');
  });

  test('updatePublication strips folderId/path/version/id from an application-resource body before PUT', async () => {
    const { publicationsApi } = await import('@/src/app/api/api');

    fetch.mockResponse(JSON.stringify({ success: true }));

    const publication = {
      path: 'public/req',
      requestName: 'My request',
      folderId: 'public/folder',
      rules: [],
      applicationResources: [
        {
          action: 'ADD',
          sourceUrl: 'applications/src/App__1',
          targetUrl: 'applications/old/App__1',
          reviewUrl: 'applications/review/App__1',
          applicationResource: {
            name: 'App',
            version: '1',
            endpoint: 'https://app',
            _metadata: { name: 'App', folderId: 'old/', path: 'old/App__1', version: '1' },
          },
        },
      ],
    };
    const formData = new FormData();
    formData.append('publication', new Blob([JSON.stringify(publication)], { type: 'application/json' }));

    const result = await publicationsApi.updatePublication(TOKEN_MOCK, formData);

    expect(result.success).toBe(true);
    const putCall = fetch.mock.calls[fetch.mock.calls.length - 1];
    expect(requestUrl(putCall[0])).toContain('v1/applications/old/App__1');

    // Application content DTOs reject unrecognized properties — folderId/path/version/id must
    // stay stripped here, unlike prompt/conversation above.
    const body = JSON.parse(await (putCall[0] as unknown as Request).clone().text());
    expect(body).not.toHaveProperty('folderId');
    expect(body).not.toHaveProperty('path');
    expect(body).not.toHaveProperty('version');
    expect(body).not.toHaveProperty('_metadata');
    expect(body).toMatchObject({ name: 'App', endpoint: 'https://app' });
  });

  test('updatePublication writes a toolset resource body using its metadata path', async () => {
    const { publicationsApi } = await import('@/src/app/api/api');

    fetch.mockResponse(JSON.stringify({ success: true }));

    const publication = {
      path: 'public/req',
      requestName: 'My request',
      folderId: 'public/folder',
      rules: [],
      toolSetResources: [
        {
          action: 'ADD',
          sourceUrl: 'toolsets/src/Toolset__1',
          targetUrl: 'toolsets/old/Toolset__1',
          reviewUrl: 'toolsets/review/Toolset__1',
          toolSetResource: {
            name: 'Toolset',
            version: '1',
            tools: [],
            _metadata: { name: 'Toolset', folderId: 'old/', path: 'old/Toolset__1', version: '1' },
          },
        },
      ],
    };
    const formData = new FormData();
    formData.append('publication', new Blob([JSON.stringify(publication)], { type: 'application/json' }));

    const result = await publicationsApi.updatePublication(TOKEN_MOCK, formData);

    expect(result.success).toBe(true);
    const putCall = fetch.mock.calls[fetch.mock.calls.length - 1];
    expect(requestUrl(putCall[0])).toContain('v1/toolsets/old/Toolset__1');

    const body = JSON.parse(await (putCall[0] as unknown as Request).clone().text());
    expect(body).not.toHaveProperty('folderId');
    expect(body).not.toHaveProperty('path');
    expect(body).not.toHaveProperty('version');
    expect(body).not.toHaveProperty('_metadata');
    expect(body).toMatchObject({ name: 'Toolset', tools: [] });
  });
});
