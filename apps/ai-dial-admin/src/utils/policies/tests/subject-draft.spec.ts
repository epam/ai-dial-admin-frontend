import { describe, expect, test } from 'vitest';

import { ClaimType, SubjectKind } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicySubjectFunction, PolicySubjectRule } from '@/src/models/dial/policy';
import {
  addTags,
  EMPTY_SUBJECT,
  getClaimType,
  getTagLabel,
  isSubjectValid,
  parseValues,
  removeTag,
  rulesToSubject,
  subjectToRules,
} from '@/src/utils/policies/subject-draft';

const EVERYONE_RULE: PolicySubjectRule = { source: 'sub', function: PolicySubjectFunction.TRUE };

describe('parseValues', () => {
  test('splits on commas, trims and drops empty parts and duplicates', () => {
    expect(parseValues(' a@x.com, b@x.com ,, a@x.com ')).toEqual(['a@x.com', 'b@x.com']);
  });

  test('returns nothing for blank input', () => {
    expect(parseValues('  , ')).toEqual([]);
    expect(parseValues('')).toEqual([]);
  });
});

describe('getClaimType and getTagLabel', () => {
  test('maps the known sources and treats any other as a custom claim', () => {
    expect(getClaimType('email')).toBe(ClaimType.Email);
    expect(getClaimType('roles')).toBe(ClaimType.Role);
    expect(getClaimType('dept')).toBe(ClaimType.Custom);
  });

  test('shows email and role values as they are and a custom claim as name = value', () => {
    expect(getTagLabel({ source: 'email', value: 'a@x.com' })).toBe('a@x.com');
    expect(getTagLabel({ source: 'roles', value: 'admin' })).toBe('admin');
    expect(getTagLabel({ source: 'dept', value: 'eng' })).toBe('dept = eng');
  });
});

describe('addTags and removeTag', () => {
  test('appends new values and skips the ones already there', () => {
    const tags = addTags([], 'email', ['a@x.com']);
    expect(addTags(tags, 'email', ['a@x.com', 'b@x.com'])).toEqual([
      { source: 'email', value: 'a@x.com' },
      { source: 'email', value: 'b@x.com' },
    ]);
  });

  test('the same value under another source is a different tag', () => {
    expect(addTags([{ source: 'email', value: 'x' }], 'roles', ['x'])).toHaveLength(2);
  });

  test('removes exactly the tag given', () => {
    const tags = [
      { source: 'email', value: 'a' },
      { source: 'roles', value: 'a' },
    ];
    expect(removeTag(tags, { source: 'email', value: 'a' })).toEqual([{ source: 'roles', value: 'a' }]);
  });
});

describe('isSubjectValid', () => {
  test('everyone and foreign subjects are valid, specified users need a value', () => {
    expect(isSubjectValid(EMPTY_SUBJECT)).toBe(true);
    expect(isSubjectValid({ kind: SubjectKind.Foreign, tags: [], rules: [] })).toBe(true);
    expect(isSubjectValid({ kind: SubjectKind.Specified, tags: [] })).toBe(false);
    expect(isSubjectValid({ kind: SubjectKind.Specified, tags: [{ source: 'email', value: 'a' }] })).toBe(true);
  });
});

describe('subjectToRules', () => {
  test('everyone is one TRUE rule on sub', () => {
    expect(subjectToRules(EMPTY_SUBJECT)).toEqual([EVERYONE_RULE]);
  });

  test('values of one source merge into one EQUAL rule and each source gets its own rule', () => {
    const subject = {
      kind: SubjectKind.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'roles', value: 'admin' },
        { source: 'email', value: 'b@x.com' },
        { source: 'dept', value: 'eng' },
      ],
    };

    expect(subjectToRules(subject)).toEqual([
      { source: 'email', function: PolicySubjectFunction.EQUAL, targets: ['a@x.com', 'b@x.com'] },
      { source: 'roles', function: PolicySubjectFunction.EQUAL, targets: ['admin'] },
      { source: 'dept', function: PolicySubjectFunction.EQUAL, targets: ['eng'] },
    ]);
  });

  test('foreign rules are returned untouched', () => {
    const rules: PolicySubjectRule[] = [{ source: 'x', function: PolicySubjectFunction.REGEX, targets: ['.*'] }];
    expect(subjectToRules({ kind: SubjectKind.Foreign, tags: [], rules })).toBe(rules);
    expect(subjectToRules({ kind: SubjectKind.Foreign, tags: [] })).toEqual([]);
  });
});

describe('rulesToSubject', () => {
  test('nothing stored or a lone sub TRUE rule reads as everyone', () => {
    expect(rulesToSubject(undefined)).toEqual(EMPTY_SUBJECT);
    expect(rulesToSubject([])).toEqual(EMPTY_SUBJECT);
    expect(rulesToSubject([EVERYONE_RULE])).toEqual(EMPTY_SUBJECT);
  });

  test('EQUAL rules read back as one tag per target', () => {
    const rules: PolicySubjectRule[] = [
      { source: 'email', function: PolicySubjectFunction.EQUAL, targets: ['a@x.com', 'b@x.com'] },
      { source: 'dept', function: PolicySubjectFunction.EQUAL, targets: ['eng'] },
    ];

    expect(rulesToSubject(rules)).toEqual({
      kind: SubjectKind.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'email', value: 'b@x.com' },
        { source: 'dept', value: 'eng' },
      ],
    });
  });

  test('a rule the control cannot express makes the whole subject foreign', () => {
    const regex: PolicySubjectRule = { source: 'email', function: PolicySubjectFunction.REGEX, targets: ['.*'] };
    const equal: PolicySubjectRule = { source: 'roles', function: PolicySubjectFunction.EQUAL, targets: ['a'] };

    expect(rulesToSubject([regex])).toEqual({ kind: SubjectKind.Foreign, tags: [], rules: [regex] });
    expect(rulesToSubject([equal, regex]).kind).toBe(SubjectKind.Foreign);
    expect(rulesToSubject([EVERYONE_RULE, equal]).kind).toBe(SubjectKind.Foreign);
    expect(rulesToSubject([{ source: 'roles', function: PolicySubjectFunction.EQUAL }]).kind).toBe(SubjectKind.Foreign);
  });

  test('a stored subject survives a round trip', () => {
    const rules: PolicySubjectRule[] = [
      { source: 'roles', function: PolicySubjectFunction.EQUAL, targets: ['admin', 'dev'] },
    ];
    expect(subjectToRules(rulesToSubject(rules))).toEqual(rules);
  });
});
