'use client';

import { ButtonAppearance, NumberInput, PrimaryButton, Select } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';
import { FC, useCallback } from 'react';

import { LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { LimitRow } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import {
  canAddLimit,
  createLimitRow,
  getAvailableWindows,
  getNextWindow,
  isLimitAmountValid,
} from '@/src/utils/policies/limits';

const WINDOW_LABELS: Record<LimitWindow, PolicyAssignmentsI18nKey> = {
  [LimitWindow.Month]: PolicyAssignmentsI18nKey.LimitMonth,
  [LimitWindow.Day]: PolicyAssignmentsI18nKey.LimitDay,
};

const WINDOW_PLACEHOLDERS: Record<LimitWindow, PolicyAssignmentsI18nKey> = {
  [LimitWindow.Month]: PolicyAssignmentsI18nKey.LimitMonthPlaceholder,
  [LimitWindow.Day]: PolicyAssignmentsI18nKey.LimitDayPlaceholder,
};

const WINDOW_SUFFIXES: Record<LimitWindow, PolicyAssignmentsI18nKey> = {
  [LimitWindow.Month]: PolicyAssignmentsI18nKey.LimitMonthSuffix,
  [LimitWindow.Day]: PolicyAssignmentsI18nKey.LimitDaySuffix,
};

interface Props {
  limits: LimitRow[];
  /** Shows an amount error from the start, instead of waiting for the user to enter something. */
  isValidationShown?: boolean;
  /** Locks the rows for an edit the user may not make, on top of the read-only admin lock. */
  isDisabled?: boolean;
  onChange: (limits: LimitRow[]) => void;
}

const toAmount = (value?: number | string): number | undefined =>
  value == null || value === '' ? undefined : Number(value);

/** One row per budget window Core supports; a window can be used by one row only and one row always stays. */
const LimitRows: FC<Props> = ({ limits, isValidationShown = false, isDisabled = false, onChange }) => {
  const t = useI18n();
  const isReadOnly = useIsReadOnlyAdmin() || isDisabled;

  const onChangeRow = useCallback(
    (index: number, patch: Partial<LimitRow>) =>
      onChange(limits.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row))),
    [limits, onChange],
  );

  const onAddLimit = useCallback(() => {
    const window = getNextWindow(limits);
    if (window) onChange([...limits, createLimitRow(window)]);
  }, [limits, onChange]);

  const onRemoveLimit = useCallback(
    (index: number) => onChange(limits.filter((_, rowIndex) => rowIndex !== index)),
    [limits, onChange],
  );

  return (
    <div className="flex flex-col gap-y-3" role="group" aria-label={t(PolicyAssignmentsI18nKey.Limit)}>
      {limits.map((row, index) => {
        const isInvalid = !isLimitAmountValid(row) && (isValidationShown || row.amount != null);
        return (
          <div key={row.window} className="flex flex-row items-start gap-x-2">
            <Select
              id={`limit-window-${index}`}
              className="w-40 shrink-0"
              ariaLabel={t(PolicyAssignmentsI18nKey.LimitWindow)}
              options={getAvailableWindows(limits, row.window).map((window) => ({
                value: window,
                label: t(WINDOW_LABELS[window]),
              }))}
              value={row.window}
              disabled={isReadOnly}
              onChange={(window) => onChangeRow(index, { window: window as LimitWindow })}
            />
            <NumberInput
              id={`limit-amount-${index}`}
              containerClassName="flex-1"
              aria-label={t(PolicyAssignmentsI18nKey.LimitAmount)}
              placeholder={t(WINDOW_PLACEHOLDERS[row.window])}
              value={row.amount}
              min={0}
              disabled={isReadOnly}
              invalid={isInvalid}
              error={isInvalid ? t(PolicyAssignmentsI18nKey.LimitAmountInvalid) : undefined}
              iconAfter={<span className="text-secondary dial-small-text">{t(WINDOW_SUFFIXES[row.window])}</span>}
              onChange={(value) => onChangeRow(index, { amount: toAmount(value) })}
            />
            {!isReadOnly && index > 0 && (
              <RemoveButton aria-label={t(PolicyAssignmentsI18nKey.RemoveLimit)} onClick={() => onRemoveLimit(index)} />
            )}
          </div>
        );
      })}
      {!isReadOnly && canAddLimit(limits) && (
        <div>
          <PrimaryButton
            appearance={ButtonAppearance.Link}
            label={t(PolicyAssignmentsI18nKey.AddLimit)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
            onClick={onAddLimit}
          />
        </div>
      )}
    </div>
  );
};

export default LimitRows;
