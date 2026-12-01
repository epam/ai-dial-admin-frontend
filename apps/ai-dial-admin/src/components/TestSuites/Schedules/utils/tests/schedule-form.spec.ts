import { describe, expect, test } from 'vitest';

import { ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import { TestSuiteScheduleDetail } from '@/src/models/evaluation/schedule';
import { getEmptyCron, hasCronValue, isScheduleValid, toScheduleForm, toScheduleRequest } from '../schedule-form';

const schedule: TestSuiteScheduleDetail = {
  id: 's1',
  name: 'Nightly',
  description: 'Every night',
  testSuiteId: 'suite',
  cron: { hour: '2', minute: '0' },
  timezone: 'Europe/Berlin',
  runConfig: { numberOfRuns: 3, execution: { concurrencyLevel: 4 } },
  paused: false,
};

describe('toScheduleForm', () => {
  test('gives the defaults for a new schedule: daily at 09:00', () => {
    expect(toScheduleForm()).toEqual({
      name: '',
      description: '',
      frequency: ScheduleFrequency.Daily,
      time: '09:00',
      weekday: '1',
      dayOfMonth: '1',
      cron: getEmptyCron(),
      timezone: 'UTC',
      numberOfRuns: 1,
      concurrencyLevel: 1,
    });
  });

  test('opens a schedule whose cron has a preset shape as that preset', () => {
    expect(toScheduleForm(schedule)).toEqual({
      name: 'Nightly',
      description: 'Every night',
      frequency: ScheduleFrequency.Daily,
      time: '02:00',
      weekday: '1',
      dayOfMonth: '1',
      cron: { ...getEmptyCron(), hour: '2', minute: '0' },
      timezone: 'Europe/Berlin',
      numberOfRuns: 3,
      concurrencyLevel: 4,
    });
  });

  test('opens any other cron as custom with its fields untouched', () => {
    const form = toScheduleForm({ ...schedule, cron: { hour: '*/2', second: '30' } });

    expect(form.frequency).toBe(ScheduleFrequency.Custom);
    expect(form.cron).toEqual({ ...getEmptyCron(), hour: '*/2', second: '30' });
  });

  test('falls back to UTC when the stored timezone is blank', () => {
    expect(toScheduleForm({ ...schedule, timezone: '' }).timezone).toBe('UTC');
  });

  test('uses the given default timezone for a new schedule only', () => {
    expect(toScheduleForm(undefined, 'Europe/Kyiv').timezone).toBe('Europe/Kyiv');
    expect(toScheduleForm(schedule, 'Europe/Kyiv').timezone).toBe('Europe/Berlin');
  });
});

describe('hasCronValue', () => {
  test('is false when every field is blank or whitespace', () => {
    expect(hasCronValue({ ...getEmptyCron(), hour: '  ' })).toBe(false);
  });

  test('is true when any field is set', () => {
    expect(hasCronValue({ ...getEmptyCron(), second: '*/10' })).toBe(true);
  });
});

describe('isScheduleValid', () => {
  test('checks the raw cron for custom', () => {
    const form = { ...toScheduleForm(), frequency: ScheduleFrequency.Custom };

    expect(isScheduleValid(form)).toBe(false);
    expect(isScheduleValid({ ...form, cron: { ...getEmptyCron(), hour: '2' } })).toBe(true);
  });

  test('checks the preset inputs otherwise', () => {
    expect(isScheduleValid(toScheduleForm())).toBe(true);
    expect(isScheduleValid({ ...toScheduleForm(), time: '' })).toBe(false);
  });
});

describe('toScheduleRequest', () => {
  test('trims custom values, drops blank cron fields and converts numbers', () => {
    const form = {
      ...toScheduleForm(),
      frequency: ScheduleFrequency.Custom,
      name: '  Nightly ',
      description: '  ',
      cron: { ...getEmptyCron(), hour: ' 2 ', minute: '0' },
      numberOfRuns: '2',
      concurrencyLevel: '3',
    };

    expect(toScheduleRequest(form)).toEqual({
      name: 'Nightly',
      cron: { hour: '2', minute: '0' },
      timezone: 'UTC',
      runConfig: { numberOfRuns: 2, execution: { concurrencyLevel: 3 } },
    });
  });

  test('builds the cron of a preset and ignores the raw fields', () => {
    const form = {
      ...toScheduleForm(),
      name: 'Weekly',
      frequency: ScheduleFrequency.Weekly,
      weekday: '5',
      time: '08:30',
      cron: { ...getEmptyCron(), second: '1' },
    };

    expect(toScheduleRequest(form).cron).toEqual({ dayOfWeek: 'fri', hour: '8', minute: '30' });
  });

  test('keeps a non-blank description and omits an empty concurrency', () => {
    const form = {
      ...toScheduleForm(schedule),
      concurrencyLevel: '',
    };

    expect(toScheduleRequest(form, schedule.runConfig)).toEqual({
      name: 'Nightly',
      description: 'Every night',
      cron: { hour: '2', minute: '0' },
      timezone: 'Europe/Berlin',
      runConfig: { numberOfRuns: 3, execution: { concurrencyLevel: 4 } },
    });
  });

  test('carries over the loaded run config fields the form does not expose', () => {
    const loaded = {
      numberOfRuns: 3,
      testRunName: 'Nightly run',
      execution: { concurrencyLevel: 4, timeout: 60 },
    };
    const form = { ...toScheduleForm({ ...schedule, runConfig: loaded }), numberOfRuns: 5, concurrencyLevel: 2 };

    expect(toScheduleRequest(form, loaded).runConfig).toEqual({
      numberOfRuns: 5,
      testRunName: 'Nightly run',
      execution: { concurrencyLevel: 2, timeout: 60 },
    });
  });

  test('saving an untouched form sends the loaded run config unchanged', () => {
    expect(toScheduleRequest(toScheduleForm(schedule), schedule.runConfig).runConfig).toEqual(schedule.runConfig);
  });
});
