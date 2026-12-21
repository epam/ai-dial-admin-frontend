import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { SkillsCoreApi } from '../skills-core-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const jsonResponse = (body: unknown) => JSON.stringify(body);
const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

const SKILLS = `${CORE_TEST_URL}v2/skills/`;
const SKILLS_METADATA = `${CORE_TEST_URL}v2/metadata/skills/`;

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
const sentHeaders = (index = 0): Headers => new Headers(fetch.mock.calls[index][1]?.headers);
const sentUrls = (): string[] => fetch.mock.calls.map((_call, index) => sentRequest(index).url);

describe('Server :: Core :: SkillsCoreApi :: getSkillMetadata', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  // Both requests start together, so the mock answers by URL rather than by call order.
  const mockCore = (own: { body: unknown; status?: number }) => {
    fetch.mockResponse((req) => {
      if (req.url.includes('/files')) {
        return Promise.resolve(
          jsonResponse({
            items: [{ name: 'SKILL.md', url: 'skills/public/my-skill/files/SKILL.md', nodeType: 'ITEM' }],
          }),
        );
      }
      return Promise.resolve({ body: jsonResponse(own.body), status: own.status ?? 200 });
    }, JSON_HEADERS);
  };

  test("reads the skill's own metadata path for author/dates/etag, with no parent listing or manifest fetch", async () => {
    mockCore({
      body: {
        name: 'my-skill',
        url: 'skills/public/my-skill/',
        nodeType: 'ITEM',
        author: 'author-1',
        createdAt: 1000,
        updatedAt: 2000,
        etag: 'etag-1',
      },
    });

    const skill = await instance.getSkillMetadata(TOKEN_MOCK, 'public/my-skill');

    // Only two Core requests: the skill's own metadata and its files listing.
    expect(sentUrls().sort()).toEqual([
      `${SKILLS_METADATA}public/my-skill`,
      `${SKILLS_METADATA}public/my-skill/files/?recursive=true`,
    ]);
    expect(skill).toEqual({
      name: 'my-skill',
      path: 'public/my-skill',
      folderId: 'public/',
      // The trio nests under `_metadata` (epoch milliseconds stringified); `etag` stays a separate
      // value, outside `_metadata`.
      etag: 'etag-1',
      _metadata: {
        author: 'author-1',
        createdAt: '1000',
        updatedAt: '2000',
      },
      files: [{ name: 'SKILL.md' }],
    });
  });

  test.each([403, 404, 500])('returns null when Core answers the skill path with a %i', async (status) => {
    mockCore({ body: { message: 'Not found' }, status });

    const skill = await instance.getSkillMetadata(TOKEN_MOCK, 'public/missing');

    expect(skill).toBeNull();
  });

  test('returns null when Core answers the path with a folder node instead of an item', async () => {
    mockCore({ body: { name: 'public', url: 'skills/public/', nodeType: 'FOLDER', items: [] } });

    const skill = await instance.getSkillMetadata(TOKEN_MOCK, 'public/sub');

    expect(skill).toBeNull();
  });
});

