import { DEFAULT_PRIORITY } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { Token } from '@/src/models/auth';
import { DialPolicy } from '@/src/models/dial/policy';
import { KeyPolicy } from '@/src/models/dial/key-budget';
import { DialKeyResource, DialPolicyResource, KeyBudget } from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { AssetApi } from '@/src/server/core/asset-api';
import { errorObjLog } from '@/src/server/logger';
import { ResourceType } from '@/src/types/resource-type';
import { fromKeyPolicy, getKeyPolicyPath, toKeyBudget } from '@/src/utils/keys/budget';
import { hasPolicyChanged, toPolicyPayload } from '@/src/utils/policies/pair';

const HTTP_CONFLICT = 409;
const HTTP_PRECONDITION_FAILED = 412;

/** Writes the key itself with the budget it is to carry, or without one; the caller owns the payload. */
export type WriteKey = (budget?: KeyBudget) => Promise<ServerActionResponse>;

const policyExists = (path: string): ServerActionResponse => ({
  success: false,
  status: HTTP_CONFLICT,
  errorHeader: 'Policy already exists',
  errorMessage: `A policy ${path} already exists, so the key's own policy cannot be created. Choose another key name or cost object.`,
});

/**
 * Creates the policy at `path` without overwriting: an existing one is reported, not replaced. A key's policy takes
 * `DEFAULT_PRIORITY` because Core requires a priority on a budget but never orders or ties a key's budget with others.
 */
const createPolicy = async (
  api: AssetApi,
  token: Token,
  path: string,
  draft: PolicyDraft,
): Promise<ServerActionResponse> => {
  const existing = await api.getContent<DialPolicy>(token, ResourceType.POLICY, path);
  if (existing != null) return policyExists(path);

  const result = await api.put(token, ResourceType.POLICY, path, toPolicyPayload(draft, DEFAULT_PRIORITY));
  return !result.success && result.status === HTTP_PRECONDITION_FAILED ? policyExists(path) : result;
};

/** A failed delete leaves a policy nobody is bound to, which pays nothing: the caller's own error is the one to show. */
const deleteLeftoverPolicy = async (api: AssetApi, token: Token, path: string): Promise<void> => {
  const result = await api.delete(token, ResourceType.POLICY, path);
  if (!result.success) {
    errorObjLog(result, `Failed to remove policy ${path} after a failed key write`);
  }
};

/**
 * Creates the key's own policy, then the key bound to it. A key written without a draft is a plain key write. A
 * failed key write removes the policy again, and its error is the one reported.
 */
export const createKeyWithPolicy = async (
  api: AssetApi,
  token: Token,
  keyName: string,
  draft: PolicyDraft | undefined,
  writeKey: WriteKey,
): Promise<ServerActionResponse> => {
  if (!draft) return writeKey();

  const costObject = draft.costObject.trim();
  const path = getKeyPolicyPath(keyName, costObject);
  const policy = await createPolicy(api, token, path, { ...draft, costObject });
  if (!policy.success) return policy;

  const key = await writeKey(toKeyBudget(path, costObject));
  if (!key.success) {
    await deleteLeftoverPolicy(api, token, path);
  }
  return key;
};

/** The policy a key's budget names, with the ETag its next write carries; null when there is none to read. */
export const getKeyPolicy = async (api: AssetApi, token: Token, budget?: KeyBudget): Promise<KeyPolicy | null> => {
  if (!budget) return null;
  const policy = await api.getMergedWithEtag<DialPolicyResource>(token, ResourceType.POLICY, budget.policy);
  if (!policy.success || !policy.response) return null;
  return { draft: fromKeyPolicy(policy.response, budget.costObject), etag: policy.etag };
};

export interface KeyPolicyUpdate {
  keyName: string;
  originalBudget?: KeyBudget;
  /** Null or absent when the policy the key names could not be read; it is then written as new. */
  originalPolicy?: KeyPolicy | null;
  /** Undefined switches the budget off. */
  nextDraft?: PolicyDraft;
  /** Whether the key itself changed; a policy-only edit leaves the key alone. */
  isKeyWriteNeeded: boolean;
  writeKey: WriteKey;
}

