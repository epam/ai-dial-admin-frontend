import {
  CRON_WEEKDAYS,
  DEFAULT_DAY_OF_MONTH,
  DEFAULT_TIME,
  DEFAULT_WEEKDAY,
} from '@/src/components/TestSuites/Schedules/constants';
import { SchedulePreset, ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import { ScheduleCron } from '@/src/models/evaluation/schedule';

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;
const NUMBER_PATTERN = /^\d+$/;

interface ParsedTime {
  hour: number;
  minute: number;
}

export const getDefaultPreset = (): SchedulePreset => ({
  frequency: ScheduleFrequency.Daily,
  time: DEFAULT_TIME,
  weekday: DEFAULT_WEEKDAY,
  dayOfMonth: DEFAULT_DAY_OF_MONTH,
});

export const parseTime = (time: string): ParsedTime | null => {
  const match = TIME_PATTERN.exec(time ?? '');
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
};

const formatTime = (hour: number, minute: number): string =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

const getDayOfMonth = (dayOfMonth: string): number | null => {
  const day = Number(dayOfMonth);
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
};

/** Whether the preset has everything its frequency needs; `Custom` is judged on its raw cron fields instead. */
export const isPresetValid = (preset: SchedulePreset): boolean => {
  if (preset.frequency === ScheduleFrequency.Custom) {
    return true;
  }
  if (!parseTime(preset.time)) {
    return false;
  }
  if (preset.frequency === ScheduleFrequency.OneTime) {
    return preset.date != null;
  }
  if (preset.frequency === ScheduleFrequency.Monthly) {
    return getDayOfMonth(preset.dayOfMonth) != null;
  }
  return true;
};

/** The cron a preset stands for; empty when the preset is incomplete or `Custom`. */
export const cronFromPreset = (preset: SchedulePreset): ScheduleCron => {
  const time = parseTime(preset.time);
  if (!time || !isPresetValid(preset)) {
    return {};
  }
  const hour = String(time.hour);
  const minute = String(time.minute);

  switch (preset.frequency) {
    case ScheduleFrequency.Hourly:
      return { minute };
    case ScheduleFrequency.Daily:
      return { hour, minute };
    case ScheduleFrequency.Weekly:
      return { dayOfWeek: CRON_WEEKDAYS[Number(preset.weekday) - 1] ?? CRON_WEEKDAYS[0], hour, minute };
    case ScheduleFrequency.Monthly:
      return { day: String(getDayOfMonth(preset.dayOfMonth)), hour, minute };
    case ScheduleFrequency.OneTime: {
      const date = preset.date as Date;
      return {
        year: String(date.getFullYear()),
        month: String(date.getMonth() + 1),
        day: String(date.getDate()),
        hour,
        minute,
      };
    }
    default:
      return {};
  }
};

const setFields = (cron: ScheduleCron): (keyof ScheduleCron)[] =>
  (Object.keys(cron) as (keyof ScheduleCron)[]).filter((field) => !!cron[field]?.trim());

const isNumber = (value: string | undefined, min: number, max: number): boolean =>
  value != null && NUMBER_PATTERN.test(value) && Number(value) >= min && Number(value) <= max;

/**
 * Reads a stored cron back as a preset, only when it has exactly the shape `cronFromPreset` produces:
 * the same fields and plain numbers (or a weekday name). Anything else — a list, a range, a step, an extra
 * field — is `null` so the schedule opens as `Custom` and nothing the user wrote is rewritten.
 */
export const detectPreset = (cron: ScheduleCron): SchedulePreset | null => {
  const fields = setFields(cron).sort().join(',');
  const { hour, minute, day, year, month, dayOfWeek } = cron;
  const isTimeValid = isNumber(minute, 0, 59) && (fields.includes('hour') ? isNumber(hour, 0, 23) : true);
  if (!isTimeValid) {
    return null;
  }
  const base: SchedulePreset = {
    ...getDefaultPreset(),
    time: formatTime(Number(hour ?? 0), Number(minute)),
  };

  switch (fields) {
    case 'minute':
      return { ...base, frequency: ScheduleFrequency.Hourly };
    case 'hour,minute':
      return { ...base, frequency: ScheduleFrequency.Daily };
    case 'dayOfWeek,hour,minute': {
      const index = CRON_WEEKDAYS.indexOf((dayOfWeek ?? '').toLowerCase());
      return index < 0 ? null : { ...base, frequency: ScheduleFrequency.Weekly, weekday: String(index + 1) };
    }
    case 'day,hour,minute':
      return isNumber(day, 1, 31) ? { ...base, frequency: ScheduleFrequency.Monthly, dayOfMonth: String(day) } : null;
    case 'day,hour,minute,month,year': {
      if (!isNumber(year, 1000, 9999) || !isNumber(month, 1, 12) || !isNumber(day, 1, 31)) {
        return null;
      }
      const date = new Date(Number(year), Number(month) - 1, Number(day));
      const isRealDate = date.getMonth() === Number(month) - 1 && date.getDate() === Number(day);
      return isRealDate ? { ...base, frequency: ScheduleFrequency.OneTime, date } : null;
    }
    default:
      return null;
  }
};
