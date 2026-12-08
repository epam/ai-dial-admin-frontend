import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { rulesToSubject } from '@/src/components/Common/SubjectControl/utils';
import { DialPolicyAssignment } from '@/src/models/dial/policy';
import { PolicyJsonError, PolicyJsonResult } from '@/src/models/dial/policy-json';
import { SubjectRule } from '@/src/models/dial/subject';
import { getHostName, toAssignmentPayload } from '@/src/utils/policies/pair';
import { isPlainObject } from '@/src/utils/policies/policy-json';

/** The assignment record as Core stores it: what the left editor shows. */
export const toAssignmentRecord = (entity: PolicyAssignmentEntity): DialPolicyAssignment => toAssignmentPayload(entity);

const isOptionalString = (value: unknown): value is string | undefined => value == null || typeof value === 'string';

const isRuleList = (value: unknown): value is SubjectRule[] =>
  value == null || (Array.isArray(value) && value.every(isPlainObject));

/**
 * The entity an edited assignment record stands for. The policy path is not read: it is always `costObject/name`, so
 * a typed one changes nothing. Everything that belongs to the policy stays as it is in `current`.
 */
export const fromAssignmentText = (
  text: string,
  current: PolicyAssignmentEntity,
): PolicyJsonResult<PolicyAssignmentEntity> => {
  let record: unknown;
  try {
    record = JSON.parse(text);
  } catch {
    return { errors: [PolicyJsonError.NotJson] };
  }
  if (!isPlainObject(record)) return { errors: [PolicyJsonError.NotObject] };

  const { costObject, subject, source, ticket, description, expiresAt, attachedTo } = record;
  const errors: PolicyJsonError[] = [];
  if (typeof costObject !== 'string' || ![source, ticket, description, expiresAt, attachedTo].every(isOptionalString)) {
    errors.push(PolicyJsonError.InvalidAssignment);
  }
  if (!isRuleList(subject)) errors.push(PolicyJsonError.InvalidSubject);
  if (errors.length) return { errors };

  return {
    value: {
      ...current,
      costObject: costObject as string,
      subject: rulesToSubject(subject as SubjectRule[] | undefined),
      source: source as string | undefined,
      ticket: ticket as string | undefined,
      description: description as string | undefined,
      expiresAt: expiresAt as string | undefined,
      attachedTo: getHostName(costObject as string, attachedTo as string | undefined),
    },
    errors: [],
  };
};
