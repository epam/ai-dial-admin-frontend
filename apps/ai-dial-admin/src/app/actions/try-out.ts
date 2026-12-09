'use server';

import { cookies, headers } from 'next/headers';

import { coreUtilityApi } from '@/src/app/api/api';
import { TryOutBudgets, TryOutFailureKind, TryOutInterfacesResult } from '@/src/components/TryOut/Deployment/models';
import { classifyTryOutFailure } from '@/src/components/TryOut/Deployment/utils/classify-failure';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

/**
 * The interfaces Core reports for a deployment, read with the signed-in admin's token. When they cannot be read the
 * result says why, sorted the way a failed Try out request is: no access, not found, or Core failing or unreachable.
 */
export async function getTryOutInterfaces(deploymentName: string): Promise<TryOutInterfacesResult> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());

  try {
    const result = await coreUtilityApi.getDeploymentInfoResult(deploymentName, token);
    if (result.success) {
      return { interfaces: result.response?.interfaces ?? [] };
    }

    return {
      failure: result.status ? classifyTryOutFailure(result.status, false) : { kind: TryOutFailureKind.Network },
    };
  } catch {
    return { failure: { kind: TryOutFailureKind.Network } };
  }
}

/**
 * The budgets Core lists for the signed-in admin, read with their own token. `null` when they cannot be read, for any
 * reason: a failed read must not block Try out, so the panel offers no budget and Core's own answer stays the authority.
 */
export async function getTryOutBudgets(): Promise<TryOutBudgets | null> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());

  try {
    const result = await coreUtilityApi.getUserBudgets(token);
    if (!result.success || result.response == null) {
      return null;
    }
    const { budgetMandatory, defaultBudget, budgets } = result.response;

    return {
      isMandatory: budgetMandatory === true,
      defaultId: defaultBudget ?? undefined,
      budgets: (budgets ?? []).map(({ budget, displayName }) => ({ id: budget, displayName })),
    };
  } catch {
    return null;
  }
}
