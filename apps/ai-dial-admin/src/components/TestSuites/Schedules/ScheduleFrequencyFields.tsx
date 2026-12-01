'use client';

import { FC, useCallback } from 'react';

import { Calendar, CalendarMode, CalendarValue, Select } from '@epam/ai-dial-ui-kit';

import { DAYS_IN_MONTH } from '@/src/components/TestSuites/Schedules/constants';
import { SchedulePreset, ScheduleFrequency } from '@/src/components/TestSuites/Schedules/models';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  preset: SchedulePreset;
  /** The zone the time is read in; shown next to the time, not editable. */
  timezone: string;
  onChange: (patch: Partial<SchedulePreset>) => void;
}

const dayOptions = DAYS_IN_MONTH.map((day) => ({ value: day, label: day }));

/** The inputs of a preset frequency: the day it needs (date, weekday or day of month) and the time. */
const ScheduleFrequencyFields: FC<Props> = ({ preset, timezone, onChange }) => {
  const t = useI18n();

  const onChangeDate = useCallback(
    (value: CalendarValue) => onChange({ date: value instanceof Date ? value : undefined }),
    [onChange],
  );
  const onChangeWeekday = useCallback(
    (value: CalendarValue) => typeof value === 'string' && onChange({ weekday: value }),
    [onChange],
  );
  const onChangeTime = useCallback(
    (value: CalendarValue) => onChange({ time: typeof value === 'string' ? value : '' }),
    [onChange],
  );

  const isHourly = preset.frequency === ScheduleFrequency.Hourly;

  return (
    <div className="flex flex-col gap-4">
      {preset.frequency === ScheduleFrequency.OneTime && (
        <Calendar
          id="scheduleDate"
          mode={CalendarMode.Date}
          value={preset.date}
          onChange={onChangeDate}
          labelProps={{ label: t(SchedulesI18nKey.Date), required: true }}
        />
      )}
      {preset.frequency === ScheduleFrequency.Weekly && (
        <Calendar
          id="scheduleWeekday"
          mode={CalendarMode.Weekday}
          value={preset.weekday}
          onChange={onChangeWeekday}
          labelProps={{ label: t(SchedulesI18nKey.Weekday), required: true }}
        />
      )}
      {preset.frequency === ScheduleFrequency.Monthly && (
        <Select
          id="scheduleDayOfMonth"
          labelProps={{ label: t(SchedulesI18nKey.DayOfMonth), required: true }}
          options={dayOptions}
          value={preset.dayOfMonth}
          onChange={(value) => onChange({ dayOfMonth: value as string })}
        />
      )}
      <Calendar
        id="scheduleTime"
        mode={CalendarMode.Time}
        value={preset.time}
        onChange={onChangeTime}
        labelProps={{
          label: t(SchedulesI18nKey.Time),
          required: true,
          caption: isHourly ? `${t(SchedulesI18nKey.HourlyTimeHint)} (${timezone})` : timezone,
        }}
      />
    </div>
  );
};

export default ScheduleFrequencyFields;
