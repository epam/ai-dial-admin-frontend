import { describe, expect, test } from 'vitest';

import { SchedulesI18nKey } from '@/src/constants/i18n';
import { formatCron, getScheduleSummary } from '../format-cron';

describe('getScheduleSummary', () => {
  test.each([
    [{ minute: '15' }, SchedulesI18nKey.SummaryHourly, { minute: '15' }],
    [{ hour: '9', minute: '5' }, SchedulesI18nKey.SummaryDaily, { time: '09:05' }],
    [{ dayOfWeek: 'fri', hour: '8', minute: '30' }, SchedulesI18nKey.SummaryWeekly, { day: 'Friday', time: '08:30' }],
    [{ day: '15', hour: '0', minute: '0' }, SchedulesI18nKey.SummaryMonthly, { day: '15', time: '00:00' }],
    [
      { year: '2030', month: '5', day: '6', hour: '12', minute: '0' },
      SchedulesI18nKey.SummaryOneTime,
      { date: 'May 6, 2030', time: '12:00' },
    ],
  ])('words the preset cron %j', (cron, key, params) => {
    expect(getScheduleSummary(cron, 'en-US')).toEqual({ key, params });
  });

  test('names the weekday in the given locale', () => {
    expect(getScheduleSummary({ dayOfWeek: 'mon', hour: '8', minute: '0' }, 'de-DE')?.params.day).toBe('Montag');
  });

  test.each([[{ hour: '*/2', minute: '0' }], [{ hour: '2' }], [{}], [undefined]])(
    'gives null for %j, which has no wording',
    (cron) => {
      expect(getScheduleSummary(cron, 'en-US')).toBeNull();
    },
  );
});

describe('formatCron', () => {
  test('lists the set fields from coarse to fine', () => {
    expect(formatCron({ minute: '0', hour: '2', dayOfWeek: 'mon-fri' })).toBe('dayOfWeek=mon-fri, hour=2, minute=0');
  });

  test('skips blank fields', () => {
    expect(formatCron({ hour: '2', minute: '' })).toBe('hour=2');
  });

  test('gives an empty string for an empty or missing cron', () => {
    expect(formatCron({})).toBe('');
    expect(formatCron(undefined)).toBe('');
  });
});
