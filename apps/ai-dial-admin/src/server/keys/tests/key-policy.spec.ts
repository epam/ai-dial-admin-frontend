import { beforeEach, describe, expect, type Mock, test, vi } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { KeyPolicy } from '@/src/models/dial/key-budget';
import { KeyBudget } from '@/src/models/dial/resource';
import { AssetApi } from '@/src/server/core/asset-api';
import {
  createKeyWithPolicy,
  getKeyPolicy,
  removeKeysWithPolicies,
  removeKeyWithPolicy,
  updateKeyWithPolicy,
  type WriteKey,
} from '@/src/server/keys/key-policy';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/server/logger');

const OK = { success: true };
const FAILED = { success: false, status: 422, errorHeader: 'Unprocessable', errorMessage: 'bad' };

const DRAFT: PolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};
const POLICY_BODY = {
  kind: 'budget',
  quantity: 'cost',
  per: ['subject'],
  object: '*',
  cost: { month: 10 },
  priority: 10,
};
const BUDGET: KeyBudget = { policy: 'IMF/newKey-key', costObject: 'IMF' };
const STORED: KeyPolicy = { draft: DRAFT, etag: 'etag-1' };

const createApi = () => ({
  getContent: vi.fn().mockResolvedValue(null),
  getMergedWithEtag: vi.fn(),
  put: vi.fn().mockResolvedValue(OK),
  delete: vi.fn().mockResolvedValue(OK),
});

type ApiMock = ReturnType<typeof createApi>;
const asApi = (api: ApiMock) => api as unknown as AssetApi;

describe('createKeyWithPolicy', () => {
  let api: ApiMock;
  let writeKey: Mock<WriteKey>;

  beforeEach(() => {
    api = createApi();
    writeKey = vi.fn<WriteKey>().mockResolvedValue(OK);
  });

  test('writes only the key when there is no budget', async () => {
    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', undefined, writeKey);

    expect(result).toBe(OK);
    expect(writeKey).toHaveBeenCalledWith();
    expect(api.put).not.toHaveBeenCalled();
  });

  test('writes the policy first, named after the key, then the key bound to it', async () => {
    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey);

    expect(result).toBe(OK);
    expect(api.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key', POLICY_BODY);
    expect(writeKey).toHaveBeenCalledWith(BUDGET);
    expect(api.put.mock.invocationCallOrder[0]).toBeLessThan(writeKey.mock.invocationCallOrder[0]);
  });

  test('trims the cost object', async () => {
    await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', { ...DRAFT, costObject: ' IMF ' }, writeKey);

    expect(api.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key', POLICY_BODY);
    expect(writeKey).toHaveBeenCalledWith(BUDGET);
  });

  test('removes the policy again and reports the key error when the key write fails', async () => {
    writeKey.mockResolvedValue(FAILED);

    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey);

    expect(result).toBe(FAILED);
    expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key');
  });

  test('still reports the key error when the leftover policy cannot be removed', async () => {
    writeKey.mockResolvedValue(FAILED);
    api.delete.mockResolvedValue({ success: false });

    expect(await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey)).toBe(FAILED);
  });

  test('writes no key when the policy write fails', async () => {
    api.put.mockResolvedValue(FAILED);

    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey);

    expect(result).toBe(FAILED);
    expect(writeKey).not.toHaveBeenCalled();
  });

  test('does not overwrite a policy that already exists, and says so', async () => {
    api.getContent.mockResolvedValue({ priority: 10 });

    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey);

    expect(result.success).toBe(false);
    expect(result.status).toBe(409);
    expect(result.errorMessage).toContain('IMF/newKey-key');
    expect(api.put).not.toHaveBeenCalled();
    expect(writeKey).not.toHaveBeenCalled();
  });

  test('reports an existing policy when Core refuses the create with 412', async () => {
    api.put.mockResolvedValue({ success: false, status: 412 });

    const result = await createKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', DRAFT, writeKey);

    expect(result.status).toBe(409);
    expect(result.errorMessage).toContain('IMF/newKey-key');
    expect(writeKey).not.toHaveBeenCalled();
  });
});

describe('getKeyPolicy', () => {
  test('is null for a key without a budget', async () => {
    const api = createApi();

    expect(await getKeyPolicy(asApi(api), TOKEN_MOCK, undefined)).toBeNull();
    expect(api.getMergedWithEtag).not.toHaveBeenCalled();
  });

  test('reads the draft and the ETag of the policy the budget names', async () => {
    const api = createApi();
    api.getMergedWithEtag.mockResolvedValue({
      success: true,
      etag: 'etag-9',
      response: { cost: { month: 10 }, object: '*', per: ['subject'] },
    });

    const result = await getKeyPolicy(asApi(api), TOKEN_MOCK, BUDGET);

    expect(api.getMergedWithEtag).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key');
    expect(result).toEqual({ draft: DRAFT, etag: 'etag-9' });
  });

  test('is null when the policy cannot be read', async () => {
    const api = createApi();
    api.getMergedWithEtag.mockResolvedValue({ success: false });

    expect(await getKeyPolicy(asApi(api), TOKEN_MOCK, BUDGET)).toBeNull();
  });
});

