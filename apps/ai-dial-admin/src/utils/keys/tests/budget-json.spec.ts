import { describe, expect, test } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyJsonError } from '@/src/models/dial/policy-json';
import { DialKeyResource } from '@/src/models/dial/resource';
import { fromKeyText, KeyJsonState, toKeyRecord } from '@/src/utils/keys/budget-json';

const POLICY: PolicyDraft = {
  costObject: 'IMF',
  priority: 10,
  limits: [{ window: LimitWindow.Month, amount: 20 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

const KEY: DialKeyResource = {
  name: 'k1',
  roles: ['admin'],
  budget: { policy: 'IMF/k1-key', costObject: 'IMF' },
} as DialKeyResource;

const WITH_BUDGET: KeyJsonState = { key: KEY, policy: POLICY };
const WITHOUT_BUDGET: KeyJsonState = { key: { name: 'k2' } as DialKeyResource };

const edit = (state: KeyJsonState, change: (record: Record<string, any>) => void) => {
  const record = JSON.parse(JSON.stringify(toKeyRecord(state)));
  change(record);
  return fromKeyText(JSON.stringify(record), state, !!state.policy);
};

describe('toKeyRecord', () => {
  test('shows the key with its budget binding', () => {
    expect(toKeyRecord(WITH_BUDGET)).toEqual({
      name: 'k1',
      roles: ['admin'],
      budget: { policy: 'IMF/k1-key', costObject: 'IMF' },
    });
  });

  test('shows no budget for a key without one', () => {
    expect(toKeyRecord(WITHOUT_BUDGET)).toEqual({ name: 'k2' });
  });

  test('shows no budget for a key whose budget was switched off in the form', () => {
    expect(toKeyRecord({ key: KEY })).toEqual({ name: 'k1', roles: ['admin'] });
  });

  test('shows the path a moved policy is created at', () => {
    expect(toKeyRecord({ key: KEY, policy: { ...POLICY, costObject: 'OTHER' } }).budget).toEqual({
      policy: 'OTHER/k1-key',
      costObject: 'OTHER',
    });
  });

  test('names the policy after the metadata name when the key has no name', () => {
    const key = { _metadata: { name: 'k3' } } as DialKeyResource;

    expect(toKeyRecord({ key, policy: POLICY }).budget?.policy).toBe('IMF/k3-key');
  });
});

describe('fromKeyText', () => {
  test.each([undefined, null, '', 'Team Operations'])('preserves the JSON owner value %s', (owner) => {
    const state: KeyJsonState = { key: { ...KEY, owner: 'Old contact' }, policy: POLICY };
    const { value } = edit(state, (record) => {
      if (owner === undefined) delete record.owner;
      else record.owner = owner;
    });

    if (owner === undefined) expect(value?.key).not.toHaveProperty('owner');
    else expect(value?.key).toHaveProperty('owner', owner);
  });

  test('reads back an untouched record as the same state', () => {
    expect(edit(WITH_BUDGET, () => undefined)).toEqual({ value: WITH_BUDGET, errors: [] });
    expect(edit(WITHOUT_BUDGET, () => undefined)).toEqual({ value: WITHOUT_BUDGET, errors: [] });
  });

  test('reads an edit of a key field and carries a key value typed in the record', () => {
    const { value } = edit(WITH_BUDGET, (record) => {
      record.roles = ['user'];
      record.key = 'secret';
    });

    expect(value?.key).toEqual(expect.objectContaining({ roles: ['user'], key: 'secret' }));
    expect(value?.policy).toEqual(POLICY);
  });

  test('moves the budget through the cost object of the policy, leaving the stored binding alone', () => {
    const { value } = edit(WITH_BUDGET, (record) => {
      record.budget.costObject = 'OTHER';
      record.budget.policy = 'somewhere/else';
    });

    expect(value?.policy?.costObject).toBe('OTHER');
    expect(value?.key.budget).toEqual(KEY.budget);
  });

  test.each([
    ['removed', (record: Record<string, any>) => delete record.budget],
    ['nulled', (record: Record<string, any>) => (record.budget = null)],
  ])('reports a budget %s from a key that had one', (_, change) => {
    expect(edit(WITH_BUDGET, change).errors).toEqual([PolicyJsonError.MissingBudget]);
  });

  test.each([
    ['a budget that is not an object', (record: Record<string, any>) => (record.budget = 'x')],
    ['a cost object that is not text', (record: Record<string, any>) => (record.budget.costObject = 1)],
  ])('reports %s', (_, change) => {
    expect(edit(WITH_BUDGET, change).errors).toEqual([PolicyJsonError.InvalidBudget]);
  });

  test('does not add a budget to a key that has none', () => {
    expect(edit(WITHOUT_BUDGET, (record) => (record.budget = { costObject: 'IMF' })).errors).toEqual([
      PolicyJsonError.BudgetNotAddable,
    ]);
  });

  test('accepts a record without a budget after the budget was switched off in the form', () => {
    const switchedOff: KeyJsonState = { key: KEY };

    expect(fromKeyText(JSON.stringify(toKeyRecord(switchedOff)), switchedOff, false)).toEqual({
      value: switchedOff,
      errors: [],
    });
  });

  test('reports text that is not JSON and JSON that is not an object', () => {
    expect(fromKeyText('{', WITH_BUDGET, true).errors).toEqual([PolicyJsonError.NotJson]);
    expect(fromKeyText('null', WITH_BUDGET, true).errors).toEqual([PolicyJsonError.NotObject]);
  });
});
