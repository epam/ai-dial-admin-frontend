import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { SpendingLimitMode } from '@/src/models/system-properties';

/** Until the options load, or when they cannot: no budget required — Core stays the authority. */
export const EMPTY_KEY_BUDGET_OPTIONS: KeyBudgetOptions = { mode: SpendingLimitMode.Off };

/** Follows the key's name to make the name of the policy the console writes for it: `<key>-key`. */
export const KEY_POLICY_SUFFIX = '-key';
