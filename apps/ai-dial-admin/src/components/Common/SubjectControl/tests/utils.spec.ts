import { describe, expect, test } from 'vitest';

import {
  addTags,
  EMPTY_SUBJECT,
  getClaimType,
  getTagLabel,
  groupTagsByType,
  isReservedClaimName,
  isSubjectValid,
  parseValues,
  removeTag,
  rulesToSubject,
  subjectToRules,
  validateEntry,
} from '@/src/components/Common/SubjectControl/utils';
import {
  ClaimType,
  EntryError,
  MAX_SUBJECT_VALUE_LENGTH,
  SubjectMode,
} from '@/src/components/Common/SubjectControl/constants';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';

const EVERYONE_RULE: SubjectRule = { source: 'sub', function: SubjectRuleFunction.TRUE };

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
    expect(isSubjectValid({ mode: SubjectMode.Foreign, tags: [], rules: [] })).toBe(true);
    expect(isSubjectValid({ mode: SubjectMode.Specified, tags: [] })).toBe(false);
    expect(isSubjectValid({ mode: SubjectMode.Specified, tags: [{ source: 'email', value: 'a' }] })).toBe(true);
  });
});

describe('subjectToRules', () => {
  test('everyone is one TRUE rule on sub', () => {
    expect(subjectToRules(EMPTY_SUBJECT)).toEqual([EVERYONE_RULE]);
  });

  test('values of one source merge into one EQUAL rule and each source gets its own rule', () => {
    const subject = {
      mode: SubjectMode.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'roles', value: 'admin' },
        { source: 'email', value: 'b@x.com' },
        { source: 'dept', value: 'eng' },
      ],
    };

    expect(subjectToRules(subject)).toEqual([
      { source: 'email', function: SubjectRuleFunction.EQUAL, targets: ['a@x.com', 'b@x.com'] },
      { source: 'roles', function: SubjectRuleFunction.EQUAL, targets: ['admin'] },
      { source: 'dept', function: SubjectRuleFunction.EQUAL, targets: ['eng'] },
    ]);
  });

  test('nobody is no rules at all', () => {
    expect(subjectToRules({ mode: SubjectMode.Nobody, tags: [] })).toEqual([]);
  });

  test('foreign rules are returned untouched', () => {
    const rules: SubjectRule[] = [{ source: 'x', function: SubjectRuleFunction.REGEX, targets: ['.*'] }];
    expect(subjectToRules({ mode: SubjectMode.Foreign, tags: [], rules })).toBe(rules);
    expect(subjectToRules({ mode: SubjectMode.Foreign, tags: [] })).toEqual([]);
  });
});

describe('rulesToSubject', () => {
  test('nothing stored or a lone sub TRUE rule reads as everyone', () => {
    expect(rulesToSubject(undefined)).toEqual(EMPTY_SUBJECT);
    expect(rulesToSubject([])).toEqual(EMPTY_SUBJECT);
    expect(rulesToSubject([EVERYONE_RULE])).toEqual(EMPTY_SUBJECT);
  });

  test('EQUAL rules read back as one tag per target', () => {
    const rules: SubjectRule[] = [
      { source: 'email', function: SubjectRuleFunction.EQUAL, targets: ['a@x.com', 'b@x.com'] },
      { source: 'dept', function: SubjectRuleFunction.EQUAL, targets: ['eng'] },
    ];

    expect(rulesToSubject(rules)).toEqual({
      mode: SubjectMode.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'email', value: 'b@x.com' },
        { source: 'dept', value: 'eng' },
      ],
    });
  });

  test('a rule the control cannot express makes the whole subject foreign', () => {
    const regex: SubjectRule = { source: 'email', function: SubjectRuleFunction.REGEX, targets: ['.*'] };
    const equal: SubjectRule = { source: 'roles', function: SubjectRuleFunction.EQUAL, targets: ['a'] };

    expect(rulesToSubject([regex])).toEqual({ mode: SubjectMode.Foreign, tags: [], rules: [regex] });
    expect(rulesToSubject([equal, regex]).mode).toBe(SubjectMode.Foreign);
    expect(rulesToSubject([EVERYONE_RULE, equal]).mode).toBe(SubjectMode.Foreign);
    expect(rulesToSubject([{ source: 'roles', function: SubjectRuleFunction.EQUAL }]).mode).toBe(SubjectMode.Foreign);
  });

  test('an empty list reads as nobody when the caller says so, and a lone sub TRUE rule still reads as everyone', () => {
    expect(rulesToSubject(undefined, SubjectMode.Nobody)).toEqual({ mode: SubjectMode.Nobody, tags: [] });
    expect(rulesToSubject([], SubjectMode.Nobody)).toEqual({ mode: SubjectMode.Nobody, tags: [] });
    expect(rulesToSubject([EVERYONE_RULE], SubjectMode.Nobody)).toEqual(EMPTY_SUBJECT);
  });

  test('a rule on another source with TRUE or a REGEX/CONTAIN rule is foreign whatever the empty mode is', () => {
    const contain: SubjectRule = { source: 'roles', function: SubjectRuleFunction.CONTAIN, targets: ['a'] };
    const otherTrue: SubjectRule = { source: 'email', function: SubjectRuleFunction.TRUE };

    expect(rulesToSubject([contain], SubjectMode.Nobody).mode).toBe(SubjectMode.Foreign);
    expect(rulesToSubject([otherTrue], SubjectMode.Nobody).mode).toBe(SubjectMode.Foreign);
  });

  test('a stored subject survives a round trip', () => {
    const rules: SubjectRule[] = [{ source: 'roles', function: SubjectRuleFunction.EQUAL, targets: ['admin', 'dev'] }];
    expect(subjectToRules(rulesToSubject(rules))).toEqual(rules);
  });
});