describe('Server :: Core :: SkillsCoreApi :: getSkillFiles', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('requests the files listing recursively', async () => {
    fetch.mockResponseOnce(jsonResponse({ items: [] }), JSON_HEADERS);

    await instance.getSkillFiles(TOKEN_MOCK, 'public/my-skill');

    expect(sentRequest().url).toBe(`${SKILLS_METADATA}public/my-skill/files/?recursive=true`);
    expect(sentRequest().method).toBe('GET');
    expect([...sentHeaders().keys()].sort()).toEqual(['accept', 'authorization']);
    expect(sentHeaders().get('authorization')).toBe('Bearer access_token_mock');
  });

  test("derives each file's name relative to the skill root, including nested files", async () => {
    fetch.mockResponseOnce(
      jsonResponse({
        items: [
          { name: 'SKILL.md', url: 'skills/public/my-skill/files/SKILL.md', nodeType: 'ITEM' },
          { name: 'run.sh', url: 'skills/public/my-skill/files/scripts/run.sh', nodeType: 'ITEM' },
        ],
      }),
      JSON_HEADERS,
    );

    const files = await instance.getSkillFiles(TOKEN_MOCK, 'public/my-skill');

    expect(files).toEqual([{ name: 'SKILL.md' }, { name: 'scripts/run.sh' }]);
  });

  test("derives a bare file name when the skill's path needs encoding (e.g. a folder with a space)", async () => {
    // Core's listing `url` comes back encoded segment-by-segment (`%20` for the space); the prefix
    // stripped from it must be built from the same encoding, or stripping silently fails and the
    // file's "name" ends up as the entire, wrongly-decoded url instead of just `SKILL.md`.
    fetch.mockResponseOnce(
      jsonResponse({
        items: [
          {
            name: 'SKILL.md',
            url: 'skills/public/New%20folder%201/folder-s1/files/SKILL.md',
            nodeType: 'ITEM',
          },
        ],
      }),
      JSON_HEADERS,
    );

    const files = await instance.getSkillFiles(TOKEN_MOCK, 'public/New folder 1/folder-s1');

    expect(sentRequest().url).toBe(`${SKILLS_METADATA}public/New%20folder%201/folder-s1/files/?recursive=true`);
    expect(files).toEqual([{ name: 'SKILL.md' }]);
  });

  test('excludes grouping-folder entries, keeping only files', async () => {
    fetch.mockResponseOnce(
      jsonResponse({
        items: [
          { name: 'scripts', url: 'skills/public/my-skill/files/scripts', nodeType: 'FOLDER' },
          { name: 'run.sh', url: 'skills/public/my-skill/files/scripts/run.sh', nodeType: 'ITEM' },
        ],
      }),
      JSON_HEADERS,
    );

    const files = await instance.getSkillFiles(TOKEN_MOCK, 'public/my-skill');

    expect(files).toEqual([{ name: 'scripts/run.sh' }]);
  });

  test('returns an empty list when the response has no items', async () => {
    fetch.mockResponseOnce(jsonResponse({}), JSON_HEADERS);

    const files = await instance.getSkillFiles(TOKEN_MOCK, 'public/my-skill');

    expect(files).toEqual([]);
  });
});

describe('Server :: Core :: SkillsCoreApi :: listSkillMetadata', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('lists the direct children of a skill folder without a per-child request', async () => {
    fetch.mockResponseOnce(
      JSON.stringify({
        name: 'public',
        nodeType: 'FOLDER',
        items: [
          { name: 'my-skill', url: 'skills/public/my-skill', nodeType: 'ITEM', author: 'a', updatedAt: 1 },
          { name: 'sub-folder', url: 'skills/public/sub-folder/', nodeType: 'FOLDER' },
        ],
      }),
      JSON_HEADERS,
    );

    const node = await instance.listSkillMetadata(TOKEN_MOCK, 'public/');

    expect(fetch).toHaveBeenCalledOnce();
    expect(sentRequest().url).toBe(`${SKILLS_METADATA}public/?recursive=false&limit=1000`);
    expect(sentRequest().method).toBe('GET');
    expect(node?.items).toHaveLength(2);
  });

  test('sends the continuation token as `token` when paginating', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'public', nodeType: 'FOLDER', items: [] }), JSON_HEADERS);

    await instance.listSkillMetadata(TOKEN_MOCK, 'public/', { nextToken: 'page-2' });

    expect(sentRequest().url).toBe(`${SKILLS_METADATA}public/?recursive=false&token=page-2&limit=1000`);
  });

  test('supports recursive skill metadata for folder copies', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'public', nodeType: 'FOLDER', items: [] }), JSON_HEADERS);

    await instance.listSkillMetadata(TOKEN_MOCK, 'public/', { recursive: true, nextToken: 'page-2' });

    expect(sentRequest().url).toBe(`${SKILLS_METADATA}public/?recursive=true&token=page-2&limit=1000`);
  });
});

