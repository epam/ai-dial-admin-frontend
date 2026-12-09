'use client';

import { Select } from '@epam/ai-dial-ui-kit';
import { FC, useMemo } from 'react';

import { NO_HOST } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { BasicI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  /** The budgets of the chosen cost object. */
  budgets: string[];
  /** The chosen budget's name; none means a standalone cap. */
  value?: string;
  isDisabled?: boolean;
  /** The budgets are still being read, so the list may be incomplete. */
  isLoading?: boolean;
  className?: string;
  onChange: (attachedTo?: string) => void;
}

/** Picks the budget a new cap hangs on, or none. The choice is fixed once the cap is created. */
const AttachedToField: FC<Props> = ({ budgets, value, isDisabled, isLoading, className, onChange }) => {
  const t = useI18n();
  const options = useMemo(
    () => [
      { value: NO_HOST, label: t(PolicyAssignmentsI18nKey.AttachedToNone) },
      ...budgets.map((name) => ({ value: name, label: name })),
    ],
    [budgets, t],
  );

  return (
    <Select
      id="attachedTo"
      labelProps={{ label: t(PolicyAssignmentsI18nKey.AttachedTo) }}
      className={className}
      options={options}
      value={value ?? NO_HOST}
      caption={isLoading ? t(BasicI18nKey.Loading) : undefined}
      disabled={isDisabled}
      onChange={(next) => onChange(next === NO_HOST ? undefined : (next as string))}
    />
  );
};

export default AttachedToField;
