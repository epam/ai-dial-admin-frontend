import { KeyBudgetOption } from '@/src/models/dial/key-budget';
import { KeyBudget } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { getCostObjectOfRecord, isPolicyPathElementValid } from '@/src/utils/policies/path';

/** Core refuses a key write without a budget in these modes; in `off` it is optional. */
export const isKeyBudgetRequired = (mode?: SpendingLimitMode): boolean =>
  mode === SpendingLimitMode.Shadow || mode === SpendingLimitMode.Enforce;

/** The option for a listed assignment path (`platform/team-a/name` or `team-a/name`). */
export const toKeyBudgetOption = (path: string): KeyBudgetOption => {
  const prefix = `${PLATFORM_ROOT_FOLDER}/`;
  const policy = path.startsWith(prefix) ? path.slice(prefix.length) : path;
  return {
    name: policy.split('/').filter(Boolean).pop() ?? policy,
    policy,
    costObject: getCostObjectOfRecord(policy),
  };
};

export const findKeyBudgetOption = (options: KeyBudgetOption[], budget?: KeyBudget): KeyBudgetOption | undefined =>
  budget ? options.find((option) => option.policy === budget.policy) : undefined;

/** The budget a pick gives: a project assignment fixes the cost object, a global one takes the typed one. */
export const toKeyBudget = (option: KeyBudgetOption, typedCostObject = ''): KeyBudget => ({
  policy: option.policy,
  costObject: option.costObject || typedCostObject,
});

/** No budget is valid only when it is not required; a chosen one needs a policy and a well-formed cost object. */
export const isKeyBudgetValid = (budget: KeyBudget | undefined, isRequired: boolean): boolean => {
  if (!budget) {
    return !isRequired;
  }
  return !!budget.policy && isPolicyPathElementValid(budget.costObject);
};