/** Deletes a policy the key no longer names; its failure is returned, as for a deleted assignment's policy. */
const deleteReplacedPolicy = async (api: AssetApi, token: Token, path: string): Promise<ServerActionResponse> =>
  api.delete(token, ResourceType.POLICY, path);

const switchBudgetOff = async (
  api: AssetApi,
  token: Token,
  { originalBudget, writeKey }: KeyPolicyUpdate,
): Promise<ServerActionResponse> => {
  const key = await writeKey();
  if (!key.success || !originalBudget) return key;
  const removed = await deleteReplacedPolicy(api, token, originalBudget.policy);
  return removed.success ? key : removed;
};

/** The folder of a policy is its cost object, so a new one means a new policy there and the old one removed. */
const moveBudget = async (
  api: AssetApi,
  token: Token,
  { keyName, originalBudget, writeKey }: KeyPolicyUpdate,
  next: PolicyDraft,
): Promise<ServerActionResponse> => {
  const created = await createKeyWithPolicy(api, token, keyName, next, writeKey);
  if (!created.success || !originalBudget) return created;
  const removed = await deleteReplacedPolicy(api, token, originalBudget.policy);
  return removed.success ? created : removed;
};

/** Writes the policy a key names where it is, with the stored priority and the ETag it was read with. */
const writeOwnPolicy = async (
  api: AssetApi,
  token: Token,
  budget: KeyBudget,
  original: KeyPolicy | null | undefined,
  next: PolicyDraft,
): Promise<ServerActionResponse> => {
  if (!original) return createPolicy(api, token, budget.policy, next);
  if (!hasPolicyChanged(original.draft, next)) return { success: true };
  const stored = await api.getContent<DialPolicy>(token, ResourceType.POLICY, budget.policy);
  return api.put(
    token,
    ResourceType.POLICY,
    budget.policy,
    toPolicyPayload(next, stored?.priority ?? DEFAULT_PRIORITY),
    {
      etag: original.etag,
    },
  );
};

/**
 * Saves a key and its policy: the policy first when its fields changed, then the key. A new budget is created like
 * on key creation, a switched-off one removes the policy after the key, and a changed cost object moves the policy.
 */
export const updateKeyWithPolicy = async (
  api: AssetApi,
  token: Token,
  update: KeyPolicyUpdate,
): Promise<ServerActionResponse> => {
  const { keyName, originalBudget, originalPolicy, nextDraft, isKeyWriteNeeded, writeKey } = update;
  if (!nextDraft) return originalBudget ? switchBudgetOff(api, token, update) : writeKey();
  if (!originalBudget) return createKeyWithPolicy(api, token, keyName, nextDraft, writeKey);

  const costObject = nextDraft.costObject.trim();
  const next = { ...nextDraft, costObject };
  if (costObject !== originalBudget.costObject) return moveBudget(api, token, update, next);

  const policy = await writeOwnPolicy(api, token, originalBudget, originalPolicy, next);
  if (!policy.success) return policy;
  return isKeyWriteNeeded ? writeKey(originalBudget) : policy;
};

/**
 * Deletes the key, then the policy it names; the policy of a key without budget is none. The key is read first to learn
 * the policy path, so a failed pre-read deletes the key alone and leaves its policy behind — an accepted trade-off (design D7).
 */
export const removeKeyWithPolicy = async (
  api: AssetApi,
  token: Token,
  path: string,
  etag?: string,
): Promise<ServerActionResponse> => {
  const stored = await api.getContent<DialKeyResource>(token, ResourceType.PROJECT_KEY, path);
  const key = await api.delete(token, ResourceType.PROJECT_KEY, path, etag);
  if (!key.success || !stored?.budget) return key;
  return api.delete(token, ResourceType.POLICY, stored.budget.policy);
};

/** Fail-fast, one key at a time: Core has no bulk delete. */
export const removeKeysWithPolicies = async (
  api: AssetApi,
  token: Token,
  paths: { path: string }[],
): Promise<ServerActionResponse> => {
  for (const { path } of paths) {
    const result = await removeKeyWithPolicy(api, token, path);
    if (!result.success) return result;
  }
  return { success: true };
};
