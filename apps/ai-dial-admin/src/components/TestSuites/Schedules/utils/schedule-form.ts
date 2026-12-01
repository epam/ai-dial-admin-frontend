import { CRON_FIELDS, DEFAULT_TIMEZONE } from '@/src/components/TestSuites/Schedules/constants';
import { ScheduleFormValues, ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import {
  cronFromPreset,
  detectPreset,
  getDefaultPreset,
  isPresetValid,
} from '@/src/components/TestSuites/Schedules/utils/schedule-preset';
import {
  ScheduleCron,
  ScheduleRunConfig,
  TestSuiteScheduleDetail,
  TestSuiteScheduleRequest,
} from '@/src/models/evaluation/schedule';

export const getEmptyCron = (): Required<ScheduleCron> => ({
  year: '',
  month: '',
  day: '',
  week: '',
  dayOfWeek: '',
  hour: '',
  minute: '',
  second: '',
});

/**
 * Prefills the modal from a schedule, or gives the defaults for a new one, which uses `defaultTimezone`. A stored
 * cron opens as a preset only when it has exactly a preset's shape; every other one opens as `Custom` with its
 * fields as they were saved.
 */
export const toScheduleForm = (
  schedule?: TestSuiteScheduleDetail,
  defaultTimezone = DEFAULT_TIMEZONE,
): ScheduleFormValues => {
  const preset = schedule ? detectPreset(schedule.cron) : null;
  const frequency = schedule && !preset ? ScheduleFrequency.Custom : undefined;

  return {
    name: schedule?.name ?? '',
    description: schedule?.description ?? '',
    ...getDefaultPreset(),
    ...preset,
    ...(frequency && { frequency }),
    cron: { ...getEmptyCron(), ...schedule?.cron },
    timezone: schedule?.timezone || defaultTimezone,
    numberOfRuns: schedule?.runConfig.numberOfRuns ?? 1,
    concurrencyLevel: schedule?.runConfig.execution?.concurrencyLevel ?? 1,
  };
};

export const hasCronValue = (cron: ScheduleCron): boolean => CRON_FIELDS.some((field) => !!cron[field]?.trim());

/** Whether the schedule part of the form can be sent: the raw cron for `Custom`, the preset's inputs otherwise. */
export const isScheduleValid = (form: ScheduleFormValues): boolean =>
  form.frequency === ScheduleFrequency.Custom ? hasCronValue(form.cron) : isPresetValid(form);

/** Trims cron values and leaves blank ones out, so the request carries only what the user set. */
const getRequestCron = (form: ScheduleFormValues): ScheduleCron => {
  if (form.frequency !== ScheduleFrequency.Custom) {
    return cronFromPreset(form);
  }
  const cron: ScheduleCron = {};
  CRON_FIELDS.forEach((field) => {
    const value = form.cron[field]?.trim();
    if (value) {
      cron[field] = value;
    }
  });
  return cron;
};

/**
 * `loadedRunConfig` is the run configuration the schedule was loaded with. The edit replaces the whole schedule, so
 * whatever the form does not expose (`testRunName`, other execution fields) is carried over rather than dropped.
 */
export const toScheduleRequest = (
  form: ScheduleFormValues,
  loadedRunConfig?: ScheduleRunConfig,
): TestSuiteScheduleRequest => {
  const description = form.description.trim();
  const concurrencyLevel = form.concurrencyLevel === '' ? undefined : form.concurrencyLevel;
  const { execution: loadedExecution, ...loadedRest } = loadedRunConfig ?? {};
  const execution = {
    ...loadedExecution,
    ...(concurrencyLevel != null && { concurrencyLevel: Number(concurrencyLevel) }),
  };

  return {
    name: form.name.trim(),
    ...(description && { description }),
    cron: getRequestCron(form),
    timezone: form.timezone || DEFAULT_TIMEZONE,
    runConfig: {
      ...loadedRest,
      numberOfRuns: Number(form.numberOfRuns),
      ...(Object.keys(execution).length > 0 && { execution }),
    },
  };
};
