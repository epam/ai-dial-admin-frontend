import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { DEFAULT_PRIORITY } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { DialPolicy, PolicyKind } from '@/src/models/dial/policy';
import { PolicyJsonError, PolicyJsonResult } from '@/src/models/dial/policy-json';
import { objectToDeployments } from '@/src/utils/policies/deployments';
import { costToLimits } from '@/src/utils/policies/limits';
import { toPolicyPayload } from '@/src/utils/policies/pair';
import { perToSharing } from '@/src/utils/policies/per';

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');

/** The policy half of a document: what Core stores, with the priority it would be written at. */
export const policyToWire = (draft: PolicyDraft): DialPolicy => toPolicyPayload(draft, DEFAULT_PRIORITY);

/** The priority a draft starts with when none was read: what the document shows and maps back to unset. */
const getShownPriority = (draft: PolicyDraft): number => draft.priority ?? DEFAULT_PRIORITY;

const getPriority = (wire: Record<string, unknown>, current: PolicyDraft): PolicyJsonResult<number | undefined> => {
  const { priority } = wire;
  // A cap has no priority: Core rejects one, so whatever is typed is not read.
  if (priority == null || current.kind === PolicyKind.CAP) return { value: current.priority, errors: [] };
  if (typeof priority !== 'number' || !Number.isFinite(priority)) {
    return { errors: [PolicyJsonError.InvalidPriority] };
  }
  // Opening the editor on a policy that was never read must not turn the default it showed into a priority to write.
  return { value: priority === getShownPriority(current) ? current.priority : priority, errors: [] };
};

/**
 * The draft an edited policy half stands for. `kind` and `quantity` are not read: Core accepts one value of each,
 * so the current ones stay. A part that is absent is read as the form reads an absent stored value.
 */
export const policyFromWire = (wire: unknown, current: PolicyDraft): PolicyJsonResult<PolicyDraft> => {
  if (!isPlainObject(wire)) return { errors: [PolicyJsonError.MissingPolicy] };

  const errors: PolicyJsonError[] = [];
  if (wire.cost != null && !isPlainObject(wire.cost)) errors.push(PolicyJsonError.InvalidCost);
  if (wire.object != null && typeof wire.object !== 'string' && !isStringList(wire.object)) {
    errors.push(PolicyJsonError.InvalidObject);
  }
  if (wire.per != null && !isStringList(wire.per)) errors.push(PolicyJsonError.InvalidPer);
  const priority = getPriority(wire, current);
  errors.push(...priority.errors);
  if (errors.length) return { errors };

  return {
    value: {
      ...current,
      limits: costToLimits(wire.cost as DialPolicy['cost']),
      deployments: objectToDeployments(wire.object as DialPolicy['object']),
      sharing: perToSharing(wire.per as DialPolicy['per']),
      priority: priority.value,
    },
    errors,
  };
};

/** `policyFromWire` for the text of the policy editor: the text must be a JSON object. */
export const fromPolicyText = (text: string, current: PolicyDraft): PolicyJsonResult<PolicyDraft> => {
  try {
    return policyFromWire(JSON.parse(text), current);
  } catch {
    return { errors: [PolicyJsonError.NotJson] };
  }
};
