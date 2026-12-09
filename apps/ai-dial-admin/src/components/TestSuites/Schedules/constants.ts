import { ScheduleCron } from '@/src/models/evaluation/schedule';

export const DEFAULT_TIMEZONE = 'UTC';

export const SCHEDULES_PAGE_SIZE = 100;

export const NAME_MAX_LENGTH = 255;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const CRON_FIELD_MAX_LENGTH = 64;

/** Coarse to fine, the order APScheduler reads them in and the order the modal lays them out. */
export const CRON_FIELDS: (keyof ScheduleCron)[] = [
  'year',
  'month',
  'day',
  'week',
  'dayOfWeek',
  'hour',
  'minute',
  'second',
];

export const DEFAULT_TIME = '09:00';
export const DEFAULT_WEEKDAY = '1';
export const DEFAULT_DAY_OF_MONTH = '1';

/** Index 0 is ISO weekday 1 (Monday); APScheduler reads these names regardless of its own numbering. */
export const CRON_WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAYS_IN_MONTH = Array.from({ length: 31 }, (_, index) => String(index + 1));
