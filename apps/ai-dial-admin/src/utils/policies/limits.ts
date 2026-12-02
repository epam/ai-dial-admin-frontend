import { LIMIT_WINDOWS, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { LimitRow } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAmounts } from '@/src/models/dial/policy';
import { isPositiveAmount } from '@/src/utils/policies/validation';

export const createLimitRow = (window: LimitWindow = LimitWindow.Month): LimitRow => ({ window });

/** The window a new row starts with: the first one no row uses yet. */
export const getNextWindow = (rows: LimitRow[]): LimitWindow | undefined =>
  LIMIT_WINDOWS.find((window) => !rows.some((row) => row.window === window));

export const canAddLimit = (rows: LimitRow[]): boolean => getNextWindow(rows) != null;

/** What one row's select offers: its own window plus every window no other row uses. */
export const getAvailableWindows = (rows: LimitRow[], current: LimitWindow): LimitWindow[] =>
  LIMIT_WINDOWS.filter((window) => window === current || !rows.some((row) => row.window === window));

export const isLimitAmountValid = (row: LimitRow): boolean => isPositiveAmount(row.amount);

export const areLimitsValid = (rows: LimitRow[]): boolean =>
  rows.length > 0 && rows.every(isLimitAmountValid) && new Set(rows.map((row) => row.window)).size === rows.length;

/** In the order of `LIMIT_WINDOWS`, whatever order the rows are in, so equal limits compare equal. */
export const limitsToCost = (rows: LimitRow[]): PolicyAmounts =>
  Object.fromEntries(
    LIMIT_WINDOWS.map((window) => [window, rows.find((row) => row.window === window)?.amount]).filter(
      ([, amount]) => amount != null,
    ),
  );

/** The rows of a stored `cost`; a policy with no window yet still shows one empty month row. */
export const costToLimits = (cost?: PolicyAmounts): LimitRow[] => {
  const rows = LIMIT_WINDOWS.filter((window) => cost?.[window] != null).map((window) => ({
    window,
    amount: cost?.[window],
  }));
  return rows.length ? rows : [createLimitRow()];
};
