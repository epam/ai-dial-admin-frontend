import { SubjectMode, SUBJECT_SOURCE_EVERYONE } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { rulesToSubject, subjectToRules } from '@/src/components/Common/SubjectControl/utils';
import { OrgUnitRoleAssignment, OrgUnitSubject, OrgUnitSubjectFunction } from '@/src/models/dial/org-unit';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';
import { subjectKey } from '@/src/utils/org-units/subjects';

export interface RoleAssignmentsDiff {
  toAdd: OrgUnitSubject[];
  toRemove: OrgUnitRoleAssignment[];
}

const RULE_FUNCTIONS: Partial<Record<SubjectRuleFunction, OrgUnitSubjectFunction>> = {
  [SubjectRuleFunction.TRUE]: OrgUnitSubjectFunction.TRUE,
  [SubjectRuleFunction.EQUAL]: OrgUnitSubjectFunction.EQUAL,
};

// Safe: OrgUnitSubjectFunction and SubjectRuleFunction are distinct enums with identical string values.
const toRule = ({ source, function: fn, targets }: OrgUnitSubject): SubjectRule => ({
  source,
  function: fn as unknown as SubjectRuleFunction,
  targets,
});

const toOrgUnitSubject = (rule: SubjectRule): OrgUnitSubject => ({
  type: 'claimsPredicate',
  source: rule.source,
  function: RULE_FUNCTIONS[rule.function] ?? OrgUnitSubjectFunction.EQUAL,
  ...(rule.targets ? { targets: rule.targets } : {}),
});

const isEveryoneSubject = (subject: OrgUnitSubject): boolean =>
  subject.source === SUBJECT_SOURCE_EVERYONE && subject.function === OrgUnitSubjectFunction.TRUE;

/**
 * A role's stored assignments as the Subject control shows them. Everyone wins: a role that holds it is Everyone
 * whatever else is stored, and no assignments mean Nobody. Subjects the control cannot express are shown read-only.
 */
export const assignmentsToSubject = (assignments: OrgUnitRoleAssignment[]): SubjectDraft => {
  const subjects = assignments.map((assignment) => assignment.subject);
  if (subjects.some(isEveryoneSubject)) return { mode: SubjectMode.Everyone, tags: [] };
  return rulesToSubject(subjects.map(toRule), SubjectMode.Nobody);
};

/** The assignments a role should hold: one per claim source with its values as targets, or Everyone alone. */
export const subjectToAssignments = (subject: SubjectDraft): OrgUnitSubject[] =>
  subjectToRules(subject).map(toOrgUnitSubject);

const toKeys = (subjects: OrgUnitSubject[]): string[] => subjects.map(subjectKey).sort();

/** Whether saving would change anything: the draft and the baseline want different assignments. */
export const isSubjectChanged = (baseline: SubjectDraft, draft: SubjectDraft): boolean => {
  if (draft.mode === SubjectMode.Foreign || baseline.mode === SubjectMode.Foreign) return false;
  return toKeys(subjectToAssignments(baseline)).join('\n') !== toKeys(subjectToAssignments(draft)).join('\n');
};

/** What to create and what to delete so that `stored` becomes `desired`; compared by source, function and values. */
export const diffAssignments = (stored: OrgUnitRoleAssignment[], desired: OrgUnitSubject[]): RoleAssignmentsDiff => {
  const storedKeys = new Set(stored.map((assignment) => subjectKey(assignment.subject)));
  const desiredKeys = new Set(desired.map(subjectKey));
  return {
    toAdd: desired.filter((subject) => !storedKeys.has(subjectKey(subject))),
    toRemove: stored.filter((assignment) => !desiredKeys.has(subjectKey(assignment.subject))),
  };
};
