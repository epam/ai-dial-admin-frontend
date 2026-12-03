import { SpendingLimitMode } from '@/src/models/system-properties';

/** One Policy Assignment a key can be bound to; `policy` is its path under `policies/platform/`. */
export interface KeyBudgetOption {
  name: string;
  policy: string;
  /** Empty for a global assignment: the user chooses the cost object. */
  costObject: string;
}

/** What the key screens need to render the budget control. */
export interface KeyBudgetOptions {
  mode: SpendingLimitMode;
  assignments: KeyBudgetOption[];
}