describe('Server :: Core :: SkillsCoreApi :: uploads', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });
  let append: MockInstance<FormData['append']>;

  beforeEach(() => {
    fetch.resetMocks();
    // jsdom's `File` does not serialize through undici, so the parts are read where the client builds the form.
    append = vi.spyOn(FormData.prototype, 'append');
  });

  afterEach(() => {
    append.mockRestore();
  });

  const appendedFile = (): File => {
    expect(append).toHaveBeenCalledOnce();
    expect(append.mock.calls[0][0]).toBe('file');
    return append.mock.calls[0][1] as File;
  };

  describe('uploadSkillFile', () => {
    test('PUTs multipart form data with a "file" part to the skill\'s per-file route', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));
      const file = new File(['data'], 'notes.md', { type: 'text/markdown' });

      await instance.uploadSkillFile(TOKEN_MOCK, 'public/my-skill', 'notes.md', file);

      expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/notes.md`);
      expect(sentRequest().method).toBe('PUT');
      expect(sentHeaders().get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      expect(appendedFile()).toMatchObject({ name: 'notes.md', type: 'text/markdown' });
    });

    test('defaults to overwrite semantics', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.uploadSkillFile(TOKEN_MOCK, 'public/my-skill', 'notes.md', new File(['data'], 'notes.md'));

      expect([...sentHeaders().keys()].sort()).toEqual(['accept', 'authorization', 'content-type']);
    });

    test('sends If-None-Match: * when overwrite is off', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.uploadSkillFile(TOKEN_MOCK, 'public/my-skill', 'notes.md', new File(['data'], 'notes.md'), {
        overwrite: false,
      });

      expect(sentHeaders().get(IF_NONE_MATCH)).toBe('*');
    });

    test('supports a nested filePath', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.uploadSkillFile(TOKEN_MOCK, 'public/my-skill', 'scripts/run.sh', new File(['data'], 'run.sh'));

      expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/scripts/run.sh`);
    });
  });

  describe('createSkill', () => {
    test('PUTs a single-part multipart request to the whole-bundle route', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.createSkill(TOKEN_MOCK, 'public/my-skill', 'my-skill', 'Does a thing');

      expect(sentRequest().url).toBe(`${SKILLS}public/my-skill`);
      expect(sentRequest().method).toBe('PUT');
      expect(sentHeaders().get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      expect(appendedFile()).toMatchObject({ name: 'SKILL.md', type: 'text/markdown' });
    });

    test('sends If-None-Match: * so an existing skill is not overwritten', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.createSkill(TOKEN_MOCK, 'public/my-skill', 'my-skill', 'Does a thing');

      expect(sentHeaders().get(IF_NONE_MATCH)).toBe('*');
    });

    test('writes a SKILL.md part with the given name and description', async () => {
      fetch.mockResponseOnce(jsonResponse({ success: true }));

      await instance.createSkill(TOKEN_MOCK, 'public/my-skill', 'my-skill', 'Does a thing');

      expect(await appendedFile().text()).toBe('---\nname: my-skill\ndescription: Does a thing\n---\n');
    });

    test('reports a 409 for an existing skill as a failed envelope', async () => {
      fetch.mockResponseOnce('Already exists', { status: 409 });

      const result = await instance.createSkill(TOKEN_MOCK, 'public/my-skill', 'my-skill', 'Does a thing');

      expect(result).toMatchObject({ success: false, status: 409, errorHeader: 'Conflict' });
    });
  });
});

describe('Server :: Core :: SkillsCoreApi :: createSkillFolder', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('PUTs the trailing-slash folder route with no body', async () => {
    fetch.mockResponseOnce('');

    await instance.createSkillFolder(TOKEN_MOCK, 'public/new-folder');

    expect(sentRequest().url).toBe(`${SKILLS}public/new-folder/`);
    expect(sentRequest().method).toBe('PUT');
    expect(await sentRequest().clone().text()).toBe('');
    expect([...sentHeaders().keys()].sort()).toEqual(['accept', 'authorization']);
  });
});

describe('Server :: Core :: SkillsCoreApi :: downloadSkillFile / previewSkillFile', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test("downloadSkillFile GETs the skill's per-file route", async () => {
    fetch.mockResponseOnce('file content');

    const response = await instance.downloadSkillFile(TOKEN_MOCK, 'public/my-skill', 'SKILL.md');

    expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/SKILL.md`);
    expect(sentRequest().method).toBe('GET');
    expect(sentHeaders().get('accept')).toBe('*/*');
    expect(response.headers.get('content-disposition')).toContain('attachment');
  });

  test('previewSkillFile GETs the same route', async () => {
    fetch.mockResponseOnce('file content');

    const response = await instance.previewSkillFile(TOKEN_MOCK, 'public/my-skill', 'SKILL.md');

    expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/SKILL.md`);
    expect(response.headers.get('content-disposition')).toContain('inline');
  });
});

