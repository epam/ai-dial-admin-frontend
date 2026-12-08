import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { AssetApi } from '@/src/server/core/asset-api';
import {
  createAssignmentPair,
  getAssignmentPair,
  getAttachableBudgets,
  removeAssignmentPair,
  removeAssignmentPairs,
  updateAssignmentPair,
} from '@/src/server/policies/assignment-pair';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';

vi.mock('@/src/server/logger');

const OK = { success: true };
const CONFLICT = { success: false, status: 409, errorHeader: 'Conflict', errorMessage: 'same priority' };
const UNPROCESSABLE = { success: false, status: 422, errorHeader: 'Unprocessable', errorMessage: 'bad' };

const ENTITY: PolicyAssignmentEntity = {
  name: 'grant-1',
  costObject: 'team-a',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  limits: [{ window: LimitWindow.Month, amount: 200 }],
  subject: { mode: SubjectMode.Everyone, tags: [] },
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

const POLICY_BODY = {
  kind: 'budget',
  quantity: 'cost',
  per: ['subject'],
  object: '*',
  cost: { month: 200 },
};

const createApi = () => ({
  list: vi.fn().mockResolvedValue([]),
  getContent: vi.fn(),
  getMergedWithEtag: vi.fn(),
  put: vi.fn().mockResolvedValue(OK),
  delete: vi.fn().mockResolvedValue(OK),
});

type ApiMock = ReturnType<typeof createApi>;
const asApi = (api: ApiMock) => api as unknown as AssetApi;

describe('createAssignmentPair', () => {
  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
  });

  test('writes the policy first, then the assignment, under the same path', async () => {
    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(result).toBe(OK);
    expect(api.put).toHaveBeenNthCalledWith(1, TOKEN_MOCK, ResourceType.POLICY, 'team-a/grant-1', {
      ...POLICY_BODY,
      priority: 10,
    });
    expect(api.put).toHaveBeenNthCalledWith(
      2,
      TOKEN_MOCK,
      ResourceType.POLICY_ASSIGNMENT,
      'team-a/grant-1',
      expect.objectContaining({ policy: 'team-a/grant-1', costObject: 'team-a' }),
    );
    expect(api.delete).not.toHaveBeenCalled();
  });

  test.each([
    [{ isPerSubject: false, isPerObject: false }, []],
    [{ isPerSubject: false, isPerObject: true }, ['object']],
    [{ isPerSubject: true, isPerObject: true }, ['subject', 'object']],
  ])('writes the policy with the chosen sharing %j as per %j', async (sharing, per) => {
    await createAssignmentPair(asApi(api), TOKEN_MOCK, { ...ENTITY, sharing });

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ per }));
  });

  test('ranks the policy after the budgets already in the cost object', async () => {
    api.list.mockResolvedValue([
      { path: 'team-a/other', nodeType: 'item' },
      { path: 'team-a/capped', nodeType: 'item' },
    ]);
    api.getContent.mockResolvedValueOnce({ priority: 10 }).mockResolvedValueOnce({});

    await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(api.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'platform/team-a/');
    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 20 }));
  });

  test('still writes with the default priority when the cost object cannot be read', async () => {
    api.list.mockRejectedValue(new Error('down'));

    await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 10 }));
  });

  test('returns a policy rejection without writing the assignment', async () => {
    api.put.mockResolvedValueOnce(UNPROCESSABLE);

    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(result).toBe(UNPROCESSABLE);
    expect(api.put).toHaveBeenCalledOnce();
  });

  test('removes the policy again when the assignment is rejected and reports the assignment error', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(UNPROCESSABLE);

    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(result).toBe(UNPROCESSABLE);
    expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'team-a/grant-1');
  });

  test('still reports the assignment error when the compensating delete fails too', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(UNPROCESSABLE);
    api.delete.mockResolvedValue({ success: false, errorHeader: 'Down' });

    expect(await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY)).toBe(UNPROCESSABLE);
  });

  test('retries once at a higher priority when the assignment ties with another budget', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT).mockResolvedValue(OK);

    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(result).toBe(OK);
    expect(api.put).toHaveBeenCalledTimes(4);
    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 10 }));
    expect(api.put.mock.calls[2][3]).toEqual(expect.objectContaining({ priority: 20 }));
    expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'team-a/grant-1');
  });

  test('gives up after one retry, removes the policy and reports the conflict', async () => {
    api.put
      .mockResolvedValueOnce(OK)
      .mockResolvedValueOnce(CONFLICT)
      .mockResolvedValueOnce(OK)
      .mockResolvedValue(CONFLICT);

    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY);

    expect(result).toBe(CONFLICT);
    expect(api.delete).toHaveBeenCalledTimes(2);
  });

  test('returns the error of a failed policy re-write during the retry', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT).mockResolvedValueOnce(UNPROCESSABLE);

    expect(await createAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY)).toBe(UNPROCESSABLE);
  });
});

