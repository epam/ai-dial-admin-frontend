import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi, settingsApi } from '@/src/app/api/api';
import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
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
  getKeyPolicy,
  getKeys,
  removeKey,
  rotateKey,
  updateKey,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/logger');

const BUDGET = { policy: 'IMF/my-key-key', costObject: 'IMF' };
const DRAFT: PolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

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

  test('writes the owner on create, unrelated edits, rotation and budget-bearing saves', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);
    const contactKey = key({ owner: 'Operations', project: 'proj', budget: BUDGET });

    await createKey({ ...contactKey, key: 'created-secret' });
    await updateKey(contactKey, 'etag');
    await rotateKey({ ...contactKey, key: 'rotated-secret' }, 'etag');
    await updateKey(contactKey, 'etag', {
      budget: {
        originalBudget: BUDGET,
        originalPolicy: { draft: DRAFT, etag: 'policy-etag' },
        draft: DRAFT,
        isKeyChanged: true,
      },
    });

    for (const [, , , payload] of (assetApi.put as any).mock.calls) {
      expect(payload).toHaveProperty('owner', 'Operations');
    }
    expect((assetApi.put as any).mock.calls[1][3]).toHaveProperty('budget', BUDGET);
    expect((assetApi.put as any).mock.calls[2][3]).toHaveProperty('budget', BUDGET);
    expect((assetApi.put as any).mock.calls[3][3]).toHaveProperty('budget', BUDGET);
  });

  test.each([undefined, null, ''])('writes the owner value %s according to the JSON contract', async (owner) => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key({ owner: owner as string | undefined }), 'etag');

    const [, , , payload] = (assetApi.put as any).mock.calls[0];
    if (owner === undefined) expect(payload).not.toHaveProperty('owner');
    else expect(payload).toHaveProperty('owner', owner);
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

  test('updateKey and rotateKey keep the budget in the payload', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key({ budget: BUDGET }), 'etag');
    await rotateKey(key({ key: 'secret', budget: BUDGET }), 'etag');

    for (const [, , , payload] of (assetApi.put as any).mock.calls) {
      expect(payload).toHaveProperty('budget', BUDGET);
    }
  });

  test('updateKey sends copyCounters=true only when asked to', async () => {
    (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

    await updateKey(key(), 'etag', { shouldCopyCounters: true });
    await updateKey(key(), 'etag', { shouldCopyCounters: false });

    expect((assetApi.put as any).mock.calls[0][4]).toEqual({ etag: 'etag', query: { copyCounters: 'true' } });
    expect((assetApi.put as any).mock.calls[1][4]).toEqual({ etag: 'etag' });
  });

  describe('createKey with a policy', () => {
    test('writes the policy named after the key, then the key bound to it', async () => {
      (assetApi.getContent as any).mockResolvedValue(null);
      (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

      const result = await createKey(key({ key: 'secret' }), DRAFT);

      expect(assetApi.put).toHaveBeenNthCalledWith(
        1,
        TOKEN_MOCK,
        ResourceType.POLICY,
        'IMF/my-key-key',
        expect.objectContaining({ kind: 'budget', quantity: 'cost', cost: { month: 10 } }),
      );
      expect(assetApi.put).toHaveBeenNthCalledWith(2, TOKEN_MOCK, ResourceType.PROJECT_KEY, 'my-key', {
        key: 'secret',
        budget: { policy: 'IMF/my-key-key', costObject: 'IMF' },
      });
      expect(result).toBe(RESPONSE_MOCK);
    });

    test('removes the policy again when the key write is refused', async () => {
      const rejection = { success: false, errorHeader: 'Bad Request' };
      (assetApi.getContent as any).mockResolvedValue(null);
      (assetApi.put as any).mockResolvedValueOnce({ success: true }).mockResolvedValueOnce(rejection);
      (assetApi.delete as any).mockResolvedValue({ success: true });

      const result = await createKey(key({ key: 'secret' }), DRAFT);

      expect(result).toBe(rejection);
      expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/my-key-key');
    });
  });

  describe('updateKey with a budget', () => {
    const EDITED = { ...DRAFT, limits: [{ window: LimitWindow.Month, amount: 20 }] };

    test('writes a changed policy first and leaves the key alone', async () => {
      (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

      await updateKey(key({ budget: BUDGET }), 'etag', {
        budget: {
          originalBudget: BUDGET,
          originalPolicy: { draft: DRAFT, etag: 'policy-etag' },
          draft: EDITED,
          isKeyChanged: false,
        },
      });

      expect(assetApi.put).toHaveBeenCalledOnce();
      expect(assetApi.put).toHaveBeenCalledWith(
        TOKEN_MOCK,
        ResourceType.POLICY,
        'IMF/my-key-key',
        expect.objectContaining({ cost: { month: 20 } }),
        { etag: 'policy-etag' },
      );
    });

    test('writes the key with the copy flag after an unchanged policy when the copy is asked for', async () => {
      (assetApi.put as any).mockResolvedValue(RESPONSE_MOCK);

      await updateKey(key({ budget: BUDGET }), 'etag', {
        shouldCopyCounters: true,
        budget: {
          originalBudget: BUDGET,
          originalPolicy: { draft: DRAFT, etag: 'policy-etag' },
          draft: DRAFT,
          isKeyChanged: false,
        },
      });

      expect(assetApi.put).toHaveBeenCalledOnce();
      expect(assetApi.put).toHaveBeenCalledWith(
        TOKEN_MOCK,
        ResourceType.PROJECT_KEY,
        'my-key',
        { budget: BUDGET },
        { etag: 'etag', query: { copyCounters: 'true' } },
      );
    });

    test('writes the key without a budget when it is switched off, then removes the policy', async () => {
      (assetApi.put as any).mockResolvedValue({ success: true });
      (assetApi.delete as any).mockResolvedValue({ success: true });

      await updateKey(key({ budget: BUDGET }), 'etag', {
        budget: { originalBudget: BUDGET, originalPolicy: { draft: DRAFT }, isKeyChanged: false },
      });

      expect(assetApi.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'my-key', {}, { etag: 'etag' });
      expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/my-key-key');
    });
  });

  test('getKeyPolicy reads the policy the budget names', async () => {
    (assetApi.getMergedWithEtag as any).mockResolvedValue({
      success: true,
      etag: 'policy-etag',
      response: { cost: { month: 10 }, object: '*', per: ['subject'] },
    });

    const result = await getKeyPolicy(BUDGET);

    expect(assetApi.getMergedWithEtag).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/my-key-key');
    expect(result).toEqual({ draft: DRAFT, etag: 'policy-etag' });
  });

  test('getKeyPolicy is null for a key without a budget', async () => {
    expect(await getKeyPolicy(undefined)).toBeNull();
  });

  describe('getKeyBudgetOptions', () => {
    test('reads the spending mode', async () => {
      (settingsApi.globalSettings as any).mockResolvedValue({
        success: true,
        response: { spendingLimits: { mode: SpendingLimitMode.Enforce, defaultCostObject: '' } },
      });

      const result = await getKeyBudgetOptions();

      expect(settingsApi.globalSettings).toHaveBeenCalledWith(TOKEN_MOCK);
      expect(result).toEqual({ mode: SpendingLimitMode.Enforce });
    });

    test('gives mode off when no mode is set', async () => {
      (settingsApi.globalSettings as any).mockResolvedValue({ success: true, response: {} });

      expect(await getKeyBudgetOptions()).toEqual({ mode: SpendingLimitMode.Off });
    });

    test('gives mode off when the settings read fails or throws', async () => {
      (settingsApi.globalSettings as any).mockResolvedValueOnce({ success: false });
      expect((await getKeyBudgetOptions()).mode).toBe(SpendingLimitMode.Off);

      (settingsApi.globalSettings as any).mockRejectedValueOnce(new Error('down'));
      expect((await getKeyBudgetOptions()).mode).toBe(SpendingLimitMode.Off);
    });
  });

  test('Should call removeKey action', async () => {
    (assetApi.delete as any).mockResolvedValue(RESPONSE_MOCK);

    const result = await removeKey('platform/my-key', 'etag');

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'platform/my-key', 'etag');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('removeKey also removes the policy the key named', async () => {
    (assetApi.getContent as any).mockResolvedValue({ budget: BUDGET });
    (assetApi.delete as any).mockResolvedValue({ success: true });

    await removeKey('platform/my-key');

    expect(assetApi.delete).toHaveBeenNthCalledWith(
      1,
      TOKEN_MOCK,
      ResourceType.PROJECT_KEY,
      'platform/my-key',
      undefined,
    );
    expect(assetApi.delete).toHaveBeenNthCalledWith(2, TOKEN_MOCK, ResourceType.POLICY, 'IMF/my-key-key');
  });

  test('Should call bulkDeleteKeys action', async () => {
    (assetApi.delete as any).mockResolvedValue({ success: true });

    const result = await bulkDeleteKeys([{ path: 'platform/my-key' }]);

    expect(assetApi.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.PROJECT_KEY, 'platform/my-key', undefined);
    expect(result).toEqual({ success: true });
  });
});
