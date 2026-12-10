import { describe, expect, test } from 'vitest';

import {
  DAY_MS,
  MID_NOVEMBER,
  NOVEMBER_START,
  currentMonth,
  pastMonth,
  UTC_SCHEDULE,
} from '@/src/components/Analytics/Usage/Packages/tests/fixtures';
import {
  buildCumulative,
  formatMonthDay,
  getDayPosition,
  getForecast,
  getMonth,
  getMonthStart,
  getChangeRatio,
  getPreviousMonthPeriod,
  getPreviousYearPeriod,
  getYear,
  getYearForecast,
} from '@/src/components/Analytics/Usage/Packages/utils';
import { RateLimitSchedule, WeekDay } from '@/src/models/system-properties';

const BERLIN_SCHEDULE: RateLimitSchedule = { timezone: 'Europe/Berlin', weekStartDay: WeekDay.Mon, resetTime: '03:00' };

describe('getMonth', () => {
  test('counts the elapsed days of the current month up to and including today', () => {
    expect(currentMonth()).toMatchObject({
      startMs: NOVEMBER_START,
      endMs: Date.UTC(2026, 11, 1),
      daysInMonth: 30,
      elapsedDays: 11,
      isCurrent: true,
      dayShiftMinutes: 0,
    });
  });

  test('treats every day of a past month as elapsed', () => {
    expect(pastMonth()).toMatchObject({ elapsedDays: 30, isCurrent: false });
  });

  test("starts every day at Core's reset time in Core's time zone, across a clock change", () => {
    const startMs = getMonthStart(Date.UTC(2026, 9, 10), 0, BERLIN_SCHEDULE);
    const month = getMonth(startMs, Date.UTC(2026, 9, 10), BERLIN_SCHEDULE);

    expect(new Date(startMs).toISOString()).toBe('2026-10-01T01:00:00.000Z');
    expect(new Date(month.endMs).toISOString()).toBe('2026-11-01T02:00:00.000Z');
    expect(month.daysInMonth).toBe(31);
    expect(month.dayShiftMinutes).toBe(-60);
    expect(new Date(month.dayStarts[25]).toISOString()).toBe('2026-10-26T02:00:00.000Z');
  });
});

describe('getMonthStart', () => {
  test('returns the first UTC day of the month the given number of months back', () => {
    expect(getMonthStart(MID_NOVEMBER, 0, UTC_SCHEDULE)).toBe(NOVEMBER_START);
    expect(getMonthStart(MID_NOVEMBER, 1, UTC_SCHEDULE)).toBe(Date.UTC(2026, 9, 1));
    expect(getMonthStart(MID_NOVEMBER, 11, UTC_SCHEDULE)).toBe(Date.UTC(2025, 11, 1));
  });

  test('keeps the previous month until the reset time of the 1st has passed', () => {
    const beforeReset = Date.UTC(2026, 10, 1, 1, 30);

    expect(new Date(getMonthStart(beforeReset, 0, BERLIN_SCHEDULE)).toISOString()).toBe('2026-10-01T01:00:00.000Z');
  });
});

describe('getDayPosition', () => {
  test('places an instant within its Core day', () => {
    const month = currentMonth();

    expect(getDayPosition(month, NOVEMBER_START + 2.5 * DAY_MS)).toBe(2.5);
    expect(getDayPosition(month, NOVEMBER_START - DAY_MS)).toBe(0);
    expect(getDayPosition(month, month.endMs + DAY_MS)).toBe(30);
  });
});

describe('formatMonthDay', () => {
  test('names the day of the month the board counts', () => {
    expect(formatMonthDay(currentMonth(), 4.7)).toBe('Nov 5');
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

describe('getYear', () => {
  test("spans the year from the reset on January 1 in Core's time zone", () => {
    expect(getYear(Date.UTC(2026, 9, 1), Date.UTC(2026, 9, 10), BERLIN_SCHEDULE)).toEqual({
      label: '2026',
      startMs: Date.UTC(2026, 0, 1, 2),
      endMs: Date.UTC(2027, 0, 1, 2),
      isCurrent: true,
      elapsedMonths: 10,
      dayShiftMinutes: -120,
    });
  });

  test('marks a year that is over as not current', () => {
    expect(getYear(NOVEMBER_START, Date.UTC(2027, 1, 1), UTC_SCHEDULE)).toMatchObject({
      isCurrent: false,
      elapsedMonths: 12,
    });
  });
});

describe('getYearForecast', () => {
  const year = getYear(NOVEMBER_START, MID_NOVEMBER, UTC_SCHEDULE);

  test('carries the daily pace since the year start on to the year end', () => {
    const elapsed = (MID_NOVEMBER - year.startMs) / DAY_MS;
    const rest = (year.endMs - MID_NOVEMBER) / DAY_MS;

    expect(getYearForecast(300, year.startMs, year, MID_NOVEMBER)).toBeCloseTo(300 + (300 / elapsed) * rest);
  });

  test('counts the pace from the first spend when it comes after the year start', () => {
    expect(getYearForecast(100, MID_NOVEMBER - 10 * DAY_MS, year, MID_NOVEMBER)).toBeCloseTo(100 + 10 * 51);
  });

  test('gives no forecast for a past year or a year without spend', () => {
    expect(getYearForecast(100, year.startMs, { ...year, isCurrent: false }, MID_NOVEMBER)).toBeNull();
    expect(getYearForecast(0, null, year, MID_NOVEMBER)).toBeNull();
  });
});

describe('getPreviousMonthPeriod', () => {
  test('cuts the previous month at the same point as today in the current month', () => {
    expect(getPreviousMonthPeriod(currentMonth(), MID_NOVEMBER, UTC_SCHEDULE)).toEqual({
      startMs: Date.UTC(2026, 9, 1),
      cutMs: Date.UTC(2026, 9, 11),
      endMs: NOVEMBER_START,
    });
  });

  test('takes the whole previous month for a past month', () => {
    const period = getPreviousMonthPeriod(pastMonth(), Date.UTC(2026, 11, 5), UTC_SCHEDULE);

    expect(period.cutMs).toBe(period.endMs);
  });
});

describe('getPreviousYearPeriod', () => {
  test('cuts the previous year at the same point as today in the current year', () => {
    const year = getYear(NOVEMBER_START, MID_NOVEMBER, UTC_SCHEDULE);

    expect(getPreviousYearPeriod(year, MID_NOVEMBER, UTC_SCHEDULE)).toEqual({
      startMs: Date.UTC(2025, 0, 1),
      cutMs: Date.UTC(2025, 0, 1) + (MID_NOVEMBER - Date.UTC(2026, 0, 1)),
      endMs: Date.UTC(2026, 0, 1),
    });
  });
});

describe('getChangeRatio', () => {
  test('gives the change against the previous value, or nothing without one', () => {
    expect(getChangeRatio(150, 100)).toBe(0.5);
    expect(getChangeRatio(150, 0)).toBeNull();
  });
});