describe('getAssignmentPair', () => {
  test('reads the assignment, then its policy, and returns the entity with both etags', async () => {
    const api = createApi();
    api.getMergedWithEtag
      .mockResolvedValueOnce({
        success: true,
        etag: 'a-etag',
        response: { name: 'grant-1', policy: 'team-a/grant-1', costObject: 'team-a', ticket: 'T-1' },
      })
      .mockResolvedValueOnce({ success: true, etag: 'p-etag', response: { ...POLICY_BODY, priority: 10 } });

    const result = await getAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/grant-1', '*');

    expect(api.getMergedWithEtag).toHaveBeenNthCalledWith(2, TOKEN_MOCK, ResourceType.POLICY, 'team-a/grant-1', '*');
    expect(result.response?.etags).toEqual({ assignment: 'a-etag', policy: 'p-etag' });
    expect(result.response?.entity).toEqual(
      expect.objectContaining({ name: 'grant-1', costObject: 'team-a', ticket: 'T-1', isPolicyShared: false }),
    );
  });

  test('marks the policy shared when it cannot be read', async () => {
    const api = createApi();
    api.getMergedWithEtag
      .mockResolvedValueOnce({ success: true, etag: 'a', response: { name: 'g', policy: 'team-a/other' } })
      .mockResolvedValueOnce({ success: false });

    const result = await getAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/g', '*');

    expect(result.response?.entity.isPolicyShared).toBe(true);
    expect(result.response?.etags.policy).toBeUndefined();
  });

  test('returns a failed assignment read unchanged', async () => {
    const api = createApi();
    const failure = { success: false, errorHeader: 'Not Found' };
    api.getMergedWithEtag.mockResolvedValue(failure);

    expect(await getAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/g', '*')).toBe(failure);
    expect(api.getMergedWithEtag).toHaveBeenCalledOnce();
  });
});

describe('updateAssignmentPair', () => {
  let api: ApiMock;
  const etags = { policy: 'p', assignment: 'a' };

  beforeEach(() => {
    api = createApi();
  });

  test('a subject edit writes the assignment only, with its etag', async () => {
    const next = { ...ENTITY, ticket: 'T-9' };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, next, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY_ASSIGNMENT,
      'team-a/grant-1',
      expect.objectContaining({ ticket: 'T-9' }),
      { etag: 'a' },
    );
  });

  test('a limit edit writes the policy only, keeping the stored priority', async () => {
    api.getContent.mockResolvedValue({ priority: 30 });
    const next = { ...ENTITY, limits: [{ window: LimitWindow.Month, amount: 5 }] };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, next, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY,
      'team-a/grant-1',
      { ...POLICY_BODY, cost: { month: 5 }, priority: 30 },
      { etag: 'p' },
    );
  });

  test('a sharing-only edit writes the policy with the new per and not the assignment', async () => {
    api.getContent.mockResolvedValue({ priority: 30 });
    const next = { ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, next, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY,
      'team-a/grant-1',
      { ...POLICY_BODY, per: [], priority: 30 },
      { etag: 'p' },
    );
  });

  test('a limit edit keeps a stored pool instead of turning it per person', async () => {
    api.getContent.mockResolvedValue({ priority: 30 });
    const pool = { ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } };
    const next = { ...pool, limits: [{ window: LimitWindow.Month, amount: 5 }] };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, pool, next, etags);

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ per: [], cost: { month: 5 } }));
  });

  test('a limit edit keeps a stored per the console cannot express', async () => {
    api.getContent.mockResolvedValue({ priority: 30 });
    const sharing = { isPerSubject: true, isPerObject: false, rawPer: ['subject', 'key'] };
    const stored = { ...ENTITY, sharing };
    const next = { ...stored, limits: [{ window: LimitWindow.Month, amount: 5 }] };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, stored, next, etags);

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ per: ['subject', 'key'] }));
  });

  test('stops at a rejected policy write and does not touch the assignment', async () => {
    api.getContent.mockResolvedValue({ priority: 30 });
    api.put.mockResolvedValueOnce(CONFLICT);
    const next = { ...ENTITY, limits: [{ window: LimitWindow.Month, amount: 5 }], ticket: 'T-9' };

    expect(await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, next, etags)).toBe(CONFLICT);
    expect(api.put).toHaveBeenCalledOnce();
  });

  test('never writes the policy of a shared pair', async () => {
    const shared = { ...ENTITY, isPolicyShared: true };
    const next = { ...shared, limits: [{ window: LimitWindow.Month, amount: 5 }], ticket: 'T-9' };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, shared, next, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put.mock.calls[0][1]).toBe(ResourceType.POLICY_ASSIGNMENT);
  });

  test('writes nothing when nothing changed', async () => {
    expect(await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, { ...ENTITY }, etags)).toEqual(OK);
    expect(api.put).not.toHaveBeenCalled();
  });

  test('a cost object change creates the pair under the new folder, then deletes the old pair', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });
    const next = { ...ENTITY, costObject: 'team-b' };

    const result = await updateAssignmentPair(asApi(api), TOKEN_MOCK, ENTITY, next, etags);

    expect(result).toBe(OK);
    expect(api.put.mock.calls.map((call) => [call[1], call[2]])).toEqual([
      [ResourceType.POLICY, 'team-b/grant-1'],
      [ResourceType.POLICY_ASSIGNMENT, 'team-b/grant-1'],
    ]);
    expect(api.delete.mock.calls.map((call) => [call[1], call[2]])).toEqual([
      [ResourceType.POLICY_ASSIGNMENT, 'team-a/grant-1'],
      [ResourceType.POLICY, 'team-a/grant-1'],
    ]);
  });

  test('a failed move leaves the old pair in place', async () => {
    api.put.mockResolvedValueOnce(UNPROCESSABLE);

    const result = await updateAssignmentPair(
      asApi(api),
      TOKEN_MOCK,
      ENTITY,
      { ...ENTITY, costObject: 'team-b' },
      etags,
    );

    expect(result).toBe(UNPROCESSABLE);
    expect(api.delete).not.toHaveBeenCalled();
  });
});

