import { ScheduleCron } from '@/src/models/evaluation/schedule';

/** How often a schedule fires. Every value but `Custom` is a preset that the cron is built from. */
export enum ScheduleFrequency {
  OneTime = 'oneTime',
  Hourly = 'hourly',
  Daily = 'daily',
  Weekly = 'weekly',
  Monthly = 'monthly',
  Custom = 'custom',
}

/** What a preset needs besides the frequency; the cron of a `Custom` schedule is typed in `ScheduleFormValues.cron`. */
export interface SchedulePreset {
  frequency: ScheduleFrequency;
  /** `HH:mm`; an hourly preset only uses its minutes. */
  time: string;
  /** One-time only. Only its local year, month and day are used. */
  date?: Date;
  /** Weekly only: ISO weekday, `1` (Monday) to `7` (Sunday). */
  weekday: string;
  /** Monthly only: day of the month, `1` to `31`. */
  dayOfMonth: string;
}

/** Modal state: every field is a string the user is typing, converted by `toScheduleRequest` on submit. */
export interface ScheduleFormValues extends SchedulePreset {
  name: string;
  description: string;
  cron: Required<ScheduleCron>;
  timezone: string;
  numberOfRuns: string | number | undefined;
  concurrencyLevel: string | number | undefined;
}
