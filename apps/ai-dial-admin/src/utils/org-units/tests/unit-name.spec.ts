import { describe, expect, test } from 'vitest';

import { UnitNameErrorKind } from '@/src/utils/org-units/models';
import { getUnitNameError } from '@/src/utils/org-units/unit-name';

describe('getUnitNameError', () => {
  test.each(['US Risk', 'R-D_1', 'Équipe', '日本', 'a.b', 'v1.0 beta'])('accepts %s', (name) => {
    expect(getUnitNameError(name)).toBeNull();
  });

  test.each([':', ';', ',', '=', '/', '{', '}', '%', '&', '\\', '"'])('rejects the forbidden character %s', (char) => {
    expect(getUnitNameError(`A${char}B`)).toEqual({ kind: UnitNameErrorKind.FORBIDDEN_CHARS, chars: [char] });
  });

  test('lists each forbidden character once, in order of appearance', () => {
    expect(getUnitNameError('A:B=C:D')).toEqual({ kind: UnitNameErrorKind.FORBIDDEN_CHARS, chars: [':', '='] });
  });

  test.each([
    ['tab', 'A\tB'],
    ['null', 'A\0B'],
    ['newline', 'A\nB'],
    ['left-to-right mark', 'A\u200EB'],
    ['bidi override', 'A\u202EB'],
    ['bidi isolate', 'A\u2066B'],
  ])('rejects an invisible character: %s', (_, name) => {
    expect(getUnitNameError(name)).toEqual({ kind: UnitNameErrorKind.INVISIBLE_CHARS });
  });

  test.each(['.hidden', 'Archive.', '.', '..'])('rejects a leading or trailing dot in %s', (name) => {
    expect(getUnitNameError(name)).toEqual({ kind: UnitNameErrorKind.EDGE_DOT });
  });

  test.each(['roles', 'Roles', 'ROLE-ASSIGNMENTS', 'rate'])('rejects the reserved name %s', (name) => {
    expect(getUnitNameError(name)).toEqual({ kind: UnitNameErrorKind.RESERVED });
  });

  test('accepts a name that only contains a reserved word', () => {
    expect(getUnitNameError('roles team')).toBeNull();
  });

  test('allows 255 bytes and rejects 256', () => {
    expect(getUnitNameError('a'.repeat(255))).toBeNull();
    expect(getUnitNameError('a'.repeat(256))).toEqual({ kind: UnitNameErrorKind.TOO_LONG });
  });

  test('counts bytes, not characters', () => {
    expect(getUnitNameError('é'.repeat(127))).toBeNull();
    expect(getUnitNameError('é'.repeat(128))).toEqual({ kind: UnitNameErrorKind.TOO_LONG });
  });

  test('trims surrounding whitespace before checking', () => {
    expect(getUnitNameError('  US Risk  ')).toBeNull();
    expect(getUnitNameError('  roles ')).toEqual({ kind: UnitNameErrorKind.RESERVED });
  });

  test.each(['', '   '])('has no error for an empty name %j', (name) => {
    expect(getUnitNameError(name)).toBeNull();
  });
});
