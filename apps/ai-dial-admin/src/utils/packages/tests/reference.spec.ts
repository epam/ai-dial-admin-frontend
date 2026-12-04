import { describe, expect, test } from 'vitest';

import { isPolicyReferencingPackages } from '@/src/utils/packages/reference';

describe('isPolicyReferencingPackages', () => {
  test('matches a policy whose object is the package reference', () => {
    expect(isPolicyReferencingPackages('@eng', ['eng'])).toBe(true);
  });

  test('matches a package inside a mixed list', () => {
    expect(isPolicyReferencingPackages(['gpt', '@eng'], ['eng'])).toBe(true);
  });

  test('matches any of several packages', () => {
    expect(isPolicyReferencingPackages('@ops', ['eng', 'ops'])).toBe(true);
  });

  test.each([['*'], ['@engineering'], ['eng'], [['gpt', 'eng']], [undefined]])('does not match %j', (object) => {
    expect(isPolicyReferencingPackages(object as string | string[] | undefined, ['eng'])).toBe(false);
  });
});
