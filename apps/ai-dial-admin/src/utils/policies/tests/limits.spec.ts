import { describe, expect, test } from 'vitest';

import { LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import {
  areLimitsValid,
  canAddLimit,
  costToLimits,
  createLimitRow,
  getAvailableWindows,
  getNextWindow,
  isLimitAmountValid,
  limitsToCost,
} from '@/src/utils/policies/limits';

const MONTH = { window: LimitWindow.Month, amount: 200 };
const DAY = { window: LimitWindow.Day, amount: 10 };

describe('createLimitRow', () => {
  test('starts on month with no amount', () => {
    expect(createLimitRow()).toEqual({ window: LimitWindow.Month });
  });

  test('takes the window it is given', () => {
    expect(createLimitRow(LimitWindow.Day)).toEqual({ window: LimitWindow.Day });
  });
});

describe('getNextWindow and canAddLimit', () => {
  test('offers month first, then day, then nothing', () => {
    expect(getNextWindow([])).toBe(LimitWindow.Month);
    expect(getNextWindow([MONTH])).toBe(LimitWindow.Day);
    expect(getNextWindow([MONTH, DAY])).toBeUndefined();
  });

  test('an add is possible only while a window is unused', () => {
    expect(canAddLimit([MONTH])).toBe(true);
    expect(canAddLimit([MONTH, DAY])).toBe(false);
  });
});

describe('getAvailableWindows', () => {
  test('keeps the row’s own window and drops the windows other rows use', () => {
    expect(getAvailableWindows([MONTH], LimitWindow.Month)).toEqual([LimitWindow.Month, LimitWindow.Day]);
    expect(getAvailableWindows([MONTH, DAY], LimitWindow.Day)).toEqual([LimitWindow.Day]);
    expect(getAvailableWindows([MONTH, DAY], LimitWindow.Month)).toEqual([LimitWindow.Month]);
  });
});

describe('amount and rows validity', () => {
  test('an amount must be a number above zero', () => {
    expect(isLimitAmountValid({ window: LimitWindow.Month })).toBe(false);
    expect(isLimitAmountValid({ window: LimitWindow.Month, amount: 0 })).toBe(false);
    expect(isLimitAmountValid({ window: LimitWindow.Month, amount: -1 })).toBe(false);
    expect(isLimitAmountValid({ window: LimitWindow.Month, amount: 0.5 })).toBe(true);
  });

  test('at least one row is needed, every amount valid and every window used once', () => {
    expect(areLimitsValid([])).toBe(false);
    expect(areLimitsValid([MONTH])).toBe(true);
    expect(areLimitsValid([MONTH, DAY])).toBe(true);
    expect(areLimitsValid([MONTH, { window: LimitWindow.Day }])).toBe(false);
    expect(areLimitsValid([MONTH, { window: LimitWindow.Month, amount: 5 }])).toBe(false);
  });
});

describe('limitsToCost and costToLimits', () => {
  test('maps rows to the cost windows whatever their order', () => {
    expect(limitsToCost([MONTH, DAY])).toEqual({ month: 200, day: 10 });
    expect(JSON.stringify(limitsToCost([DAY, MONTH]))).toBe(JSON.stringify(limitsToCost([MONTH, DAY])));
  });

  test('leaves out a row with no amount', () => {
    expect(limitsToCost([MONTH, { window: LimitWindow.Day }])).toEqual({ month: 200 });
  });

  test('reads stored windows back as rows, month first', () => {
    expect(costToLimits({ day: 10, month: 200 })).toEqual([MONTH, DAY]);
    expect(costToLimits({ day: 10 })).toEqual([DAY]);
  });

  test('shows one empty month row when nothing is stored', () => {
    expect(costToLimits(undefined)).toEqual([{ window: LimitWindow.Month }]);
    expect(costToLimits({})).toEqual([{ window: LimitWindow.Month }]);
  });
});
