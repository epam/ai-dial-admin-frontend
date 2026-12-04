import { describe, expect, test } from 'vitest';

import { isPackageNameValid } from '@/src/utils/packages/name';

describe('isPackageNameValid', () => {
  test('accepts a plain single-segment name', () => {
    expect(isPackageNameValid('engineering')).toBe(true);
    expect(isPackageNameValid('team-a_2.1')).toBe(true);
  });

  test.each(['team/a', '@eng', 'a%b'])('rejects %s, which Core refuses', (name) => {
    expect(isPackageNameValid(name)).toBe(false);
  });

  test('rejects an empty or blank name', () => {
    expect(isPackageNameValid('')).toBe(false);
    expect(isPackageNameValid('   ')).toBe(false);
  });
});
