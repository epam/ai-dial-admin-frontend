import { PolicyAssignmentEntity, PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { DialPolicy, DialPolicyAssignment, PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { deploymentsToObject, objectToDeployments } from '@/src/utils/policies/deployments';
import { costToLimits, limitsToCost } from '@/src/utils/policies/limits';
import { perToSharing, sharingToPer } from '@/src/utils/policies/per';
import { rulesToSubject, subjectToRules } from '@/src/components/Common/SubjectControl/utils';

const isBlank = (value?: string): boolean => value == null || value.trim() === '';

/** The assignment and its policy share a name and a cost-object folder, so the policy path is derived. */
export const getPairPath = (name: string, costObject: string): string => `${costObject}/${name}`;

/**
 * `priority` is chosen when the policy is created and kept afterwards: the draft carries the stored one (or the one
 * typed in the JSON editor), and `fallback` is used when it carries none. A cap has none: Core rejects one, because a
 * cap never pays and so nothing is ordered.
 */
export const toPolicyPayload = (entity: PolicyDraft, fallback?: number): DialPolicy => {
  const priority = entity.priority ?? fallback;
  return {
    kind: entity.kind ?? PolicyKind.BUDGET,
    quantity: entity.quantity ?? PolicyQuantity.COST,
    ...(entity.kind === PolicyKind.CAP || priority == null ? {} : { priority }),
    object: deploymentsToObject(entity.deployments),
    per: sharingToPer(entity.sharing),
    cost: limitsToCost(entity.limits),
  };
};

/** The id of the budget a cap hangs on: the host lives in the cap's own cost object. */
const getHostId = (costObject: string, hostName: string): string => `${costObject}/${hostName}`;

/** A stored `attachedTo` back to the host's name; a value outside the cap's cost object is kept as stored. */
export const getHostName = (costObject: string, attachedTo?: string): string | undefined => {
  const prefix = `${costObject}/`;
  return attachedTo?.startsWith(prefix) ? attachedTo.slice(prefix.length) : attachedTo;
};

/**
 * The policy pins neither subject nor cost object, so the assignment pins both, as Core requires. `attachedTo` is
 * written for a cap only (Core refuses it on a budget) and on every save, so an unrelated edit never turns an
 * attached cap into a standalone ceiling.
 */
export const toAssignmentPayload = (entity: PolicyAssignmentEntity): DialPolicyAssignment => ({
  policy: getPairPath(entity.name, entity.costObject),
  costObject: entity.costObject,
  subject: subjectToRules(entity.subject),
  attachedTo:
    entity.kind === PolicyKind.CAP && !isBlank(entity.attachedTo)
      ? getHostId(entity.costObject, entity.attachedTo as string)
      : undefined,
  source: isBlank(entity.source) ? undefined : entity.source,
  ticket: isBlank(entity.ticket) ? undefined : entity.ticket,
  description: isBlank(entity.description) ? undefined : entity.description,
  expiresAt: isBlank(entity.expiresAt) ? undefined : entity.expiresAt,
});

interface PairSource {
  name: string;
  costObject: string;
  policy?: DialPolicy | null;
  assignment: DialPolicyAssignment;
}

export const fromPair = ({ name, costObject, policy, assignment }: PairSource): PolicyAssignmentEntity => ({
  name,
  costObject,
  quantity: policy?.quantity ?? PolicyQuantity.COST,
  kind: policy?.kind ?? PolicyKind.BUDGET,
  priority: policy?.priority,
  limits: costToLimits(policy?.cost),
  subject: rulesToSubject(assignment.subject),
  deployments: objectToDeployments(policy?.object),
  sharing: perToSharing(policy?.per),
  source: assignment.source,
  ticket: assignment.ticket,
  description: assignment.description,
  expiresAt: assignment.expiresAt,
  attachedTo: getHostName(costObject, assignment.attachedTo),
  isPolicyShared: !policy || assignment.policy !== getPairPath(name, costObject),
});

const getPolicyFields = (entity: PolicyDraft) => ({
  quantity: entity.quantity ?? PolicyQuantity.COST,
  kind: entity.kind ?? PolicyKind.BUDGET,
  cost: limitsToCost(entity.limits),
  object: deploymentsToObject(entity.deployments),
  per: sharingToPer(entity.sharing),
  priority: entity.priority,
});

export const hasPolicyChanged = (before: PolicyDraft, after: PolicyDraft): boolean =>
  JSON.stringify(getPolicyFields(before)) !== JSON.stringify(getPolicyFields(after));

export const hasAssignmentChanged = (before: PolicyAssignmentEntity, after: PolicyAssignmentEntity): boolean =>
  JSON.stringify(toAssignmentPayload(before)) !== JSON.stringify(toAssignmentPayload(after));
