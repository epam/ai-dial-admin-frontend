import { describe, expect, test } from 'vitest';

import {
  DAY_MS,
  MID_NOVEMBER,
  NOVEMBER_START,
  currentMonth,
  pastMonth,
} from '@/src/components/Analytics/Usage/Packages/tests/fixtures';
import { buildCumulative, getForecast, getMonth, getMonthStart } from '@/src/components/Analytics/Usage/Packages/utils';

describe('getMonth', () => {
  test('counts the elapsed days of the current month up to and including today', () => {
    expect(getMonth(NOVEMBER_START, MID_NOVEMBER)).toEqual({
      startMs: NOVEMBER_START,
      endMs: Date.UTC(2026, 11, 1),
      daysInMonth: 30,
      elapsedDays: 11,
      isCurrent: true,
    });
  });

  test('treats every day of a past month as elapsed', () => {
    expect(pastMonth()).toMatchObject({ elapsedDays: 30, isCurrent: false });
  });
});

describe('getMonthStart', () => {
  test('returns the first UTC day of the month the given number of months back', () => {
    expect(getMonthStart(MID_NOVEMBER, 0)).toBe(NOVEMBER_START);
    expect(getMonthStart(MID_NOVEMBER, 1)).toBe(Date.UTC(2026, 9, 1));
    expect(getMonthStart(MID_NOVEMBER, 11)).toBe(Date.UTC(2025, 11, 1));
  });
});

describe('buildCumulative', () => {
  test('sums spend per day and accumulates it over the elapsed days', () => {
    const days = [
      { dayMs: NOVEMBER_START, spend: 5, requests: 0 },
      { dayMs: NOVEMBER_START, spend: 1, requests: 0 },
      { dayMs: NOVEMBER_START + 2 * DAY_MS, spend: 4, requests: 0 },
    ];

    expect(buildCumulative(days, currentMonth()).slice(0, 4)).toEqual([6, 6, 10, 10]);
    expect(buildCumulative(days, currentMonth())).toHaveLength(11);
  });

  test('ignores days outside the elapsed part of the month', () => {
    const days = [
      { dayMs: NOVEMBER_START - DAY_MS, spend: 7, requests: 0 },
      { dayMs: NOVEMBER_START + 20 * DAY_MS, spend: 9, requests: 0 },
    ];

    expect(buildCumulative(days, currentMonth()).at(-1)).toBe(0);
  });
});

describe('getForecast', () => {
  test('extends the spend so far at the same daily pace to the whole month', () => {
    expect(getForecast([50, 100], currentMonth(), MID_NOVEMBER)).toBe(300);
  });

  test('has no forecast for a past month or an empty series', () => {
    expect(getForecast([100], pastMonth(), MID_NOVEMBER)).toBeNull();
    expect(getForecast([], currentMonth(), MID_NOVEMBER)).toBeNull();
  });
});