describe('updateKeyWithPolicy', () => {
  let api: ApiMock;
  let writeKey: Mock<WriteKey>;

  const update = (patch: Partial<Parameters<typeof updateKeyWithPolicy>[2]> = {}) =>
    updateKeyWithPolicy(asApi(api), TOKEN_MOCK, {
      keyName: 'newKey',
      originalBudget: BUDGET,
      originalPolicy: STORED,
      nextDraft: DRAFT,
      isKeyWriteNeeded: false,
      writeKey,
      ...patch,
    });

  beforeEach(() => {
    api = createApi();
    writeKey = vi.fn<WriteKey>().mockResolvedValue(OK);
  });

  describe('switching the budget off', () => {
    test('writes the key without a budget, then removes the policy it named', async () => {
      const result = await update({ nextDraft: undefined });

      expect(result).toBe(OK);
      expect(writeKey).toHaveBeenCalledWith();
      expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key');
      expect(writeKey.mock.invocationCallOrder[0]).toBeLessThan(api.delete.mock.invocationCallOrder[0]);
    });

    test('only writes the key when it had no budget', async () => {
      await update({ nextDraft: undefined, originalBudget: undefined, originalPolicy: null });

      expect(writeKey).toHaveBeenCalledWith();
      expect(api.delete).not.toHaveBeenCalled();
    });

    test('keeps the policy when the key write fails', async () => {
      writeKey.mockResolvedValue(FAILED);

      expect(await update({ nextDraft: undefined })).toBe(FAILED);
      expect(api.delete).not.toHaveBeenCalled();
    });

    test('reports a policy that cannot be removed', async () => {
      const failed = { success: false, errorHeader: 'Forbidden' };
      api.delete.mockResolvedValue(failed);

      expect(await update({ nextDraft: undefined })).toBe(failed);
    });
  });

  describe('adding a budget to a key without one', () => {
    test('creates the policy and writes the key bound to it', async () => {
      const result = await update({ originalBudget: undefined, originalPolicy: null });

      expect(result).toBe(OK);
      expect(api.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key', POLICY_BODY);
      expect(writeKey).toHaveBeenCalledWith(BUDGET);
    });
  });

  describe('editing the policy in place', () => {
    const EDITED: PolicyDraft = { ...DRAFT, limits: [{ window: LimitWindow.Month, amount: 20 }] };

    test('writes the changed policy with the stored priority and ETag, and leaves the key alone', async () => {
      api.getContent.mockResolvedValue({ priority: 30 });

      const result = await update({ nextDraft: EDITED });

      expect(result).toBe(OK);
      expect(api.put).toHaveBeenCalledWith(
        TOKEN_MOCK,
        ResourceType.POLICY,
        'IMF/newKey-key',
        { ...POLICY_BODY, cost: { month: 20 }, priority: 30 },
        { etag: 'etag-1' },
      );
      expect(writeKey).not.toHaveBeenCalled();
    });

    test('falls back to the default priority when the stored one is unreadable', async () => {
      await update({ nextDraft: EDITED });

      expect(api.put).toHaveBeenCalledWith(
        TOKEN_MOCK,
        ResourceType.POLICY,
        'IMF/newKey-key',
        { ...POLICY_BODY, cost: { month: 20 } },
        { etag: 'etag-1' },
      );
    });

    test('writes a priority edited in JSON over the stored one, as a policy-only change', async () => {
      api.getContent.mockResolvedValue({ priority: 30 });

      const result = await update({ nextDraft: { ...DRAFT, priority: 20 } });

      expect(result).toBe(OK);
      expect(api.put).toHaveBeenCalledWith(
        TOKEN_MOCK,
        ResourceType.POLICY,
        'IMF/newKey-key',
        { ...POLICY_BODY, priority: 20 },
        { etag: 'etag-1' },
      );
      expect(writeKey).not.toHaveBeenCalled();
    });

    test('writes the policy first, then the key with the budget it already had', async () => {
      await update({ nextDraft: EDITED, isKeyWriteNeeded: true });

      expect(writeKey).toHaveBeenCalledWith(BUDGET);
      expect(api.put.mock.invocationCallOrder[0]).toBeLessThan(writeKey.mock.invocationCallOrder[0]);
    });

    test('writes no key when the policy write fails', async () => {
      api.put.mockResolvedValue(FAILED);

      expect(await update({ nextDraft: EDITED, isKeyWriteNeeded: true })).toBe(FAILED);
      expect(writeKey).not.toHaveBeenCalled();
    });

    test('writes no policy when its fields did not change, and the key only when needed', async () => {
      await update();
      expect(api.put).not.toHaveBeenCalled();
      expect(writeKey).not.toHaveBeenCalled();

      await update({ isKeyWriteNeeded: true });
      expect(api.put).not.toHaveBeenCalled();
      expect(writeKey).toHaveBeenCalledWith(BUDGET);
    });

    test('creates the policy at the path the budget names when it could not be read', async () => {
      await update({ originalPolicy: null, isKeyWriteNeeded: true });

      expect(api.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key', POLICY_BODY);
      expect(writeKey).toHaveBeenCalledWith(BUDGET);
    });
  });

  describe('changing the cost object', () => {
    const MOVED: PolicyDraft = { ...DRAFT, costObject: 'EDU' };
    const MOVED_BUDGET: KeyBudget = { policy: 'EDU/newKey-key', costObject: 'EDU' };

    test('creates the policy in the new folder, binds the key to it, then removes the old policy', async () => {
      const result = await update({ nextDraft: MOVED });

      expect(result).toBe(OK);
      expect(api.put).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'EDU/newKey-key', POLICY_BODY);
      expect(writeKey).toHaveBeenCalledWith(MOVED_BUDGET);
      expect(api.delete).toHaveBeenCalledOnce();
      expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key');
    });

    test('removes the new policy and keeps the old one when the key write fails', async () => {
      writeKey.mockResolvedValue(FAILED);

      expect(await update({ nextDraft: MOVED })).toBe(FAILED);
      expect(api.delete).toHaveBeenCalledOnce();
      expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'EDU/newKey-key');
    });

    test('reports an old policy that cannot be removed', async () => {
      const failed = { success: false, errorHeader: 'Forbidden' };
      api.delete.mockResolvedValue(failed);

      expect(await update({ nextDraft: MOVED })).toBe(failed);
    });

    test('stops when the policy of the new folder already exists', async () => {
      api.getContent.mockResolvedValue({ priority: 10 });

      const result = await update({ nextDraft: MOVED });

      expect(result.status).toBe(409);
      expect(writeKey).not.toHaveBeenCalled();
      expect(api.delete).not.toHaveBeenCalled();
    });
  });
});

