import {
  PolicyAssignmentEntity,
  PolicyAssignmentWithEtags,
} from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { DEFAULT_PRIORITY } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { DialPolicy, DialPolicyAssignment } from '@/src/models/dial/policy';
import { DialPolicyAssignmentResource, DialPolicyResource } from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { Token } from '@/src/models/auth';
import { AssetApi } from '@/src/server/core/asset-api';
import { errorObjLog } from '@/src/server/logger';
import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import {
  fromPair,
  getPairPath,
  hasAssignmentChanged,
  hasPolicyChanged,
  toAssignmentPayload,
  toPolicyPayload,
} from '@/src/utils/policies/pair';
import { getCostObjectOfRecord } from '@/src/utils/policies/path';
import { getNextPriority } from '@/src/utils/policies/priority';
import { getItemPaths } from '@/src/utils/policies/rows';

const HTTP_CONFLICT = 409;

/** The priorities of the budgets already in a cost object, so a new one can rank after them. */
const getCostObjectPriorities = async (api: AssetApi, token: Token, costObject: string): Promise<number[]> => {
  try {
    const rows = await api.list(token, ResourceType.POLICY, `${PLATFORM_ROOT_FOLDER}/${costObject}/`);
    const policies = await Promise.all(
      getItemPaths(rows).map((path) => api.getContent<DialPolicy>(token, ResourceType.POLICY, path)),
    );
    return policies.flatMap((policy) => (policy?.priority == null ? [] : [policy.priority]));
  } catch (error) {
    // Not being able to read the cost object only costs the priority a better guess: Core still checks ties.
    errorObjLog(error, 'Failed to read policy priorities of a cost object');
    return [];
  }
};

const writePolicy = async (
  api: AssetApi,
  token: Token,
  entity: PolicyAssignmentEntity,
  extraPriorities: number[] = [],
): Promise<{ result: ServerActionResponse; priority: number }> => {
  const priorities = await getCostObjectPriorities(api, token, entity.costObject);
  const priority = getNextPriority([...priorities, ...extraPriorities]);
  const result = await api.put(
    token,
    ResourceType.POLICY,
    getPairPath(entity.name, entity.costObject),
    toPolicyPayload(entity, priority),
  );
  return { result, priority };
};

const deleteOwnPolicy = async (api: AssetApi, token: Token, path: string): Promise<void> => {
  const result = await api.delete(token, ResourceType.POLICY, path);
  if (!result.success) {
    // An unassigned policy pays nothing, so the leftover is harmless; the original error is what the user needs.
    errorObjLog(result, `Failed to remove policy ${path} after a failed assignment write`);
  }
};

/**
 * Creates the budget policy, then the assignment that references it. Core checks a priority tie on the
 * assignment write, so a 409 there is retried once with a policy re-created at a higher priority. A failed
 * assignment removes the policy again, and its error is the one reported.
 */
export const createAssignmentPair = async (
  api: AssetApi,
  token: Token,
  entity: PolicyAssignmentEntity,
): Promise<ServerActionResponse> => {
  const path = getPairPath(entity.name, entity.costObject);
  const policy = await writePolicy(api, token, entity);
  if (!policy.result.success) return policy.result;

  let assignment = await api.put(token, ResourceType.POLICY_ASSIGNMENT, path, toAssignmentPayload(entity));

  if (!assignment.success && assignment.status === HTTP_CONFLICT) {
    await deleteOwnPolicy(api, token, path);
    const retried = await writePolicy(api, token, entity, [policy.priority]);
    if (!retried.result.success) return retried.result;
    assignment = await api.put(token, ResourceType.POLICY_ASSIGNMENT, path, toAssignmentPayload(entity));
  }

  if (!assignment.success) {
    await deleteOwnPolicy(api, token, path);
  }
  return assignment;
};

export const getAssignmentPair = async (
  api: AssetApi,
  token: Token,
  path: string,
  etag: string,
): Promise<ServerActionResponse<PolicyAssignmentWithEtags>> => {
  const assignment = await api.getMergedWithEtag<DialPolicyAssignmentResource>(
    token,
    ResourceType.POLICY_ASSIGNMENT,
    path,
    etag,
  );
  if (!assignment.success || !assignment.response) {
    // Nothing to build an entity from: hand the failed read back unchanged.
    return assignment as unknown as ServerActionResponse<PolicyAssignmentWithEtags>;
  }

  const policy = assignment.response.policy
    ? await api.getMergedWithEtag<DialPolicyResource>(token, ResourceType.POLICY, assignment.response.policy, etag)
    : null;

  const entity = {
    ...fromPair({
      name: assignment.response.name,
      costObject: getCostObjectOfRecord(path),
      policy: policy?.success ? policy.response : null,
      assignment: assignment.response,
    }),
    _metadata: assignment.response._metadata,
  };
  return {
    success: true,
    response: { entity, etags: { assignment: assignment.etag, policy: policy?.success ? policy.etag : undefined } },
  };
};

/** The cost object is the folder of both paths, so changing it creates the pair there and removes the old one. */
const movePair = async (
  api: AssetApi,
  token: Token,
  original: PolicyAssignmentEntity,
  next: PolicyAssignmentEntity,
): Promise<ServerActionResponse> => {
  const created = await createAssignmentPair(api, token, next);
  if (!created.success) return created;
  return removeAssignmentPair(api, token, getPairPath(original.name, original.costObject));
};

export const updateAssignmentPair = async (
  api: AssetApi,
  token: Token,
  original: PolicyAssignmentEntity,
  next: PolicyAssignmentEntity,
  etags: PolicyAssignmentWithEtags['etags'],
): Promise<ServerActionResponse> => {
  if (original.costObject !== next.costObject) return movePair(api, token, original, next);

  const path = getPairPath(next.name, next.costObject);
  let result: ServerActionResponse = { success: true };

  if (!next.isPolicyShared && hasPolicyChanged(original, next)) {
    const stored = await api.getContent<DialPolicy>(token, ResourceType.POLICY, path);
    result = await api.put(
      token,
      ResourceType.POLICY,
      path,
      toPolicyPayload(next, stored?.priority ?? DEFAULT_PRIORITY),
      {
        etag: etags.policy,
      },
    );
    if (!result.success) return result;
  }
  if (hasAssignmentChanged(original, next)) {
    result = await api.put(token, ResourceType.POLICY_ASSIGNMENT, path, toAssignmentPayload(next), {
      etag: etags.assignment,
    });
  }
  return result;
};

/**
 * Deletes the assignment, then the policy it owns. A policy under another name belongs to someone else, so it is
 * left alone: only a policy at the assignment's own path is removed.
 */
export const removeAssignmentPair = async (
  api: AssetApi,
  token: Token,
  path: string,
  etag?: string,
): Promise<ServerActionResponse> => {
  const stored = await api.getContent<DialPolicyAssignment>(token, ResourceType.POLICY_ASSIGNMENT, path);
  const assignment = await api.delete(token, ResourceType.POLICY_ASSIGNMENT, path, etag);
  if (!assignment.success || stored?.policy !== path) return assignment;
  return api.delete(token, ResourceType.POLICY, path);
};

/** Fail-fast, one pair at a time: Core has no bulk delete. */
export const removeAssignmentPairs = async (
  api: AssetApi,
  token: Token,
  paths: { path: string }[],
): Promise<ServerActionResponse> => {
  for (const { path } of paths) {
    const result = await removeAssignmentPair(api, token, path);
    if (!result.success) return result;
  }
  return { success: true };
};
