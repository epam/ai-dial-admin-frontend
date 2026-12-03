import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { SpendingLimitMode } from '@/src/models/system-properties';

/** Value of the select entry that clears the budget; never a policy path, which cannot start with `__`. */
export const NO_BUDGET_VALUE = '__no-budget__';

/** Until the options load, or when they cannot: nothing to pick and no budget required — Core stays the authority. */
export const EMPTY_KEY_BUDGET_OPTIONS: KeyBudgetOptions = { mode: SpendingLimitMode.Off, assignments: [] };