describe('updateAssignmentPair — priority', () => {
  let api: ApiMock;
  const etags = { policy: 'p', assignment: 'a' };
  const stored = { ...ENTITY, priority: 30 };

  beforeEach(() => {
    api = createApi();
  });

  test('a priority-only edit writes the policy with the edited priority and not the assignment', async () => {
    await updateAssignmentPair(asApi(api), TOKEN_MOCK, stored, { ...stored, priority: 20 }, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY,
      'team-a/grant-1',
      { ...POLICY_BODY, priority: 20 },
      { etag: 'p' },
    );
  });

  test('reports a tie on the edited priority once, without a retry', async () => {
    api.put.mockResolvedValue(CONFLICT);

    const result = await updateAssignmentPair(asApi(api), TOKEN_MOCK, stored, { ...stored, priority: 20 }, etags);

    expect(result).toBe(CONFLICT);
    expect(api.put).toHaveBeenCalledOnce();
  });

  test('a move ranks the policy after the new cost object when the priority was not edited', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });
    api.list.mockResolvedValue([]);

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, stored, { ...stored, costObject: 'team-b' }, etags);

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 10 }));
  });

  test('a move keeps a priority the user edited', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });

    await updateAssignmentPair(
      asApi(api),
      TOKEN_MOCK,
      stored,
      { ...stored, costObject: 'team-b', priority: 55 },
      etags,
    );

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 55 }));
  });
});

describe('createAssignmentPair — chosen priority', () => {
  test('writes a given priority and re-ranks it on a tie', async () => {
    const api = createApi();
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT).mockResolvedValue(OK);

    await createAssignmentPair(asApi(api), TOKEN_MOCK, { ...ENTITY, priority: 77 });

    expect(api.put.mock.calls[0][3]).toEqual(expect.objectContaining({ priority: 77 }));
    expect(api.put.mock.calls[2][3]).toEqual(expect.objectContaining({ priority: 87 }));
  });
});

