'use server';

import { cookies, headers } from 'next/headers';

import { assetApi } from '@/src/app/api/api';
import {
  PolicyAssignmentEntity,
  PolicyAssignmentEtags,
} from '@/src/components/Assets/Platform/PolicyAssignments/models';
import {
  createAssignmentPair,
  getAssignmentPair,
  getAttachableBudgets,
  removeAssignmentPair,
  removeAssignmentPairs,
  updateAssignmentPair,
} from '@/src/server/policies/assignment-pair';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

export async function getPolicyAssignments(path: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.list(token, ResourceType.POLICY_ASSIGNMENT, path);
}

export async function createPolicyAssignment(entity: PolicyAssignmentEntity) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  // A new or duplicated assignment ranks after the budgets of its cost object rather than inheriting a priority.
  return createAssignmentPair(assetApi, token, { ...entity, priority: undefined });
}

export async function getPolicyAssignment(path: string, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return getAssignmentPair(assetApi, token, path, etag);
}

/**
 * The assignment as the plain entity, for callers that treat it like any other asset (duplicate reads a row this
 * way). The details page keeps `getPolicyAssignment`, because saving needs the etags it returns next to the entity.
 */
export async function getPolicyAssignmentEntity(path: string, etag: string) {
  const res = await getPolicyAssignment(path, etag);
  return { ...res, response: res.response?.entity };
}

export async function updatePolicyAssignment(
  original: PolicyAssignmentEntity,
  next: PolicyAssignmentEntity,
  etags: PolicyAssignmentEtags,
) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return updateAssignmentPair(assetApi, token, original, next, etags);
}

export async function removePolicyAssignment(path: string, etag?: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return removeAssignmentPair(assetApi, token, path, etag);
}

export async function bulkDeletePolicyAssignments(paths: { path: string }[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return removeAssignmentPairs(assetApi, token, paths);
}

export async function getPolicyAssignmentBudgets(costObject: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return getAttachableBudgets(assetApi, token, costObject);
}
