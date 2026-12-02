import {
  ClaimType,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_EVERYONE,
  SUBJECT_SOURCE_ROLES,
  SubjectKind,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SubjectDraft, SubjectTag } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicySubjectFunction, PolicySubjectRule } from '@/src/models/dial/policy';

export const EMPTY_SUBJECT: SubjectDraft = { kind: SubjectKind.Everyone, tags: [] };

/** Splits a comma-separated entry into trimmed, non-empty, distinct values. */
export const parseValues = (input: string): string[] => [
  ...new Set(
    input
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  ),
];

export const getClaimType = (source: string): ClaimType => {
  if (source === SUBJECT_SOURCE_EMAIL) return ClaimType.Email;
  if (source === SUBJECT_SOURCE_ROLES) return ClaimType.Role;
  return ClaimType.Custom;
};

/** Email and role values show as they are; a custom claim shows as `name = value`. */
export const getTagLabel = (tag: SubjectTag): string =>
  getClaimType(tag.source) === ClaimType.Custom ? `${tag.source} = ${tag.value}` : tag.value;

export const addTags = (tags: SubjectTag[], source: string, values: string[]): SubjectTag[] => {
  const added = values
    .filter((value) => !tags.some((tag) => tag.source === source && tag.value === value))
    .map((value) => ({ source, value }));
  return [...tags, ...added];
};

export const removeTag = (tags: SubjectTag[], removed: SubjectTag): SubjectTag[] =>
  tags.filter((tag) => !(tag.source === removed.source && tag.value === removed.value));

export const isSubjectValid = (subject: SubjectDraft): boolean =>
  subject.kind !== SubjectKind.Specified || subject.tags.length > 0;

/** One rule per claim source, in the order sources were first added: values of one source are OR-ed targets. */
const tagsToRules = (tags: SubjectTag[]): PolicySubjectRule[] =>
  [...new Set(tags.map((tag) => tag.source))].map((source) => ({
    source,
    function: PolicySubjectFunction.EQUAL,
    targets: tags.filter((tag) => tag.source === source).map((tag) => tag.value),
  }));

export const subjectToRules = (subject: SubjectDraft): PolicySubjectRule[] => {
  if (subject.kind === SubjectKind.Foreign) return subject.rules ?? [];
  if (subject.kind === SubjectKind.Everyone) {
    return [{ source: SUBJECT_SOURCE_EVERYONE, function: PolicySubjectFunction.TRUE }];
  }
  return tagsToRules(subject.tags);
};

const isEveryoneRule = (rule: PolicySubjectRule): boolean =>
  rule.source === SUBJECT_SOURCE_EVERYONE && rule.function === PolicySubjectFunction.TRUE;

const isExpressibleRule = (rule: PolicySubjectRule): boolean =>
  rule.function === PolicySubjectFunction.EQUAL &&
  rule.source !== SUBJECT_SOURCE_EVERYONE &&
  !!rule.targets?.length &&
  rule.targets.every(Boolean);

/** A stored subject as the control shows it; rules it cannot express are kept as they are, read-only. */
export const rulesToSubject = (rules?: PolicySubjectRule[]): SubjectDraft => {
  if (!rules?.length || (rules.length === 1 && isEveryoneRule(rules[0]))) return EMPTY_SUBJECT;
  if (rules.every(isExpressibleRule)) {
    return {
      kind: SubjectKind.Specified,
      tags: rules.flatMap((rule) => (rule.targets ?? []).map((value) => ({ source: rule.source, value }))),
    };
  }
  return { kind: SubjectKind.Foreign, tags: [], rules };
};