describe('removeKeyWithPolicy', () => {
  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
  });

  test('deletes the key, then the policy its budget names', async () => {
    api.getContent.mockResolvedValue({ budget: BUDGET });

    const result = await removeKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey', 'etag-1');

    expect(result).toBe(OK);
    expect(api.delete).toHaveBeenNthCalledWith(1, TOKEN_MOCK, ResourceType.PROJECT_KEY, 'newKey', 'etag-1');
    expect(api.delete).toHaveBeenNthCalledWith(2, TOKEN_MOCK, ResourceType.POLICY, 'IMF/newKey-key');
  });

  test('deletes only the key when it has no budget', async () => {
    api.getContent.mockResolvedValue({ project: 'p' });

    await removeKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey');

    expect(api.delete).toHaveBeenCalledOnce();
  });

  test('deletes only the key when it cannot be read first', async () => {
    // Accepted trade-off (design D7): without the pre-read the policy path is unknown, so the policy is left behind.
    await removeKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey');

    expect(api.delete).toHaveBeenCalledOnce();
  });

  test('keeps the policy when the key delete fails', async () => {
    api.getContent.mockResolvedValue({ budget: BUDGET });
    api.delete.mockResolvedValue(FAILED);

    expect(await removeKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey')).toBe(FAILED);
    expect(api.delete).toHaveBeenCalledOnce();
  });

  test('reports a policy that cannot be removed', async () => {
    const failed = { success: false, errorHeader: 'Forbidden' };
    api.getContent.mockResolvedValue({ budget: BUDGET });
    api.delete.mockResolvedValueOnce(OK).mockResolvedValueOnce(failed);

    expect(await removeKeyWithPolicy(asApi(api), TOKEN_MOCK, 'newKey')).toBe(failed);
  });
});

describe('removeKeysWithPolicies', () => {
  test('removes every key with its policy, one after another', async () => {
    const api = createApi();
    api.getContent.mockResolvedValue({ budget: BUDGET });

    const result = await removeKeysWithPolicies(asApi(api), TOKEN_MOCK, [{ path: 'a' }, { path: 'b' }]);

    expect(result).toEqual(OK);
    expect(api.delete).toHaveBeenCalledTimes(4);
  });

  test('stops at the first key that fails', async () => {
    const api = createApi();
    api.delete.mockResolvedValue(FAILED);

    const result = await removeKeysWithPolicies(asApi(api), TOKEN_MOCK, [{ path: 'a' }, { path: 'b' }]);

    expect(result).toBe(FAILED);
    expect(api.delete).toHaveBeenCalledOnce();
  });
});
