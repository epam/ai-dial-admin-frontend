import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyJsonError, PolicyJsonResult } from '@/src/models/dial/policy-json';
import { DialKeyResource } from '@/src/models/dial/resource';
import { getKeyPolicyPath } from '@/src/utils/keys/budget';
import { isPlainObject } from '@/src/utils/policies/policy-json';

const getKeyName = (key: DialKeyResource): string => key.name ?? key._metadata?.name ?? '';

/** What the key editor edits: the key as it stands, plus the budget policy draft when it has a budget. */
export interface KeyJsonState {
  key: DialKeyResource;
  policy?: PolicyDraft;
}

/**
 * The key with the budget binding of its draft. A stored binding is shown while the cost object is the stored one; a
 * moved budget shows the path its new policy is created at. A key without a budget in the form has no `budget`.
 */
export const toKeyRecord = ({
  key,
  policy,
}: KeyJsonState): Omit<DialKeyResource, 'budget'> & Pick<DialKeyResource, 'budget'> => {
  const { budget: stored, ...fields } = key;
  if (!policy) return fields;
  const path =
    stored?.costObject === policy.costObject ? stored.policy : getKeyPolicyPath(getKeyName(key), policy.costObject);
  return { ...fields, budget: { policy: path, costObject: policy.costObject } };
};

/**
 * The key an edited key record stands for. The stored `budget` binding is never edited here: its cost object moves
 * into the policy draft, so the save moves the policy like a form edit. Dropping a shown `budget` is an error, never a
 * request to switch the budget off, and a budget is not added here.
 */
export const fromKeyText = (
  text: string,
  current: KeyJsonState,
  wasBudgetShown: boolean,
): PolicyJsonResult<KeyJsonState> => {
  let record: unknown;
  try {
    record = JSON.parse(text);
  } catch {
    return { errors: [PolicyJsonError.NotJson] };
  }
  if (!isPlainObject(record)) return { errors: [PolicyJsonError.NotObject] };

  const { budget, ...fields } = record;
  const key = { ...fields, budget: current.key.budget } as DialKeyResource;

  if (!wasBudgetShown) {
    return budget == null
      ? { value: { key, policy: current.policy }, errors: [] }
      : { errors: [PolicyJsonError.BudgetNotAddable] };
  }
  if (budget == null) return { errors: [PolicyJsonError.MissingBudget] };
  if (!isPlainObject(budget) || typeof budget.costObject !== 'string')
    return { errors: [PolicyJsonError.InvalidBudget] };

  return { value: { key, policy: current.policy && { ...current.policy, costObject: budget.costObject } }, errors: [] };
};
