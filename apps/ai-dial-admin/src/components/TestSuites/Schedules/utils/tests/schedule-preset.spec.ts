import { describe, expect, test } from 'vitest';

import { ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import { cronFromPreset, detectPreset, getDefaultPreset, isPresetValid, parseTime } from '../schedule-preset';

const preset = (overrides = {}) => ({ ...getDefaultPreset(), ...overrides });

describe('parseTime', () => {
  test('reads HH:mm', () => {
    expect(parseTime('09:05')).toEqual({ hour: 9, minute: 5 });
    expect(parseTime('9:30')).toEqual({ hour: 9, minute: 30 });
  });

  test.each(['', '24:00', '12:60', 'noon', '12'])('rejects %j', (value) => {
    expect(parseTime(value)).toBeNull();
  });
});

describe('isPresetValid', () => {
  test('needs a time', () => {
    expect(isPresetValid(preset({ time: '' }))).toBe(false);
    expect(isPresetValid(preset())).toBe(true);
  });

  test('needs a date for one-time and a day for monthly', () => {
    expect(isPresetValid(preset({ frequency: ScheduleFrequency.OneTime }))).toBe(false);
    expect(isPresetValid(preset({ frequency: ScheduleFrequency.OneTime, date: new Date(2030, 0, 5) }))).toBe(true);
    expect(isPresetValid(preset({ frequency: ScheduleFrequency.Monthly, dayOfMonth: '32' }))).toBe(false);
  });

  test('accepts custom unconditionally', () => {
    expect(isPresetValid(preset({ frequency: ScheduleFrequency.Custom, time: '' }))).toBe(true);
  });
});

describe('cronFromPreset', () => {
  test.each([
    [{ frequency: ScheduleFrequency.Hourly, time: '10:15' }, { minute: '15' }],
    [
      { frequency: ScheduleFrequency.Daily, time: '09:00' },
      { hour: '9', minute: '0' },
    ],
    [
      { frequency: ScheduleFrequency.Weekly, time: '18:30', weekday: '7' },
      { dayOfWeek: 'sun', hour: '18', minute: '30' },
    ],
    [
      { frequency: ScheduleFrequency.Monthly, time: '00:00', dayOfMonth: '15' },
      { day: '15', hour: '0', minute: '0' },
    ],
    [
      { frequency: ScheduleFrequency.OneTime, time: '12:00', date: new Date(2030, 4, 6) },
      { year: '2030', month: '5', day: '6', hour: '12', minute: '0' },
    ],
  ])('builds the cron for %j', (input, expected) => {
    expect(cronFromPreset(preset(input))).toEqual(expected);
  });

  test('is empty for an incomplete preset and for custom', () => {
    expect(cronFromPreset(preset({ time: '' }))).toEqual({});
    expect(cronFromPreset(preset({ frequency: ScheduleFrequency.OneTime }))).toEqual({});
    expect(cronFromPreset(preset({ frequency: ScheduleFrequency.Custom }))).toEqual({});
  });
});

describe('detectPreset', () => {
  test('round-trips every preset', () => {
    const presets = [
      preset({ frequency: ScheduleFrequency.Hourly, time: '00:20' }),
      preset({ time: '07:45' }),
      preset({ frequency: ScheduleFrequency.Weekly, weekday: '3', time: '08:00' }),
      preset({ frequency: ScheduleFrequency.Monthly, dayOfMonth: '28', time: '23:59' }),
      preset({ frequency: ScheduleFrequency.OneTime, date: new Date(2031, 11, 31), time: '01:01' }),
    ];

    presets.forEach((value) => expect(detectPreset(cronFromPreset(value))).toEqual(value));
  });

  test.each([
    [{ hour: '2' }],
    [{ hour: '*/2', minute: '0' }],
    [{ hour: '2', minute: '0', second: '30' }],
    [{ hour: '1,13', minute: '0' }],
    [{ hour: '25', minute: '0' }],
    [{ dayOfWeek: 'mon-fri', hour: '2', minute: '0' }],
    [{ day: '40', hour: '2', minute: '0' }],
    [{ year: '2030', month: '2', day: '31', hour: '2', minute: '0' }],
    [{ week: '5', hour: '2', minute: '0' }],
    [{}],
  ])('returns null for %j so it opens as custom', (cron) => {
    expect(detectPreset(cron)).toBeNull();
  });

  test('reads weekday names regardless of case', () => {
    expect(detectPreset({ dayOfWeek: 'FRI', hour: '2', minute: '0' })?.weekday).toBe('5');
  });
});
