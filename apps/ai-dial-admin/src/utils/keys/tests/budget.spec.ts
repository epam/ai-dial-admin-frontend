import { describe, expect, test } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { SpendingLimitMode } from '@/src/models/system-properties';
import {
  createKeyPolicyDraft,
  fromKeyPolicy,
  getKeyPolicyName,
  getKeyPolicyPath,
  isKeyBudgetDraftValid,
  isKeyBudgetRequired,
  isPerModel,
  toKeyBudget,
  withPerModel,
} from '@/src/utils/keys/budget';

const VALID_DRAFT: PolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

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

describe('getKeyPolicyPath', () => {
  test('names the policy after the key, in the folder of the cost object', () => {
    expect(getKeyPolicyName('newKey')).toBe('newKey-key');
    expect(getKeyPolicyPath('newKey', 'IMF')).toBe('IMF/newKey-key');
  });

  test('keeps a nested cost object whole', () => {
    expect(getKeyPolicyPath('k', 'a/b')).toBe('a/b/k-key');
  });
});

describe('createKeyPolicyDraft', () => {
  test('starts with no cost object, one empty month limit, all models and per subject', () => {
    expect(createKeyPolicyDraft()).toEqual({
      costObject: '',
      limits: [{ window: LimitWindow.Month }],
      deployments: { mode: DeploymentsMode.All, names: [] },
      sharing: { isPerSubject: true, isPerObject: false },
    });
  });

  test('gives every call its own draft to edit', () => {
    expect(createKeyPolicyDraft().sharing).not.toBe(createKeyPolicyDraft().sharing);
  });
});

describe('fromKeyPolicy', () => {
  test('reads the limits, models and sharing of a stored policy under the given cost object', () => {
    const draft = fromKeyPolicy({ cost: { month: 5, day: 1 }, object: ['m1'], per: ['subject', 'object'] }, 'IMF');

    expect(draft).toEqual({
      costObject: 'IMF',
      limits: [
        { window: LimitWindow.Month, amount: 5 },
        { window: LimitWindow.Day, amount: 1 },
      ],
      deployments: { mode: DeploymentsMode.Specific, names: ['m1'] },
      sharing: { isPerSubject: true, isPerObject: true },
    });
  });

  test('carries the stored priority and leaves it unset for a missing policy', () => {
    expect(fromKeyPolicy({ priority: 7 }, 'IMF').priority).toBe(7);
    expect(fromKeyPolicy(null, 'IMF').priority).toBeUndefined();
  });

  test.each([[null], [undefined]])('falls back to the defaults for a missing policy (%s)', (policy) => {
    expect(fromKeyPolicy(policy, 'IMF')).toEqual({ ...createKeyPolicyDraft(), costObject: 'IMF' });
  });
});

describe('per model', () => {
  test('reads it from the object sharing', () => {
    expect(isPerModel(VALID_DRAFT)).toBe(false);
    expect(isPerModel({ ...VALID_DRAFT, sharing: { isPerSubject: true, isPerObject: true } })).toBe(true);
  });

  test('is written as per subject, plus per object when on', () => {
    expect(withPerModel(VALID_DRAFT, true).sharing).toEqual({ isPerSubject: true, isPerObject: true });
    expect(withPerModel(withPerModel(VALID_DRAFT, true), false).sharing).toEqual({
      isPerSubject: true,
      isPerObject: false,
    });
  });

  test('replaces a sharing the checkboxes cannot express', () => {
    const raw = { ...VALID_DRAFT, sharing: { isPerSubject: false, isPerObject: true, rawPer: ['object', 'x'] } };

    expect(withPerModel(raw, false).sharing).toEqual({ isPerSubject: true, isPerObject: false });
  });
});

describe('toKeyBudget', () => {
  test('pairs the policy path with the cost object', () => {
    expect(toKeyBudget('IMF/k-key', 'IMF')).toEqual({ policy: 'IMF/k-key', costObject: 'IMF' });
  });
});

describe('isKeyBudgetDraftValid', () => {
  test('accepts no draft only when a budget is not required', () => {
    expect(isKeyBudgetDraftValid(undefined, 'k', false)).toBe(true);
    expect(isKeyBudgetDraftValid(undefined, 'k', true)).toBe(false);
  });

  test('accepts a complete draft', () => {
    expect(isKeyBudgetDraftValid(VALID_DRAFT, 'k', true)).toBe(true);
  });

  test.each([[''], ['a/b'], ['a b']])('rejects the cost object "%s"', (costObject) => {
    expect(isKeyBudgetDraftValid({ ...VALID_DRAFT, costObject }, 'k', false)).toBe(false);
  });

  test('rejects a key name that cannot make a policy path element', () => {
    expect(isKeyBudgetDraftValid(VALID_DRAFT, 'my key', false)).toBe(false);
  });

  test('rejects limits without an amount', () => {
    expect(isKeyBudgetDraftValid({ ...VALID_DRAFT, limits: [{ window: LimitWindow.Month }] }, 'k', false)).toBe(false);
  });

  test('rejects deployments that name no model', () => {
    const deployments = { mode: DeploymentsMode.Specific, names: [] };

    expect(isKeyBudgetDraftValid({ ...VALID_DRAFT, deployments }, 'k', false)).toBe(false);
  });
});
