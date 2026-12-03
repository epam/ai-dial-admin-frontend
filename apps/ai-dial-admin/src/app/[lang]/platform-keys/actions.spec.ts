import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, settingsApi } from '@/src/app/api/api';
import { RESOURCE_TYPE_PREFIX } from '@/src/constants/publications-core';
import { DialKeyResource, DialModelResourceStatus } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { RESPONSE_MOCK, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  bulkDeleteKeys,
  createKey,
  getKey,
  getKeyBudgetOptions,
  getKeys,
  removeKey,
  rotateKey,
  updateKey,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');

// `description` is deliberately among the overrides in two cases: the point of those tests is that the
// action does not forward a member the resource type does not declare. A fetched key carries its
// identity (`path`/`folderId`) only under `_metadata` — Core's `Key` declares no `name` field.
const key = (overrides: Partial<DialKeyResource> & Record<string, unknown> = {}): DialKeyResource =>
  ({
    name: 'my-key',
    _metadata: { name: 'my-key', path: 'platform/my-key', folderId: 'platform/' },
    ...overrides,
  }) as DialKeyResource;

describe('Assets key :: server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getUserToken as any).mockResolvedValue(TOKEN_MOCK);
    (getIsEnableAuthToggle as any).mockReturnValue(true);
  });

  test('Should call getKeys action', async () => {
    (assetApi.list as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await getKeys('platform/');

    expect(getUserToken).toHaveBeenCalled();
    expect(assetApi.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'platform/');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call getKey action', async () => {
    (assetApi.getMergedWithEtag as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await getKey('platform/my-key', 'etag');

    expect(assetApi.getMergedWithEtag).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROJECT_KEY,
      'platform/my-key',
      'etag',
    );
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call createKey action with key field included', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await createKey(key({ key: 'generated-secret' }));

    expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'my-key', {
      key: 'generated-secret',
    });
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call createKey action, stripping read-only projections', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    // `status`/`author` graft under `_metadata` only; the flat `description` is the create form's
    // seed, which `Key.class` has no field for — the exact-body assertion proves neither reaches Core.
    await createKey(
      key({
        key: 'generated-secret',
        description: 'should be stripped',
        _metadata: {
          name: 'my-key',
          path: 'platform/my-key',
          folderId: 'platform/',
          status: DialModelResourceStatus.Valid,
          author: 'someone',
        },
      }),
    );

    expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'my-key', {
      key: 'generated-secret',
    });
  });

  test('createKey propagates a Core rejection unchanged', async () => {
    const rejection = { success: false, errorHeader: 'Bad Request', errorMessage: 'invalid key' };
    (assetApi.put as any).mockResolvedValue(rejection);

    const result = await createKey(key({ key: 'generated-secret' }));

    expect(result).toBe(rejection);
  });

  test('Should call updateKey action without key field when the client holds no secret', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await updateKey(key({ project: 'my-project' }), 'etag');

    expect(assetApi.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROJECT_KEY,
      'my-key',
      { project: 'my-project' },
      { etag: 'etag' },
    );
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call updateKey action, stripping author/createdAt/updatedAt metadata fields', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    // `author` grafts under `_metadata` only; `createdAt`/`updatedAt` are `ModifiedEntity`-typed and
    // may sit flat as well — the payload builder strips both spellings, and the exact-body assertion
    // below proves neither reaches Core.
    await updateKey(
      key({
        createdAt: '1787660728755',
        updatedAt: '1787660728755',
        secured: true,
        description: 'should be stripped',
        _metadata: {
          name: 'my-key',
          path: 'platform/my-key',
          folderId: 'platform/',
          author: 'someone',
        },
      }),
      'etag',
    );

    expect(assetApi.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.PROJECT_KEY,
      'my-key',
      { secured: true },
      { etag: 'etag' },
    );
  });

  test('Should call updateKey action with key field included when the client holds a value', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key({ key: 'typed-in-json-editor', project: 'proj' }), 'etag');

    const [, , , payload] = (assetApi.put as any).mock.calls[0];
    expect(payload).toHaveProperty('key', 'typed-in-json-editor');
    expect(payload).toHaveProperty('project', 'proj');
  });

  test('Should call updateKey action, treating a null key as absent so Core preserves the secret', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key({ key: null as any, project: 'proj' }), 'etag');

    const [, , , payload] = (assetApi.put as any).mock.calls[0];
    expect(payload).not.toHaveProperty('key');
    expect(payload).toHaveProperty('project', 'proj');
  });

  test('Should call rotateKey action with key field included', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await rotateKey(key({ key: 'new-secret' }), 'etag');

    const [, , , payload, opts] = (assetApi.put as any).mock.calls[0];
    expect(payload).toHaveProperty('key', 'new-secret');
    expect(opts).toEqual({ etag: 'etag' });
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('createKey, updateKey and rotateKey keep the budget in the payload', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);
    const budget = { policy: 'IMF/apps', costObject: 'IMF' };

    await createKey(key({ key: 'secret', budget }));
    await updateKey(key({ budget }), 'etag');
    await rotateKey(key({ key: 'secret', budget }), 'etag');

    for (const [, , , payload] of (assetApi.put as any).mock.calls) {
      expect(payload).toHaveProperty('budget', budget);
    }
  });

  test('updateKey sends copyCounters=true only when asked to', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key(), 'etag', { shouldCopyCounters: true });
    await updateKey(key(), 'etag', { shouldCopyCounters: false });

    expect((assetApi.put as any).mock.calls[0][4]).toEqual({ etag: 'etag', query: { copyCounters: 'true' } });
    expect((assetApi.put as any).mock.calls[1][4]).toEqual({ etag: 'etag' });
  });

  describe('getKeyBudgetOptions', () => {
    const assignmentRow = (path: string, nodeType = 'ITEM') => ({
      url: `${RESOURCE_TYPE_PREFIX[ResourceType.POLICY_ASSIGNMENT]}${path}`,
      nodeType,
      bucket: 'platform',
    });

    test('lists assignments recursively, keeps items only, and reads the spending mode', async () => {
      (assetApi.getMetadata as any).mockResolvedValue({
        items: [assignmentRow('IMF/apps'), assignmentRow('global-apps'), assignmentRow('IMF/', 'FOLDER')],
      });
      (settingsApi.globalSettings as any).mockResolvedValue({
        success: true,
        response: { spendingLimits: { mode: SpendingLimitMode.Enforce, defaultCostObject: '' } },
      });

      const result = await getKeyBudgetOptions();

      expect(assetApi.getMetadata).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY_ASSIGNMENT, 'platform/', {
        recursive: true,
        nextToken: undefined,
      });
      expect(settingsApi.globalSettings).toHaveBeenCalledWith(TOKEN_MOCK);
      expect(result).toEqual({
        mode: SpendingLimitMode.Enforce,
        assignments: [
          { name: 'apps', policy: 'IMF/apps', costObject: 'IMF' },
          { name: 'global-apps', policy: 'global-apps', costObject: '' },
        ],
      });
    });

    test('follows the continuation token across pages', async () => {
      (assetApi.getMetadata as any)
        .mockResolvedValueOnce({ items: [assignmentRow('IMF/a')], nextToken: 'next' })
        .mockResolvedValueOnce({ items: [assignmentRow('IMF/b')] });
      (settingsApi.globalSettings as any).mockResolvedValue({ success: true, response: {} });

      const result = await getKeyBudgetOptions();

      expect(result.assignments.map((option) => option.policy)).toEqual(['IMF/a', 'IMF/b']);
      expect(result.mode).toBe(SpendingLimitMode.Off);
    });

    test('gives mode off when the settings read fails or throws', async () => {
      (assetApi.getMetadata as any).mockResolvedValue({ items: [] });
      (settingsApi.globalSettings as any).mockResolvedValueOnce({ success: false });
      expect((await getKeyBudgetOptions()).mode).toBe(SpendingLimitMode.Off);

      (settingsApi.globalSettings as any).mockRejectedValueOnce(new Error('down'));
      expect((await getKeyBudgetOptions()).mode).toBe(SpendingLimitMode.Off);
    });

    test('gives no assignments when the listing fails, without failing the action', async () => {
      (assetApi.getMetadata as any).mockRejectedValue(new Error('down'));
      (settingsApi.globalSettings as any).mockResolvedValue({
        success: true,
        response: { spendingLimits: { mode: SpendingLimitMode.Shadow, defaultCostObject: '' } },
      });

      expect(await getKeyBudgetOptions()).toEqual({ mode: SpendingLimitMode.Shadow, assignments: [] });
    });
  });

  test('Should call removeKey action', async () => {
    (assetApi.delete as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await removeKey('platform/my-key', 'etag');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'platform/my-key', 'etag');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('Should call bulkDeleteKeys action', async () => {
    (assetApi.delete as any).mockResolvedValue({ success: true });

    const result = await bulkDeleteKeys([{ path: 'platform/my-key' }]);

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'platform/my-key');
    expect(result).toEqual({ success: true });
  });
});