describe('removeAssignmentPair', () => {
  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
  });

  test('deletes the assignment with its etag, then the policy of the same path', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });

    const result = await removeAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/grant-1', 'etag');

    expect(result).toBe(OK);
    expect(api.delete.mock.calls).toEqual([
      [TOKEN_MOCK, ResourceType.POLICY_ASSIGNMENT, 'team-a/grant-1', 'etag'],
      [TOKEN_MOCK, ResourceType.POLICY, 'team-a/grant-1'],
    ]);
  });

  test('leaves a policy under another name alone', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/shared' });

    await removeAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/grant-1');

    expect(api.delete).toHaveBeenCalledOnce();
  });

  test('does not delete the policy when the assignment delete fails', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });
    api.delete.mockResolvedValueOnce(CONFLICT);

    expect(await removeAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/grant-1')).toBe(CONFLICT);
    expect(api.delete).toHaveBeenCalledOnce();
  });

  test('returns the policy delete error once', async () => {
    api.getContent.mockResolvedValue({ policy: 'team-a/grant-1' });
    api.delete.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT);

    expect(await removeAssignmentPair(asApi(api), TOKEN_MOCK, 'team-a/grant-1')).toBe(CONFLICT);
  });
});

describe('removeAssignmentPairs', () => {
  test('removes each pair in turn and stops at the first failure', async () => {
    const api = createApi();
    api.getContent.mockResolvedValue({});
    api.delete.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT);

    const result = await removeAssignmentPairs(asApi(api), TOKEN_MOCK, [
      { path: 'team-a/a' },
      { path: 'team-a/b' },
      { path: 'team-a/c' },
    ]);

    expect(result).toBe(CONFLICT);
    expect(api.delete).toHaveBeenCalledTimes(2);
  });

  test('succeeds when every pair is removed', async () => {
    const api = createApi();
    api.getContent.mockResolvedValue({});

    expect(await removeAssignmentPairs(asApi(api), TOKEN_MOCK, [{ path: 'team-a/a' }])).toEqual(OK);
  });
});

const CAP: PolicyAssignmentEntity = { ...ENTITY, name: 'opus-cap', kind: PolicyKind.CAP, attachedTo: 'grant-1' };

describe('createAssignmentPair — caps', () => {
  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
  });

  test('writes a cap policy without a priority and without reading the cost object priorities', async () => {
    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, CAP);

    expect(result).toBe(OK);
    expect(api.list).not.toHaveBeenCalled();
    expect(api.put).toHaveBeenNthCalledWith(1, TOKEN_MOCK, ResourceType.POLICY, 'team-a/opus-cap', {
      ...POLICY_BODY,
      kind: 'cap',
    });
    expect(api.put).toHaveBeenNthCalledWith(
      2,
      TOKEN_MOCK,
      ResourceType.POLICY_ASSIGNMENT,
      'team-a/opus-cap',
      expect.objectContaining({ policy: 'team-a/opus-cap', attachedTo: 'team-a/grant-1' }),
    );
  });

  test('does not retry a conflict on the assignment of a cap: it removes the policy and reports it', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(CONFLICT);

    const result = await createAssignmentPair(asApi(api), TOKEN_MOCK, CAP);

    expect(result).toBe(CONFLICT);
    expect(api.put).toHaveBeenCalledTimes(2);
    expect(api.delete).toHaveBeenCalledOnce();
    expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'team-a/opus-cap');
  });

  test('removes the policy when Core refuses the host and reports its message', async () => {
    api.put.mockResolvedValueOnce(OK).mockResolvedValueOnce(UNPROCESSABLE);

    expect(await createAssignmentPair(asApi(api), TOKEN_MOCK, CAP)).toBe(UNPROCESSABLE);
    expect(api.delete).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY, 'team-a/opus-cap');
  });
});

describe('updateAssignmentPair — caps', () => {
  let api: ApiMock;
  const etags = { policy: 'p', assignment: 'a' };

  beforeEach(() => {
    api = createApi();
  });

  test('a limit edit writes the cap policy without a priority and without reading the stored one', async () => {
    const next = { ...CAP, limits: [{ window: LimitWindow.Month, amount: 5 }] };

    await updateAssignmentPair(asApi(api), TOKEN_MOCK, CAP, next, etags);

    expect(api.getContent).not.toHaveBeenCalled();
    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY,
      'team-a/opus-cap',
      { ...POLICY_BODY, kind: 'cap', cost: { month: 5 } },
      { etag: 'p' },
    );
  });

  test('a subject edit writes the assignment with the stored attachment', async () => {
    await updateAssignmentPair(asApi(api), TOKEN_MOCK, CAP, { ...CAP, ticket: 'T-9' }, etags);

    expect(api.put).toHaveBeenCalledOnce();
    expect(api.put).toHaveBeenCalledWith(
      TOKEN_MOCK,
      ResourceType.POLICY_ASSIGNMENT,
      'team-a/opus-cap',
      expect.objectContaining({ ticket: 'T-9', attachedTo: 'team-a/grant-1' }),
      { etag: 'a' },
    );
  });
});

