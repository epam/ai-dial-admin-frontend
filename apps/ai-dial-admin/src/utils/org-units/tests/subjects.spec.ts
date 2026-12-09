import { describe, expect, test } from 'vitest';

import { OrgUnitSubject, OrgUnitSubjectFunction } from '@/src/models/dial/org-unit';
import { isValidDisplayName, subjectKey } from '../subjects';

const subject = (source: string, fn: OrgUnitSubjectFunction, targets?: string[]): OrgUnitSubject => ({
  type: 'claimsPredicate',
  source,
  function: fn,
  targets,
});

describe('isValidDisplayName', () => {
  test('allows blank but not long or control characters', () => {
    expect(isValidDisplayName('')).toBe(true);
    expect(isValidDisplayName('a'.repeat(129))).toBe(false);
    expect(isValidDisplayName('a\nb')).toBe(false);
  });
});

describe('subjectKey', () => {
  test('ignores target order and case', () => {
    expect(subjectKey(subject('groups', OrgUnitSubjectFunction.EQUAL, ['B', 'a']))).toBe(
      subjectKey(subject('groups', OrgUnitSubjectFunction.EQUAL, ['A', 'b'])),
    );
  });

  test('tells apart different sources, functions and values', () => {
    const base = subject('groups', OrgUnitSubjectFunction.EQUAL, ['a']);

    expect(subjectKey(subject('roles', OrgUnitSubjectFunction.EQUAL, ['a']))).not.toBe(subjectKey(base));
    expect(subjectKey(subject('groups', OrgUnitSubjectFunction.TRUE, ['a']))).not.toBe(subjectKey(base));
    expect(subjectKey(subject('groups', OrgUnitSubjectFunction.EQUAL, ['a', 'b']))).not.toBe(subjectKey(base));
  });

  test('treats missing targets as none', () => {
    expect(subjectKey(subject('sub', OrgUnitSubjectFunction.TRUE))).toBe('sub|TRUE');
  });
});
