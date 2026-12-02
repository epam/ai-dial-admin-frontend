import {
  DIAL_ICON_SIZE,
  DIAL_KIT_ICON_STROKE,
  Dropdown,
  OutlinedButton,
  PrimaryButton,
  ElementSize,
} from '@epam/ai-dial-ui-kit';
import { IconChevronDown } from '@tabler/icons-react';
import { FC, useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';

import { DROPDOWN_ROW_CLASS, DROPDOWN_SURFACE_CLASS } from '@/src/components/Common/Dropdown/constants';
import RangePicker from '@/src/components/Common/RangePicker/RangePicker';
import { MS_PER_DAY, TimeFilterOption, getTimePeriodOptionsByMaxMs } from '@/src/constants/global-time-filter';
import { ButtonsI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { TimeRange } from '@/src/models/time-range';
import { getTimeRangeById } from '@/src/utils/time-filter/get-time-range-id';
import { formatDate } from '@/src/utils/time-filter/period-label';

/**
 * The filter sits next to ui-kit 2.0 `Select`s, so it has to read as one of them.
 *
 * The trigger borrows the 2.0 field classes rather than restating their metrics — measured, the two
 * boxes come out identical: 24px tall, 8px radius, 1px border, 12/16 text. It is not a `Select`'s
 * own `Input`, because that field's inner `<input>` is `w-full` and cannot be overridden, which
 * pins the control to a text input's intrinsic width instead of its label's.
 */
const TRIGGER_CLASS = 'dial-kit-input dial-kit-input-small !w-auto gap-x-1 px-2';

const OPTION_CLASS = classNames(
  DROPDOWN_ROW_CLASS,
  'w-full cursor-pointer gap-2 truncate dial-small-text text-primary focus-visible:outline-3 focus-visible:outline-focus',
);
const OPTION_SELECTED_CLASS = 'bg-control-accent-alpha';

/** A 2.0 row truncates its label. */
const LABEL_CLASS = 'min-w-0 flex-1 truncate text-start';

const CHEVRON_PROPS = { size: DIAL_ICON_SIZE.SM, stroke: DIAL_KIT_ICON_STROKE };

type DraftMode = { mode: 'preset'; presetId: string } | { mode: 'custom'; range: TimeRange | null };

interface Props {
  timePeriod: string;
  onTimePeriodChange: (value: string) => void;
  timeRange: TimeRange;
  onTimeRangeChange: (value: TimeRange, isCustom?: boolean) => void;
  timePeriodOptions?: TimeFilterOption[];
  maxRangeMs?: number;
}

const TimeFilter: FC<Props> = ({
  timePeriod,
  onTimePeriodChange,
  timeRange,
  onTimeRangeChange,
  timePeriodOptions,
  maxRangeMs,
}) => {
  const t = useI18n();
  const options = getTimePeriodOptionsByMaxMs(timePeriodOptions, maxRangeMs);
  const maxDays = maxRangeMs != null ? Math.floor(maxRangeMs / MS_PER_DAY) : undefined;
  const [isOpen, setIsOpen] = useState(false);
  const [isCustom, setIsCustom] = useState(false);

  const [draft, setDraft] = useState<DraftMode>({ mode: 'preset', presetId: timePeriod });

  const resetDraft = useCallback(() => {
    setDraft(isCustom ? { mode: 'custom', range: timeRange } : { mode: 'preset', presetId: timePeriod });
  }, [isCustom, timeRange, timePeriod]);

  // Sync draft whenever committed state (props) changes
  useEffect(() => {
    setDraft(isCustom ? { mode: 'custom', range: timeRange } : { mode: 'preset', presetId: timePeriod });
  }, [isCustom, timeRange, timePeriod]);

  const close = useCallback(() => setIsOpen(false), []);

  const handlePresetClick = useCallback(
    (presetId: string) => {
      onTimePeriodChange(presetId);
      onTimeRangeChange(getTimeRangeById(presetId), false);
      setIsCustom(false);
      setDraft({ mode: 'preset', presetId });
      close();
    },
    [onTimePeriodChange, onTimeRangeChange, close],
  );

  const handleCustomClick = useCallback(() => {
    setDraft({ mode: 'custom', range: isCustom ? timeRange : null });
  }, [isCustom, timeRange]);

  const handleRangeChange = useCallback((range: TimeRange | null) => {
    setDraft({ mode: 'custom', range });
  }, []);

  const handleApply = useCallback(() => {
    if (draft.mode !== 'custom' || !draft.range) return;
    onTimeRangeChange(draft.range, true);
    setIsCustom(true);
    close();
  }, [draft, onTimeRangeChange, close]);

  const handleCancel = useCallback(() => {
    resetDraft();
    close();
  }, [resetDraft, close]);

  const showCalendar = draft.mode === 'custom';
  const canApply = draft.mode === 'custom' && draft.range !== null;

  // Trigger label
  const triggerLabel = isCustom
    ? `${formatDate(timeRange.startDate)} - ${formatDate(timeRange.endDate)}`
    : (options.find((o) => o.value === timePeriod)?.label ?? timePeriod);

  const presetList = (
    <ul className="flex min-w-[180px] flex-col">
      {options.map((opt) => (
        <li key={opt.value}>
          <button
            type="button"
            onClick={() => handlePresetClick(opt.value)}
            className={classNames(
              OPTION_CLASS,
              !isCustom && timePeriod === opt.value && !showCalendar && OPTION_SELECTED_CLASS,
            )}
          >
            <span className={LABEL_CLASS}>{opt.label}</span>
          </button>
        </li>
      ))}
      <li aria-hidden className="my-1 border-t border-tertiary" />
      <li>
        <button
          type="button"
          onClick={handleCustomClick}
          className={classNames(OPTION_CLASS, showCalendar && OPTION_SELECTED_CLASS)}
        >
          <span className={LABEL_CLASS}>{t(TelemetryI18nKey.Custom)}</span>
          {draft.mode === 'custom' && draft.range && (
            <span className="shrink-0 text-secondary dial-small-text">
              {formatDate(draft.range.startDate)} - {formatDate(draft.range.endDate)}
            </span>
          )}
        </button>
      </li>
    </ul>
  );

  const calendarPanel = showCalendar && (
    <div className="flex flex-col border-l border-tertiary">
      <RangePicker value={draft.range} onChange={handleRangeChange} maxDays={maxDays} />
      <div className="flex justify-end gap-2 px-3 pb-3 mt-auto">
        <OutlinedButton size={ElementSize.Small} label={t(ButtonsI18nKey.Cancel)} onClick={handleCancel} />
        <PrimaryButton
          size={ElementSize.Small}
          label={t(ButtonsI18nKey.Apply)}
          onClick={handleApply}
          disabled={!canApply}
        />
      </div>
    </div>
  );

  return (
    <Dropdown
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) resetDraft();
      }}
      allowedPlacements={['bottom-start', 'bottom-end']}
      matchReferenceWidth={false}
      listClassName={DROPDOWN_SURFACE_CLASS}
      renderOverlay={() => (
        <div className="flex flex-row items-stretch">
          {presetList}
          {calendarPanel}
        </div>
      )}
    >
      <button
        type="button"
        className={classNames('flex cursor-pointer items-center justify-between text-primary', TRIGGER_CLASS)}
      >
        <span className="min-w-0">
          {t(TelemetryI18nKey.TimePeriod)} {triggerLabel}
        </span>
        <IconChevronDown
          {...CHEVRON_PROPS}
          aria-hidden
          className={classNames('text-secondary transition-transform', isOpen && 'rotate-180')}
        />
      </button>
    </Dropdown>
  );
};

export default TimeFilter;