describe('removeAssignmentPairs — caps before budgets', () => {
  const stored: Record<string, object> = {
    'team-a/grant-1': { policy: 'team-a/grant-1' },
    'team-a/grant-2': { policy: 'team-a/grant-2' },
    'team-a/cap-1': { policy: 'team-a/cap-1', attachedTo: 'team-a/grant-1' },
    'team-a/cap-2': { policy: 'team-a/cap-2', attachedTo: 'team-a/grant-2' },
  };
  const deletedAssignments = (api: ApiMock) =>
    api.delete.mock.calls.filter(([, type]) => type === ResourceType.POLICY_ASSIGNMENT).map(([, , path]) => path);

  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
    api.getContent.mockImplementation(async (_token, _type, path: string) => stored[path] ?? null);
  });

  test('deletes the caps first and keeps the selection order inside each group', async () => {
    await removeAssignmentPairs(asApi(api), TOKEN_MOCK, [
      { path: 'team-a/grant-1' },
      { path: 'team-a/cap-2' },
      { path: 'team-a/grant-2' },
      { path: 'team-a/cap-1' },
    ]);

    expect(deletedAssignments(api)).toEqual(['team-a/cap-2', 'team-a/cap-1', 'team-a/grant-1', 'team-a/grant-2']);
  });

  test('deletes a selection without caps in the order given', async () => {
    await removeAssignmentPairs(asApi(api), TOKEN_MOCK, [{ path: 'team-a/grant-2' }, { path: 'team-a/grant-1' }]);

    expect(deletedAssignments(api)).toEqual(['team-a/grant-2', 'team-a/grant-1']);
  });

  test('stops at the first failure, so a budget is not tried after its cap failed', async () => {
    api.delete.mockResolvedValueOnce(CONFLICT);

    const result = await removeAssignmentPairs(asApi(api), TOKEN_MOCK, [
      { path: 'team-a/grant-1' },
      { path: 'team-a/cap-1' },
    ]);

    expect(result).toBe(CONFLICT);
    expect(deletedAssignments(api)).toEqual(['team-a/cap-1']);
  });
});

describe('getAttachableBudgets', () => {
  const policies: Record<string, object | null> = {
    'team-a/grant-1': { kind: 'budget' },
    'team-a/grant-2': {},
    'team-a/opus-cap': { kind: 'cap' },
    'team-a/gone': null,
  };
  const assignments: Record<string, object> = {
    'team-a/grant-2': { policy: 'team-a/grant-2' },
    'team-a/grant-1': { policy: 'team-a/grant-1' },
    'team-a/opus-cap': { policy: 'team-a/opus-cap', attachedTo: 'team-a/grant-1' },
    'team-a/shared': { policy: 'team-a/grant-1' },
    'team-a/orphan': { policy: 'team-a/gone' },
  };

  let api: ApiMock;

  beforeEach(() => {
    api = createApi();
    api.list.mockResolvedValue(Object.keys(assignments).map((path) => ({ path, nodeType: 'item' })));
    api.getContent.mockImplementation(async (_token, type: ResourceType, path: string) =>
      type === ResourceType.POLICY ? policies[path] : assignments[path],
    );
  });

  test('lists the sorted names of the assignments whose policy is a budget', async () => {
    expect(await getAttachableBudgets(asApi(api), TOKEN_MOCK, 'team-a')).toEqual(['grant-1', 'grant-2', 'shared']);
    expect(api.list).toHaveBeenCalledWith(TOKEN_MOCK, ResourceType.POLICY_ASSIGNMENT, 'platform/team-a/');
  });

  test('reads a policy shared by several assignments once', async () => {
    await getAttachableBudgets(asApi(api), TOKEN_MOCK, 'team-a');

    const policyReads = api.getContent.mock.calls.filter(([, type]) => type === ResourceType.POLICY);
    expect(policyReads.filter(([, , path]) => path === 'team-a/grant-1')).toHaveLength(1);
  });

  test('gives an empty list for a cost object with no assignments', async () => {
    api.list.mockResolvedValue([]);

    expect(await getAttachableBudgets(asApi(api), TOKEN_MOCK, 'empty')).toEqual([]);
  });

  test('gives an empty list instead of throwing when a read fails', async () => {
    api.list.mockRejectedValue(new Error('down'));

    expect(await getAttachableBudgets(asApi(api), TOKEN_MOCK, 'team-a')).toEqual([]);
  });
});
