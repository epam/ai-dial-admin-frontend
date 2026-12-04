import { CRON_FIELDS } from '@/src/components/TestSuites/Schedules/constants';
import { ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import { detectPreset } from '@/src/components/TestSuites/Schedules/utils/schedule-preset';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { ScheduleCron } from '@/src/models/evaluation/schedule';

/** Summarizes the set cron fields as `hour=2, minute=0`; an empty cron gives an empty string. */
export const formatCron = (cron?: ScheduleCron): string =>
  CRON_FIELDS.filter((field) => cron?.[field])
    .map((field) => `${field}=${cron?.[field]}`)
    .join(', ');

/** An i18n key and its parameters, for the caller to translate. */
export interface ScheduleSummary {
  key: SchedulesI18nKey;
  params: Record<string, string>;
}

/** 2024-01-01 is a Monday, so ISO weekday `n` is the `n`th of January 2024. */
const getWeekdayName = (isoWeekday: string, locale: string): string =>
  new Date(2024, 0, Number(isoWeekday)).toLocaleDateString(locale, { weekday: 'long' });

/**
 * Says in words when a schedule fires, for a cron with exactly a preset's shape. Anything else (`hour=*\/2`, a
 * second field, a range) has no wording and gives `null`, so the caller shows the raw cron instead.
 */
export const getScheduleSummary = (cron: ScheduleCron | undefined, locale: string): ScheduleSummary | null => {
  const preset = cron ? detectPreset(cron) : null;
  if (!preset) {
    return null;
  }
  const { time, weekday, dayOfMonth, date } = preset;

  switch (preset.frequency) {
    case ScheduleFrequency.Hourly:
      return { key: SchedulesI18nKey.SummaryHourly, params: { minute: time.slice(3) } };
    case ScheduleFrequency.Daily:
      return { key: SchedulesI18nKey.SummaryDaily, params: { time } };
    case ScheduleFrequency.Weekly:
      return { key: SchedulesI18nKey.SummaryWeekly, params: { day: getWeekdayName(weekday, locale), time } };
    case ScheduleFrequency.Monthly:
      return { key: SchedulesI18nKey.SummaryMonthly, params: { day: dayOfMonth, time } };
    case ScheduleFrequency.OneTime:
      return {
        key: SchedulesI18nKey.SummaryOneTime,
        params: { date: date ? date.toLocaleDateString(locale, { dateStyle: 'medium' }) : '', time },
      };
    default:
      return null;
  }
};
