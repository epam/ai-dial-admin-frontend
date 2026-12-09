import {
  CLAIM_TYPES,
  ClaimType,
  EntryError,
  MAX_SUBJECT_VALUE_LENGTH,
  RESERVED_CLAIM_NAMES,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_EVERYONE,
  SUBJECT_SOURCE_ROLES,
  SubjectMode,
} from '@/src/components/Common/SubjectControl/constants';
import { EntryErrors, SubjectDraft, SubjectTag, TagGroup } from '@/src/components/Common/SubjectControl/models';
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

/** Tags grouped by claim type in the fixed order of `CLAIM_TYPES`; a type without tags is left out. */
export const groupTagsByType = (tags: SubjectTag[]): TagGroup[] =>
  CLAIM_TYPES.map((type) => ({ type, tags: tags.filter((tag) => getClaimType(tag.source) === type) })).filter(
    (group) => group.tags.length > 0,
  );

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidValue = (value: string): boolean => {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_SUBJECT_VALUE_LENGTH && !CONTROL_CHARS.test(trimmed);
};

export const isValidEmail = (value: string): boolean => {
  const trimmed = value.trim();
  return trimmed.length <= MAX_SUBJECT_VALUE_LENGTH && EMAIL_PATTERN.test(trimmed) && !CONTROL_CHARS.test(trimmed);
};

/** Matching is case-sensitive after trimming: `Email` is a valid custom claim name, `email` is not. */
export const isReservedClaimName = (name: string): boolean => RESERVED_CLAIM_NAMES.includes(name.trim());

/**
 * What stops the entered values and, for a custom claim, its name from being added. An untouched input has no error,
 * so the caller decides when to show one; `values` are already split by `parseValues`.
 */
export const validateEntry = (type: ClaimType, claimName: string, values: string[]): EntryErrors => {
  const errors: EntryErrors = {};
  if (type === ClaimType.Email && !values.every(isValidEmail)) errors.valuesError = EntryError.InvalidEmail;
  else if (type !== ClaimType.Email && !values.every(isValidValue)) errors.valuesError = EntryError.InvalidValue;
  if (type === ClaimType.Custom && claimName.length > 0) {
    if (isReservedClaimName(claimName)) errors.nameError = EntryError.ReservedName;
    else if (!isValidValue(claimName)) errors.nameError = EntryError.InvalidName;
  }
  return errors;
};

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
