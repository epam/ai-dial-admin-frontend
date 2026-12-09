import { describe, expect, test } from 'vitest';

import { NO_BUDGET_OPTION_VALUE } from '@/src/components/TryOut/Deployment/constants';
import { TryOutBudgets } from '@/src/components/TryOut/Deployment/models';
import {
  getBudgetLabel,
  getBudgetOptions,
  resolveSelectedBudget,
} from '@/src/components/TryOut/Deployment/utils/budget-selection';

const ALICE = { id: 'projA/eng-alice', displayName: 'Engineering Pro' };
const BOB = { id: 'projA/eng-bob', displayName: 'Engineering Lite' };

const budgetsOf = (overrides?: Partial<TryOutBudgets>): TryOutBudgets => ({
  isMandatory: false,
  budgets: [ALICE, BOB],
  ...overrides,
});

describe('resolveSelectedBudget', () => {
  test('sends no budget when the read failed', () => {
    expect(resolveSelectedBudget(null, 'projA/eng-alice')).toBeNull();
  });

  test('sends no budget when an optional budget is untouched, even with a default', () => {
    expect(resolveSelectedBudget(budgetsOf({ defaultId: ALICE.id }))).toBeNull();
  });

  test('keeps the admin pick while it is listed', () => {
    expect(resolveSelectedBudget(budgetsOf(), BOB.id)).toBe(BOB.id);
    expect(resolveSelectedBudget(budgetsOf({ isMandatory: true, defaultId: ALICE.id }), BOB.id)).toBe(BOB.id);
  });

  test('sends no budget when the admin picked "No budget" on an optional budget', () => {
    expect(resolveSelectedBudget(budgetsOf(), NO_BUDGET_OPTION_VALUE)).toBeNull();
  });

  test('falls back to none when an optional pick is no longer listed', () => {
    expect(resolveSelectedBudget(budgetsOf(), 'projA/gone')).toBeNull();
  });

  test('starts a mandatory budget from the default', () => {
    expect(resolveSelectedBudget(budgetsOf({ isMandatory: true, defaultId: BOB.id }))).toBe(BOB.id);
  });

  test('starts a mandatory budget from the first listed when there is no default', () => {
    expect(resolveSelectedBudget(budgetsOf({ isMandatory: true }))).toBe(ALICE.id);
  });

  test('starts a mandatory budget from the first listed when the default is not listed', () => {
    expect(resolveSelectedBudget(budgetsOf({ isMandatory: true, defaultId: 'projA/gone' }))).toBe(ALICE.id);
  });

  test('falls back to the default when a mandatory pick is no longer listed or is "No budget"', () => {
    const budgets = budgetsOf({ isMandatory: true, defaultId: BOB.id });

    expect(resolveSelectedBudget(budgets, 'projA/gone')).toBe(BOB.id);
    expect(resolveSelectedBudget(budgets, NO_BUDGET_OPTION_VALUE)).toBe(BOB.id);
  });

  test('sends no budget for a mandatory budget when none is held', () => {
    expect(resolveSelectedBudget(budgetsOf({ isMandatory: true, budgets: [] }))).toBeNull();
  });

  test('sends no budget for an empty optional list', () => {
    expect(resolveSelectedBudget(budgetsOf({ budgets: [] }), BOB.id)).toBeNull();
  });
});

describe('getBudgetLabel', () => {
  test('shows the display name with the id', () => {
    expect(getBudgetLabel(ALICE)).toBe('Engineering Pro (projA/eng-alice)');
  });

  test.each([
    ['has no display name', { id: 'projA/eng-alice' }],
    ['has a display name equal to the id', { id: 'projA/eng-alice', displayName: 'projA/eng-alice' }],
    ['has an empty display name', { id: 'projA/eng-alice', displayName: '' }],
  ])('shows the id alone when a budget %s', (_name, budget) => {
    expect(getBudgetLabel(budget)).toBe('projA/eng-alice');
  });
});

describe('getBudgetOptions', () => {
  test('offers "No budget" first when a budget is not mandatory', () => {
    expect(getBudgetOptions(budgetsOf(), 'No budget')).toEqual([
      { value: NO_BUDGET_OPTION_VALUE, label: 'No budget' },
      { value: ALICE.id, label: 'Engineering Pro (projA/eng-alice)' },
      { value: BOB.id, label: 'Engineering Lite (projA/eng-bob)' },
    ]);
  });

  test('offers only the budgets when one is mandatory', () => {
    expect(getBudgetOptions(budgetsOf({ isMandatory: true }), 'No budget').map(({ value }) => value)).toEqual([
      ALICE.id,
      BOB.id,
    ]);
  });

  test('offers only "No budget" for an empty optional list', () => {
    expect(getBudgetOptions(budgetsOf({ budgets: [] }), 'No budget')).toEqual([
      { value: NO_BUDGET_OPTION_VALUE, label: 'No budget' },
    ]);
  });
});
