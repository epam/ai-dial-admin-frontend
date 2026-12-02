import { ElementSize, GhostIconButton } from '@epam/ai-dial-ui-kit';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { FC, useCallback, useState } from 'react';
import ReactDatePicker from 'react-datepicker';

import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { ButtonsI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { TimeRange } from '@/src/models/time-range';

import { RangeFsmState, differenceInCalendarDays, hydrate, reduce, toCommit, toDisplayRange } from './range-fsm';

// @ts-ignore
import 'react-datepicker/dist/react-datepicker.css';

interface Props {
  value: TimeRange | null;
  onChange: (range: TimeRange | null) => void;
  maxDays?: number;
  formatWeekDay?: (dayName: string) => string;
}

const monthLabel = (date: Date) => date.toLocaleString(undefined, { month: 'long', year: 'numeric' });

const RangePicker: FC<Props> = ({ value, onChange, maxDays, formatWeekDay }) => {
  const t = useI18n();
  const [state, setState] = useState<RangeFsmState>(() => hydrate(value));

  const handleDayClick = useCallback(
    (day: Date | null) => {
      if (!day) return;
      const next = reduce(state, day, maxDays);
      setState(next);
      onChange(toCommit(next, maxDays));
    },
    [state, maxDays, onChange],
  );

  const display = toDisplayRange(state);
  const selected = display?.start ?? null;
  const startDate = display?.start ?? null;
  const endDate = display?.end ?? null;

  const dayClassName = useCallback(
    (date: Date): string => {
      if (!maxDays || state.kind !== 'single') return '';
      const delta = differenceInCalendarDays(date, state.date);
      return delta > maxDays - 1 ? 'dial-range-picker__day--out-of-reach' : '';
    },
    [state, maxDays],
  );

  return (
    <div className="dial-range-calendar flex flex-col gap-3 p-3">
      {maxDays && (
        <div className="self-start px-2 py-0.5 rounded border border-warning text-primary dial-tiny-text" role="status">
          {t(TelemetryI18nKey.MaxRangeDays, { days: maxDays })}
        </div>
      )}
      <ReactDatePicker
        inline
        selectsRange
        selected={selected}
        startDate={startDate}
        endDate={endDate}
        maxDate={new Date()}
        onChange={() => {}}
        onSelect={handleDayClick}
        calendarStartDay={1}
        shouldCloseOnSelect={false}
        disabledKeyboardNavigation
        dayClassName={dayClassName}
        formatWeekDay={formatWeekDay}
        renderCustomHeader={({ monthDate, decreaseMonth, increaseMonth }) => {
          const now = new Date();
          const isCurrentMonth =
            monthDate.getMonth() === now.getMonth() && monthDate.getFullYear() === now.getFullYear();
          return (
            <div className="flex items-center justify-between px-2">
              <GhostIconButton
                size={ElementSize.Small}
                icon={<IconChevronLeft {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
                aria-label={t(ButtonsI18nKey.PreviousMonth)}
                onClick={decreaseMonth}
              />
              <span className="text-primary">{monthLabel(monthDate)}</span>
              {isCurrentMonth ? (
                <span className="w-6" />
              ) : (
                <GhostIconButton
                  size={ElementSize.Small}
                  icon={<IconChevronRight {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
                  aria-label={t(ButtonsI18nKey.NextMonth)}
                  onClick={increaseMonth}
                />
              )}
            </div>
          );
        }}
      />
    </div>
  );
};

export default RangePicker;
