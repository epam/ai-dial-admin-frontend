'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { CaptionText, Input, Popup, PopupSize, Select, Textarea } from '@epam/ai-dial-ui-kit';

import { getTestSuiteRunConfig } from '@/src/app/[lang]/test-suites/actions';
import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import NumberStepper from '@/src/components/Common/NumberStepper/NumberStepper';
import {
  CRON_FIELD_MAX_LENGTH,
  CRON_FIELDS,
  DESCRIPTION_MAX_LENGTH,
  NAME_MAX_LENGTH,
} from '@/src/components/TestSuites/Schedules/constants';
import ScheduleFrequencyFields from '@/src/components/TestSuites/Schedules/ScheduleFrequencyFields';
import { ScheduleFormValues, ScheduleFrequency, SchedulePreset } from '@/src/components/TestSuites/Schedules/models';
import {
  getEmptyCron,
  isScheduleValid,
  toScheduleForm,
  toScheduleRequest,
} from '@/src/components/TestSuites/Schedules/utils/schedule-form';
import { cronFromPreset } from '@/src/components/TestSuites/Schedules/utils/schedule-preset';
import { getViewerTimezone } from '@/src/components/TestSuites/Schedules/utils/timezones';
import { MIN_CONCURRENCY, MIN_RUNS } from '@/src/components/TestSuites/Runs/constants';
import { ButtonsI18nKey, SchedulesI18nKey, TestSuitesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { TestSuiteRunConfig } from '@/src/models/evaluation/run';
import { ScheduleCron, TestSuiteScheduleDetail, TestSuiteScheduleRequest } from '@/src/models/evaluation/schedule';

interface Props {
  /** The schedule being edited, as loaded from the single-schedule read; absent when creating. */
  schedule?: TestSuiteScheduleDetail;
  onClose: () => void;
  /** Resolves true when the schedule was saved, so the modal knows to close. */
  onSubmit: (body: TestSuiteScheduleRequest) => Promise<boolean>;
}

const CRON_LABEL_KEYS: Record<keyof ScheduleCron, SchedulesI18nKey> = {
  year: SchedulesI18nKey.CronYear,
  month: SchedulesI18nKey.CronMonth,
  day: SchedulesI18nKey.CronDay,
  week: SchedulesI18nKey.CronWeek,
  dayOfWeek: SchedulesI18nKey.CronDayOfWeek,
  hour: SchedulesI18nKey.CronHour,
  minute: SchedulesI18nKey.CronMinute,
  second: SchedulesI18nKey.CronSecond,
};

const FREQUENCY_LABEL_KEYS: Record<ScheduleFrequency, SchedulesI18nKey> = {
  [ScheduleFrequency.OneTime]: SchedulesI18nKey.FrequencyOneTime,
  [ScheduleFrequency.Hourly]: SchedulesI18nKey.FrequencyHourly,
  [ScheduleFrequency.Daily]: SchedulesI18nKey.FrequencyDaily,
  [ScheduleFrequency.Weekly]: SchedulesI18nKey.FrequencyWeekly,
  [ScheduleFrequency.Monthly]: SchedulesI18nKey.FrequencyMonthly,
  [ScheduleFrequency.Custom]: SchedulesI18nKey.FrequencyCustom,
};

const FREQUENCIES = Object.keys(FREQUENCY_LABEL_KEYS) as ScheduleFrequency[];
const CRON_FIELDS_HINT_ID = 'scheduleCron-hint';

const ScheduleModal: FC<Props> = ({ schedule, onClose, onSubmit }) => {
  const t = useI18n();

  const [form, setForm] = useState<ScheduleFormValues>(() => toScheduleForm(schedule, getViewerTimezone()));
  const [maxConcurrencyLevel, setMaxConcurrencyLevel] = useState<number | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    getTestSuiteRunConfig()
      .then((res) => {
        const max = (res?.response as TestSuiteRunConfig | undefined)?.maxConcurrencyLevel;
        setMaxConcurrencyLevel(typeof max === 'number' && max >= MIN_CONCURRENCY ? max : undefined);
      })
      .catch(() => setMaxConcurrencyLevel(undefined));
  }, []);

  const onChangeField = useCallback(
    <K extends keyof ScheduleFormValues>(field: K, value: ScheduleFormValues[K]) =>
      setForm((prev) => ({ ...prev, [field]: value })),
    [],
  );

  const onChangeCron = useCallback(
    (field: keyof ScheduleCron, value?: string) =>
      setForm((prev) => ({ ...prev, cron: { ...prev.cron, [field]: value ?? '' } })),
    [],
  );

  const onChangePreset = useCallback(
    (patch: Partial<SchedulePreset>) => setForm((prev) => ({ ...prev, ...patch })),
    [],
  );

  /** Leaving a preset for Custom seeds the raw fields with what the preset stood for, so nothing typed is lost. */
  const onChangeFrequency = useCallback((frequency: ScheduleFrequency) => {
    setForm((prev) => {
      const isSeedingCustom = frequency === ScheduleFrequency.Custom && prev.frequency !== ScheduleFrequency.Custom;
      return {
        ...prev,
        frequency,
        ...(isSeedingCustom && { cron: { ...getEmptyCron(), ...cronFromPreset(prev) } }),
      };
    });
  }, []);

  const frequencyOptions = useMemo(
    () => FREQUENCIES.map((frequency) => ({ value: frequency, label: t(FREQUENCY_LABEL_KEYS[frequency]) })),
    [t],
  );
  const isCustom = form.frequency === ScheduleFrequency.Custom;

  const isConcurrencyAboveMax =
    maxConcurrencyLevel != null &&
    form.concurrencyLevel != null &&
    form.concurrencyLevel !== '' &&
    +form.concurrencyLevel > maxConcurrencyLevel;
  const isConcurrencyInvalid =
    !form.concurrencyLevel || +form.concurrencyLevel < MIN_CONCURRENCY || isConcurrencyAboveMax;
  const isRunsInvalid = !form.numberOfRuns || +form.numberOfRuns < MIN_RUNS;
  const isSubmitDisabled =
    isSubmitting || !form.name.trim() || !isScheduleValid(form) || isRunsInvalid || isConcurrencyInvalid;

  const concurrencyCaption =
    maxConcurrencyLevel != null
      ? t(TestSuitesI18nKey.ParallelTestCasesMaximum, { max: maxConcurrencyLevel })
      : undefined;
  const concurrencyError = isConcurrencyAboveMax
    ? t(TestSuitesI18nKey.ParallelTestCasesAboveMaximum, { max: maxConcurrencyLevel })
    : undefined;

  const onSubmitSchedule = useCallback(async () => {
    if (isSubmittingRef.current) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const isSaved = await onSubmit(toScheduleRequest(form, schedule?.runConfig));
      if (isSaved) {
        onClose();
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [form, schedule, onSubmit, onClose]);

  return (
    <Popup
      onClose={onClose}
      header={t(schedule ? SchedulesI18nKey.EditSchedule : SchedulesI18nKey.CreateSchedule)}
      portalId="ScheduleModal"
      open={true}
      size={PopupSize.Md}
      mainButtons={getFormPopupButtons({
        cancelLabel: t(ButtonsI18nKey.Cancel),
        submitLabel: t(schedule ? ButtonsI18nKey.Save : ButtonsI18nKey.Create),
        isSubmitDisabled,
        onCancel: onClose,
        onSubmit: onSubmitSchedule,
      })}
    >
      <div className="flex flex-col gap-6 p-6">
        <Input
          id="scheduleName"
          labelProps={{ label: t(SchedulesI18nKey.ScheduleName), required: true }}
          value={form.name}
          maxLength={NAME_MAX_LENGTH}
          onChange={(value) => onChangeField('name', value ?? '')}
        />
        <Textarea
          id="scheduleDescription"
          labelProps={{ label: t(SchedulesI18nKey.ScheduleDescription) }}
          value={form.description}
          maxLength={DESCRIPTION_MAX_LENGTH}
          rows={2}
          onChange={(value) => onChangeField('description', (value as string | undefined) ?? '')}
        />
        <Select
          id="scheduleFrequency"
          labelProps={{ label: t(SchedulesI18nKey.Frequency), required: true }}
          options={frequencyOptions}
          value={form.frequency}
          onChange={(value) => onChangeFrequency(value as ScheduleFrequency)}
        />
        {isCustom ? (
          <fieldset className="flex flex-col gap-3" aria-describedby={CRON_FIELDS_HINT_ID}>
            <legend className="dial-small-semi-text mb-1">{t(SchedulesI18nKey.CronFields)}</legend>
            <CaptionText id={CRON_FIELDS_HINT_ID} text={`${t(SchedulesI18nKey.CronFieldsHint)} (${form.timezone})`} />
            <div className="grid grid-cols-2 gap-4">
              {CRON_FIELDS.map((field) => (
                <Input
                  key={field}
                  id={`scheduleCron-${field}`}
                  labelProps={{ label: t(CRON_LABEL_KEYS[field]) }}
                  value={form.cron[field]}
                  maxLength={CRON_FIELD_MAX_LENGTH}
                  onChange={(value) => onChangeCron(field, value)}
                />
              ))}
            </div>
          </fieldset>
        ) : (
          <ScheduleFrequencyFields preset={form} timezone={form.timezone} onChange={onChangePreset} />
        )}
        <NumberStepper
          id="scheduleNumberOfRuns"
          label={t(TestSuitesI18nKey.NumberOfRuns)}
          value={form.numberOfRuns}
          onChange={(value) => onChangeField('numberOfRuns', value)}
          min={MIN_RUNS}
          decreaseAriaLabel={t(TestSuitesI18nKey.DecreaseRuns)}
          increaseAriaLabel={t(TestSuitesI18nKey.IncreaseRuns)}
        />
        <NumberStepper
          id="scheduleConcurrencyLevel"
          label={t(TestSuitesI18nKey.NumberOfParallelTestCases)}
          value={form.concurrencyLevel}
          onChange={(value) => onChangeField('concurrencyLevel', value)}
          min={MIN_CONCURRENCY}
          max={maxConcurrencyLevel}
          caption={concurrencyCaption}
          error={concurrencyError}
          decreaseAriaLabel={t(TestSuitesI18nKey.DecreaseParallelTestCases)}
          increaseAriaLabel={t(TestSuitesI18nKey.IncreaseParallelTestCases)}
        />
      </div>
    </Popup>
  );
};

export default ScheduleModal;