describe('Server :: Core :: SkillsCoreApi :: getSkillManifestContent', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test("GETs SKILL.md's own per-file route and returns its raw text", async () => {
    fetch.mockResponseOnce('---\nname: my-skill\ndescription: Does a thing\n---\nBody.', {
      headers: { 'content-type': 'text/markdown' },
    });

    const result = await instance.getSkillManifestContent(TOKEN_MOCK, 'public/my-skill');

    expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/SKILL.md`);
    expect(sentRequest().method).toBe('GET');
    expect(result).toEqual({
      success: true,
      response: '---\nname: my-skill\ndescription: Does a thing\n---\nBody.',
      etag: undefined,
    });
  });

  test('reports not-found rather than throwing when Core 404s', async () => {
    fetch.mockResponseOnce('Not Found', { status: 404 });

    const result = await instance.getSkillManifestContent(TOKEN_MOCK, 'public/missing');

    expect(result).toMatchObject({ success: false, status: 404 });
  });
});

describe('Server :: Core :: SkillsCoreApi :: deleteSkillFile', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test("DELETEs the skill's per-file route without requiring an etag", async () => {
    fetch.mockResponseOnce('');

    await instance.deleteSkillFile(TOKEN_MOCK, 'public/my-skill', 'notes.md');

    expect(sentRequest().url).toBe(`${SKILLS}public/my-skill/files/notes.md`);
    expect(sentRequest().method).toBe('DELETE');
    expect(sentHeaders().has(IF_MATCH)).toBe(false);
  });

  test('sends If-Match when an etag is supplied', async () => {
    fetch.mockResponseOnce('');

    await instance.deleteSkillFile(TOKEN_MOCK, 'public/my-skill', 'notes.md', 'etag-1');

    expect(sentHeaders().get(IF_MATCH)).toBe('etag-1');
  });
});

describe('Server :: Core :: SkillsCoreApi :: deleteSkill', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('rejects before calling Core when the etag is missing', async () => {
    await expect(instance.deleteSkill(TOKEN_MOCK, 'public/my-skill', '')).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('sends If-Match when a concrete etag is supplied', async () => {
    fetch.mockResponseOnce('');

    await instance.deleteSkill(TOKEN_MOCK, 'public/my-skill', 'etag-1');

    expect(sentRequest().url).toBe(`${SKILLS}public/my-skill`);
    expect(sentRequest().method).toBe('DELETE');
    expect(sentHeaders().get(IF_MATCH)).toBe('etag-1');
  });
});

describe('Server :: Core :: SkillsCoreApi :: deleteSkillFolder', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('DELETEs the trailing-slash folder route, distinct from deleteSkill', async () => {
    fetch.mockResponseOnce('');

    // '*' is Core's own convention for "unconditional" — `createIfMatchHeaders` renders it as no
    // `If-Match` header at all rather than a literal `If-Match: *`.
    await instance.deleteSkillFolder(TOKEN_MOCK, 'public/archive', '*');

    expect(sentRequest().url).toBe(`${SKILLS}public/archive/`);
    expect(sentRequest().method).toBe('DELETE');
    expect(sentHeaders().has(IF_MATCH)).toBe(false);
  });

  test('sends a concrete If-Match when a real etag is supplied', async () => {
    fetch.mockResponseOnce('');

    await instance.deleteSkillFolder(TOKEN_MOCK, 'public/archive', 'etag-1');

    expect(sentHeaders().get(IF_MATCH)).toBe('etag-1');
  });
});

describe('Server :: Core :: SkillsCoreApi :: nested file paths that need encoding', () => {
  const instance = new SkillsCoreApi({ host: CORE_TEST_URL });
  const FILE_PATH = 'my scripts/run it.sh';
  const ENCODED_URL = `${SKILLS}public/my-skill/files/my%20scripts/run%20it.sh`;

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('uploadSkillFile encodes each segment and keeps the separators', async () => {
    fetch.mockResponseOnce(jsonResponse({ success: true }));

    await instance.uploadSkillFile(TOKEN_MOCK, 'public/my-skill', FILE_PATH, new File(['x'], 'run it.sh'));

    expect(sentRequest().url).toBe(ENCODED_URL);
  });

  test('deleteSkillFile DELETEs the encoded nested route', async () => {
    fetch.mockResponseOnce(jsonResponse({ success: true }));

    await instance.deleteSkillFile(TOKEN_MOCK, 'public/my-skill', FILE_PATH);

    expect(sentRequest().url).toBe(ENCODED_URL);
    expect(sentRequest().method).toBe('DELETE');
  });

  test('previewSkillFile and downloadSkillFile GET the encoded nested route', async () => {
    fetch.mockResponse('file content');

    await instance.previewSkillFile(TOKEN_MOCK, 'public/my-skill', FILE_PATH);
    await instance.downloadSkillFile(TOKEN_MOCK, 'public/my-skill', FILE_PATH);

    expect(sentUrls()).toEqual([ENCODED_URL, ENCODED_URL]);
  });
});
