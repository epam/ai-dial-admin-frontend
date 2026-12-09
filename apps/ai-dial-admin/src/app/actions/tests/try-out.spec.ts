import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getTryOutBudgets, getTryOutInterfaces } from '@/src/app/actions/try-out';
import { coreUtilityApi } from '@/src/app/api/api';
import { TryOutFailureKind } from '@/src/components/TryOut/Deployment/models';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/app/api/api', () => ({
  coreUtilityApi: { getDeploymentInfoResult: vi.fn(), getUserBudgets: vi.fn() },
}));
vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');

describe('getTryOutInterfaces', () => {
  beforeEach(() => {
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
  });

  test("looks the deployment up with the signed-in admin's token", async () => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockResolvedValue({ success: true, response: {} } as never);

    await getTryOutInterfaces('applications/public/app__1.0.0');

    expect(coreUtilityApi.getDeploymentInfoResult).toHaveBeenCalledWith('applications/public/app__1.0.0', TOKEN_MOCK);
  });

  test('returns the interfaces Core reports', async () => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockResolvedValue({
      success: true,
      response: { interfaces: ['chat', 'openaiResponses'] },
    } as never);

    expect(await getTryOutInterfaces('gpt')).toEqual({ interfaces: ['chat', 'openaiResponses'] });
  });

  test('returns no interfaces when Core reports none', async () => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockResolvedValue({ success: true, response: {} } as never);

    expect(await getTryOutInterfaces('gpt')).toEqual({ interfaces: [] });
  });

  test.each([
    [403, TryOutFailureKind.NoAccess],
    [404, TryOutFailureKind.NotFound],
    [500, TryOutFailureKind.Server],
    [400, TryOutFailureKind.Rejected],
  ])('classifies a %s answer with its status', async (status, kind) => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockResolvedValue({ success: false, status } as never);

    expect(await getTryOutInterfaces('gpt')).toEqual({ failure: { kind, status } });
  });

  test('reports a network failure when the answer has no status', async () => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockResolvedValue({ success: false, status: 0 } as never);

    expect(await getTryOutInterfaces('gpt')).toEqual({ failure: { kind: TryOutFailureKind.Network } });
  });

  test('reports a network failure when Core cannot be reached', async () => {
    vi.mocked(coreUtilityApi.getDeploymentInfoResult).mockRejectedValue(new Error('down'));

    expect(await getTryOutInterfaces('gpt')).toEqual({ failure: { kind: TryOutFailureKind.Network } });
  });
});

describe('getTryOutBudgets', () => {
  beforeEach(() => {
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
  });

  test("reads the budgets with the signed-in admin's token and maps them for Try out", async () => {
    vi.mocked(coreUtilityApi.getUserBudgets).mockResolvedValue({
      success: true,
      response: {
        budgetMandatory: true,
        defaultBudget: 'projA/eng-alice',
        budgets: [{ budget: 'projA/eng-alice', displayName: 'Engineering Pro' }, { budget: 'projA/eng-bob' }],
      },
    } as never);

    const result = await getTryOutBudgets();

    expect(coreUtilityApi.getUserBudgets).toHaveBeenCalledWith(TOKEN_MOCK);
    expect(result).toEqual({
      isMandatory: true,
      defaultId: 'projA/eng-alice',
      budgets: [{ id: 'projA/eng-alice', displayName: 'Engineering Pro' }, { id: 'projA/eng-bob' }],
    });
  });

  test('treats missing fields as not mandatory, no default and no budgets', async () => {
    vi.mocked(coreUtilityApi.getUserBudgets).mockResolvedValue({ success: true, response: {} } as never);

    expect(await getTryOutBudgets()).toEqual({ isMandatory: false, defaultId: undefined, budgets: [] });
  });

  test('reports no default when Core sends null', async () => {
    vi.mocked(coreUtilityApi.getUserBudgets).mockResolvedValue({
      success: true,
      response: { defaultBudget: null, budgets: [] },
    } as never);

    expect((await getTryOutBudgets())?.defaultId).toBeUndefined();
  });

  test.each([403, 404, 500])('returns null when Core answers %s', async (status) => {
    vi.mocked(coreUtilityApi.getUserBudgets).mockResolvedValue({ success: false, status } as never);

    expect(await getTryOutBudgets()).toBeNull();
  });

  test('returns null when Core cannot be reached', async () => {
    vi.mocked(coreUtilityApi.getUserBudgets).mockRejectedValue(new Error('down'));

    expect(await getTryOutBudgets()).toBeNull();
  });
});
