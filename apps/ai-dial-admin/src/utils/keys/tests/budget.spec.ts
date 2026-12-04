import { describe, expect, test } from 'vitest';

import { KeyBudgetOption } from '@/src/models/dial/key-budget';
import { SpendingLimitMode } from '@/src/models/system-properties';
import {
  findKeyBudgetOption,
  isKeyBudgetRequired,
  isKeyBudgetValid,
  toKeyBudget,
  toKeyBudgetOption,
} from '@/src/utils/keys/budget';

const PROJECT_OPTION: KeyBudgetOption = { name: 'apps', policy: 'IMF/apps', costObject: 'IMF' };
const GLOBAL_OPTION: KeyBudgetOption = { name: 'apps', policy: 'apps', costObject: '' };

describe('isKeyBudgetRequired', () => {
  test.each([
    [SpendingLimitMode.Shadow, true],
    [SpendingLimitMode.Enforce, true],
    [SpendingLimitMode.Off, false],
    [undefined, false],
  ])('returns the requirement for mode %s', (mode, expected) => {
    expect(isKeyBudgetRequired(mode)).toBe(expected);
  });
});

describe('toKeyBudgetOption', () => {
  test('maps a project assignment path, with or without the platform root', () => {
    expect(toKeyBudgetOption('platform/IMF/apps')).toEqual(PROJECT_OPTION);
    expect(toKeyBudgetOption('IMF/apps')).toEqual(PROJECT_OPTION);
  });

  test('maps a global assignment path to an option with no cost object', () => {
    expect(toKeyBudgetOption('platform/apps')).toEqual(GLOBAL_OPTION);
  });

  test('keeps a nested cost object whole', () => {
    expect(toKeyBudgetOption('platform/a/b/apps')).toEqual({ name: 'apps', policy: 'a/b/apps', costObject: 'a/b' });
  });
});

describe('findKeyBudgetOption', () => {
  const options = [PROJECT_OPTION, GLOBAL_OPTION];

  test('finds the option a stored budget names', () => {
    expect(findKeyBudgetOption(options, { policy: 'IMF/apps', costObject: 'IMF' })).toBe(PROJECT_OPTION);
  });

  test('returns undefined for a stored policy no assignment owns, and for no budget', () => {
    expect(findKeyBudgetOption(options, { policy: 'IMF/gone', costObject: 'IMF' })).toBeUndefined();
    expect(findKeyBudgetOption(options, undefined)).toBeUndefined();
  });
});

describe('toKeyBudget', () => {
  test('takes the cost object from a project option and ignores a typed one', () => {
    expect(toKeyBudget(PROJECT_OPTION, 'other')).toEqual({ policy: 'IMF/apps', costObject: 'IMF' });
  });

  test('takes the typed cost object for a global option, empty when none is typed', () => {
    expect(toKeyBudget(GLOBAL_OPTION, 'IMF')).toEqual({ policy: 'apps', costObject: 'IMF' });
    expect(toKeyBudget(GLOBAL_OPTION)).toEqual({ policy: 'apps', costObject: '' });
  });
});

describe('isKeyBudgetValid', () => {
  test('no budget is valid only when it is not required', () => {
    expect(isKeyBudgetValid(undefined, false)).toBe(true);
    expect(isKeyBudgetValid(undefined, true)).toBe(false);
  });

  test('a budget with a policy and a well-formed cost object is valid', () => {
    expect(isKeyBudgetValid({ policy: 'IMF/apps', costObject: 'IMF' }, true)).toBe(true);
  });

  test.each([
    ['blank cost object', { policy: 'apps', costObject: '' }],
    ['malformed cost object', { policy: 'apps', costObject: 'a b' }],
    ['blank policy', { policy: '', costObject: 'IMF' }],
  ])('a budget with a %s is invalid even when optional', (_, budget) => {
    expect(isKeyBudgetValid(budget, false)).toBe(false);
  });
});
