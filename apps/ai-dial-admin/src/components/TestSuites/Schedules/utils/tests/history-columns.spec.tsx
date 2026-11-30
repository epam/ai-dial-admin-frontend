import { describe, expect, test } from 'vitest';

import { SchedulesI18nKey } from '@/src/constants/i18n';
import { ScheduleRun, ScheduleRunStatus } from '@/src/models/evaluation/schedule';
import { getFireRunHref, getScheduleHistoryColumns } from '../history-columns';

const t = (key: string) => key;

const fire = (overrides: Partial<ScheduleRun> = {}): ScheduleRun => ({
  id: 'f1',
  status: ScheduleRunStatus.Success,
  startTime: 1,
  ...overrides,
});

describe('getFireRunHref', () => {
  test('points at the run the fire started', () => {
    expect(getFireRunHref(fire({ testSuiteRunId: 'run-1' }))).toBe('/runs/run-1?id=run-1');
  });

  test('is undefined for a fire without a run or without data', () => {
    expect(getFireRunHref(fire())).toBeUndefined();
    expect(getFireRunHref(undefined)).toBeUndefined();
  });
});

describe('getScheduleHistoryColumns', () => {
  const columns = getScheduleHistoryColumns(t);
  const statusColumn = columns.find((c) => c.colId === 'status');
  const getStatus = (data?: ScheduleRun) =>
    (statusColumn?.valueGetter as (p: { data?: ScheduleRun }) => unknown)({ data });

  test('gives every column a header name', () => {
    expect(columns.map((c) => c.headerName)).toEqual([
      SchedulesI18nKey.ColumnStarted,
      SchedulesI18nKey.ColumnFinished,
      SchedulesI18nKey.ColumnFireStatus,
      SchedulesI18nKey.ColumnRun,
      SchedulesI18nKey.ColumnRunStatus,
    ]);
  });

  test('shows the trigger status as translated text', () => {
    expect(getStatus(fire({ status: ScheduleRunStatus.Missed }))).toBe(SchedulesI18nKey.FireStatusMissed);
    expect(getStatus(fire({ status: ScheduleRunStatus.InProgress }))).toBe(SchedulesI18nKey.FireStatusInProgress);
  });

  test('falls back to the raw status for an unknown value and to undefined without data', () => {
    expect(getStatus(fire({ status: 'weird' as ScheduleRunStatus }))).toBe('weird');
    expect(getStatus(undefined)).toBeUndefined();
  });
});
