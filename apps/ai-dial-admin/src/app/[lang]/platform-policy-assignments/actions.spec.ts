import { beforeEach, describe, expect, test, vi } from 'vitest';

import { assetApi } from '@/src/app/api/api';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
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
import { RESPONSE_MOCK, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  bulkDeletePolicyAssignments,
  createPolicyAssignment,
  getPolicyAssignment,
  getPolicyAssignmentBudgets,
  getPolicyAssignmentEntity,
  getPolicyAssignments,
  removePolicyAssignment,
  updatePolicyAssignment,
} from './actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/policies/assignment-pair');

const ENTITY = { name: 'grant-1', costObject: 'team-a' } as PolicyAssignmentEntity;
const NEXT = { ...ENTITY, ticket: 'T-1' } as PolicyAssignmentEntity;

describe('Platform policy assignments :: server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(getIsEnableAuthToggle).mockReturnValue(true);
  });

  test('lists assignments under a cost object folder with the token', async () => {
    vi.mocked(assetApi.list).mockResolvedValue(RESPONSE_MOCK as never);

    const result = await getPolicyAssignments('team-a/');

    expect(assetApi.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY_ASSIGNMENT, 'team-a/');
    expect(result).toBe(RESPONSE_MOCK);
  });

  test('lists the budgets a cap can hang on through the pair module with the token', async () => {
    vi.mocked(getAttachableBudgets).mockResolvedValue(['grant-1']);

    expect(await getPolicyAssignmentBudgets('team-a')).toEqual(['grant-1']);
    expect(getAttachableBudgets).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, 'team-a');
  });

  test('creates the pair through the pair module with the token', async () => {
    vi.mocked(createAssignmentPair).mockResolvedValue(RESPONSE_MOCK);

    expect(await createPolicyAssignment(ENTITY)).toBe(RESPONSE_MOCK);
    expect(createAssignmentPair).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, ENTITY);
  });

  test('reads the plain entity of a pair for callers that duplicate it', async () => {
    vi.mocked(getAssignmentPair).mockResolvedValue({
      success: true,
      response: { entity: ENTITY, etags: { assignment: 'a-1' } },
    });

    const result = await getPolicyAssignmentEntity('team-a/grant-1', 'etag');

    expect(result.response).toBe(ENTITY);
    expect(result.success).toBe(true);
  });

  test('passes a failed read through without an entity', async () => {
    vi.mocked(getAssignmentPair).mockResolvedValue({ success: false, status: 404 });

    const result = await getPolicyAssignmentEntity('team-a/missing', 'etag');

    expect(result.success).toBe(false);
    expect(result.response).toBeUndefined();
  });

  test('reads one pair with its etag', async () => {
    vi.mocked(getAssignmentPair).mockResolvedValue(RESPONSE_MOCK);

    expect(await getPolicyAssignment('team-a/grant-1', 'etag')).toBe(RESPONSE_MOCK);
    expect(getAssignmentPair).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, 'team-a/grant-1', 'etag');
  });

  test('updates with the original, the edited entity and both etags', async () => {
    vi.mocked(updateAssignmentPair).mockResolvedValue(RESPONSE_MOCK);
    const etags = { policy: 'p', assignment: 'a' };

    expect(await updatePolicyAssignment(ENTITY, NEXT, etags)).toBe(RESPONSE_MOCK);
    expect(updateAssignmentPair).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, ENTITY, NEXT, etags);
  });

  test('removes a pair conditionally on the assignment etag', async () => {
    vi.mocked(removeAssignmentPair).mockResolvedValue(RESPONSE_MOCK);

    expect(await removePolicyAssignment('team-a/grant-1', 'etag')).toBe(RESPONSE_MOCK);
    expect(removeAssignmentPair).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, 'team-a/grant-1', 'etag');
  });

  test('bulk-deletes pairs through the fail-fast helper', async () => {
    vi.mocked(removeAssignmentPairs).mockResolvedValue(RESPONSE_MOCK);

    expect(await bulkDeletePolicyAssignments([{ path: 'team-a/a' }])).toBe(RESPONSE_MOCK);
    expect(removeAssignmentPairs).toHaveBeenCalledWith(assetApi, TOKEN_MOCK, [{ path: 'team-a/a' }]);
  });
});
