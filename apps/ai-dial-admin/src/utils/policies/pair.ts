import { PolicyAssignmentEntity, PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { DialPolicy, DialPolicyAssignment, PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { deploymentsToObject, objectToDeployments } from '@/src/utils/policies/deployments';
import { costToLimits, limitsToCost } from '@/src/utils/policies/limits';
import { perToSharing, sharingToPer } from '@/src/utils/policies/per';
import { rulesToSubject, subjectToRules } from '@/src/components/Common/SubjectControl/utils';

const isBlank = (value?: string): boolean => value == null || value.trim() === '';

/** The assignment and its policy share a name and a cost-object folder, so the policy path is derived. */
export const getPairPath = (name: string, costObject: string): string => `${costObject}/${name}`;

/** `priority` is not part of the entity: it is chosen when the policy is created and kept afterwards. */
export const toPolicyPayload = (entity: PolicyDraft, priority: number): DialPolicy => ({
  kind: entity.kind ?? PolicyKind.BUDGET,
  quantity: entity.quantity ?? PolicyQuantity.COST,
  priority,
  object: deploymentsToObject(entity.deployments),
  per: sharingToPer(entity.sharing),
  cost: limitsToCost(entity.limits),
});

/** The policy pins neither subject nor cost object, so the assignment pins both, as Core requires. */
export const toAssignmentPayload = (entity: PolicyAssignmentEntity): DialPolicyAssignment => ({
  policy: getPairPath(entity.name, entity.costObject),
  costObject: entity.costObject,
  subject: subjectToRules(entity.subject),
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
  limits: costToLimits(policy?.cost),
  subject: rulesToSubject(assignment.subject),
  deployments: objectToDeployments(policy?.object),
  sharing: perToSharing(policy?.per),
  source: assignment.source,
  ticket: assignment.ticket,
  description: assignment.description,
  expiresAt: assignment.expiresAt,
  isPolicyShared: !policy || assignment.policy !== getPairPath(name, costObject),
});

const getPolicyFields = (entity: PolicyDraft) => ({
  quantity: entity.quantity ?? PolicyQuantity.COST,
  kind: entity.kind ?? PolicyKind.BUDGET,
  cost: limitsToCost(entity.limits),
  object: deploymentsToObject(entity.deployments),
  per: sharingToPer(entity.sharing),
});

export const hasPolicyChanged = (before: PolicyDraft, after: PolicyDraft): boolean =>
  JSON.stringify(getPolicyFields(before)) !== JSON.stringify(getPolicyFields(after));

export const hasAssignmentChanged = (before: PolicyAssignmentEntity, after: PolicyAssignmentEntity): boolean =>
  JSON.stringify(toAssignmentPayload(before)) !== JSON.stringify(toAssignmentPayload(after));
