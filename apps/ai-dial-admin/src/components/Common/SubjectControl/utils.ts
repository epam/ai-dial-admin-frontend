import {
  ClaimType,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_EVERYONE,
  SUBJECT_SOURCE_ROLES,
  SubjectMode,
} from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft, SubjectTag } from '@/src/components/Common/SubjectControl/models';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';

export const EMPTY_SUBJECT: SubjectDraft = { mode: SubjectMode.Everyone, tags: [] };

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
  subject.mode !== SubjectMode.Specified || subject.tags.length > 0;

/** One rule per claim source, in the order sources were first added: values of one source are OR-ed targets. */
const tagsToRules = (tags: SubjectTag[]): SubjectRule[] =>
  [...new Set(tags.map((tag) => tag.source))].map((source) => ({
    source,
    function: SubjectRuleFunction.EQUAL,
    targets: tags.filter((tag) => tag.source === source).map((tag) => tag.value),
  }));

export const subjectToRules = (subject: SubjectDraft): SubjectRule[] => {
  if (subject.mode === SubjectMode.Foreign) return subject.rules ?? [];
  if (subject.mode === SubjectMode.Nobody) return [];
  if (subject.mode === SubjectMode.Everyone) {
    return [{ source: SUBJECT_SOURCE_EVERYONE, function: SubjectRuleFunction.TRUE }];
  }
  return tagsToRules(subject.tags);
};

const isEveryoneRule = (rule: SubjectRule): boolean =>
  rule.source === SUBJECT_SOURCE_EVERYONE && rule.function === SubjectRuleFunction.TRUE;

const isExpressibleRule = (rule: SubjectRule): boolean =>
  rule.function === SubjectRuleFunction.EQUAL &&
  rule.source !== SUBJECT_SOURCE_EVERYONE &&
  !!rule.targets?.length &&
  rule.targets.every(Boolean);

/**
 * A stored subject as the control shows it; rules it cannot express are kept as they are, read-only.
 * `emptyMode` is what an empty list means: a policy applies to everyone, a secured-subjects list to nobody.
 */
export const rulesToSubject = (
  rules?: SubjectRule[],
  emptyMode: SubjectMode.Everyone | SubjectMode.Nobody = SubjectMode.Everyone,
): SubjectDraft => {
  if (!rules?.length) return { mode: emptyMode, tags: [] };
  if (rules.length === 1 && isEveryoneRule(rules[0])) return EMPTY_SUBJECT;
  if (rules.every(isExpressibleRule)) {
    return {
      mode: SubjectMode.Specified,
      tags: rules.flatMap((rule) => (rule.targets ?? []).map((value) => ({ source: rule.source, value }))),
    };
  }
  return { mode: SubjectMode.Foreign, tags: [], rules };
};