describe('groupTagsByType', () => {
  test('groups tags as emails, roles and claims and leaves empty types out', () => {
    const tags = [
      { source: 'dept', value: 'eng' },
      { source: 'email', value: 'a@x.com' },
      { source: 'dept', value: 'ops' },
      { source: 'email', value: 'b@x.com' },
    ];
    expect(groupTagsByType(tags)).toEqual([
      {
        type: ClaimType.Email,
        tags: [
          { source: 'email', value: 'a@x.com' },
          { source: 'email', value: 'b@x.com' },
        ],
      },
      {
        type: ClaimType.Custom,
        tags: [
          { source: 'dept', value: 'eng' },
          { source: 'dept', value: 'ops' },
        ],
      },
    ]);
  });

  test('returns nothing without tags', () => {
    expect(groupTagsByType([])).toEqual([]);
  });
});

describe('isReservedClaimName', () => {
  test('refuses email, roles and sub after trimming and is case-sensitive', () => {
    ['email', 'roles', 'sub', ' email '].forEach((name) => expect(isReservedClaimName(name)).toBe(true));
    expect(isReservedClaimName('Email')).toBe(false);
    expect(isReservedClaimName('dept')).toBe(false);
  });
});

describe('validateEntry', () => {
  test('accepts valid emails, roles and claims', () => {
    expect(validateEntry(ClaimType.Email, '', ['a@x.com', 'b@x.com'])).toEqual({});
    expect(validateEntry(ClaimType.Role, '', ['admin', 'free text 1'])).toEqual({});
    expect(validateEntry(ClaimType.Custom, 'realm_access.roles', ['analysts'])).toEqual({});
    expect(validateEntry(ClaimType.Custom, 'Email', ['x'])).toEqual({});
  });

  test('has no error for an untouched input', () => {
    expect(validateEntry(ClaimType.Email, '', [])).toEqual({});
    expect(validateEntry(ClaimType.Custom, '', [])).toEqual({});
  });

  test('flags an email entry with any malformed address', () => {
    expect(validateEntry(ClaimType.Email, '', ['a@x.com', 'not-an-email'])).toEqual({
      valuesError: EntryError.InvalidEmail,
    });
  });

  test('flags values that are too long or hold control characters, for roles and custom claims', () => {
    const tooLong = 'a'.repeat(MAX_SUBJECT_VALUE_LENGTH + 1);
    expect(validateEntry(ClaimType.Role, '', [tooLong])).toEqual({ valuesError: EntryError.InvalidValue });
    expect(validateEntry(ClaimType.Custom, 'dept', ['a\u0007b'])).toEqual({ valuesError: EntryError.InvalidValue });
    expect(validateEntry(ClaimType.Email, '', [`${tooLong}@x.com`])).toEqual({ valuesError: EntryError.InvalidEmail });
  });

  test('flags a reserved custom claim name independently of the values', () => {
    expect(validateEntry(ClaimType.Custom, ' roles ', ['x'])).toEqual({ nameError: EntryError.ReservedName });
    expect(validateEntry(ClaimType.Custom, 'sub', [])).toEqual({ nameError: EntryError.ReservedName });
  });

  test('flags a blank or oversized claim name that has content', () => {
    expect(validateEntry(ClaimType.Custom, '   ', ['x'])).toEqual({ nameError: EntryError.InvalidName });
    expect(validateEntry(ClaimType.Custom, 'a'.repeat(MAX_SUBJECT_VALUE_LENGTH + 1), ['x'])).toEqual({
      nameError: EntryError.InvalidName,
    });
  });

  test('ignores the claim name for email and role entries', () => {
    expect(validateEntry(ClaimType.Email, 'roles', ['a@x.com'])).toEqual({});
  });
});
