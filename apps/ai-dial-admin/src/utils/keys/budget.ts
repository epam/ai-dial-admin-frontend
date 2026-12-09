import { KEY_POLICY_SUFFIX } from '@/src/components/Assets/Platform/Keys/constants';
import { DEFAULT_SHARING } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { KeyPolicy } from '@/src/models/dial/key-budget';
import { DialPolicy } from '@/src/models/dial/policy';
import { KeyBudget } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { ALL_DEPLOYMENTS, isDeploymentsValid, objectToDeployments } from '@/src/utils/policies/deployments';
import { areLimitsValid, costToLimits, createLimitRow } from '@/src/utils/policies/limits';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';
import { hasPolicyChanged } from '@/src/utils/policies/pair';
import { perToSharing } from '@/src/utils/policies/per';

/** Core refuses a key write without a budget in these modes; in `off` it is optional. */
export const isKeyBudgetRequired = (mode?: SpendingLimitMode): boolean =>
  mode === SpendingLimitMode.Shadow || mode === SpendingLimitMode.Enforce;

export const getKeyPolicyName = (keyName: string): string => `${keyName}${KEY_POLICY_SUFFIX}`;

/** Where the policy of a new key goes: in the folder of its cost object, named after the key. */
export const getKeyPolicyPath = (keyName: string, costObject: string): string =>
  `${costObject}/${getKeyPolicyName(keyName)}`;

/** The empty policy a key starts with when its budget is switched on. */
export const createKeyPolicyDraft = (): PolicyDraft => ({
  costObject: '',
  limits: [createLimitRow()],
  deployments: ALL_DEPLOYMENTS,
  sharing: { ...DEFAULT_SHARING },
});

/** The draft of a stored policy, which lives in the folder of `costObject`. */
export const fromKeyPolicy = (policy: DialPolicy | null | undefined, costObject: string): PolicyDraft => ({
  costObject,
  priority: policy?.priority,
  limits: costToLimits(policy?.cost),
  deployments: objectToDeployments(policy?.object),
  sharing: perToSharing(policy?.per),
});

/**
 * The policy a stored budget starts the edit with: what was read, or the defaults of its cost object when it could
 * not be read, so an untouched key never writes a policy it did not change. No budget has no policy.
 */
export const toOriginalKeyPolicy = (budget?: KeyBudget, policy?: KeyPolicy | null): KeyPolicy | undefined =>
  budget ? (policy ?? { draft: fromKeyPolicy(null, budget.costObject) }) : undefined;

/** Whether the budget differs: switched on or off, moved to another cost object, or edited in a field. */
export const hasKeyPolicyChanged = (before?: PolicyDraft, after?: PolicyDraft): boolean => {
  if (!before || !after) return before !== after;
  return before.costObject.trim() !== after.costObject.trim() || hasPolicyChanged(before, after);
};

/** A key is its own subject, so "per subject" never splits anything: the one choice left is the model. */
export const isPerModel = (draft: PolicyDraft): boolean => draft.sharing.isPerObject;

export const withPerModel = (draft: PolicyDraft, isPerModelOn: boolean): PolicyDraft => ({
  ...draft,
  sharing: { isPerSubject: true, isPerObject: isPerModelOn },
});

/** The binding a key carries for its policy. */
export const toKeyBudget = (policyPath: string, costObject: string): KeyBudget => ({
  policy: policyPath,
  costObject,
});

/**
 * No budget is valid only when it is not required. A chosen one needs a well-formed cost object, a policy name the
 * key's name can make, limits, and deployments.
 */
export const isKeyBudgetDraftValid = (
  draft: PolicyDraft | undefined,
  keyName: string,
  isRequired: boolean,
): boolean => {
  if (!draft) {
    return !isRequired;
  }
  return (
    isPolicyPathElementValid(draft.costObject) &&
    isPolicyPathElementValid(getKeyPolicyName(keyName)) &&
    areLimitsValid(draft.limits) &&
    isDeploymentsValid(draft.deployments)
  );
};
