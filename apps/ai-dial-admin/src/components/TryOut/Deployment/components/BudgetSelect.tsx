'use client';

import { FC, useCallback, useMemo } from 'react';

import { Select } from '@epam/ai-dial-ui-kit';

import { NO_BUDGET_OPTION_VALUE } from '@/src/components/TryOut/Deployment/constants';
import { TryOutBudgets } from '@/src/components/TryOut/Deployment/models';
import { getBudgetOptions } from '@/src/components/TryOut/Deployment/utils/budget-selection';
import { DeploymentTryOutI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  budgets: TryOutBudgets;
  /** The budget id that will be sent, or `null` for none. */
  selectedId: string | null;
  isDisabled?: boolean;
  onChange: (id: string) => void;
}

/** The budget that pays for a Try out request, sent as `X-DIAL-BUDGET`. */
const BudgetSelect: FC<Props> = ({ budgets, selectedId, isDisabled, onChange }) => {
  const t = useI18n();
  const options = useMemo(() => getBudgetOptions(budgets, t(DeploymentTryOutI18nKey.NoBudget)), [budgets, t]);

  const onChangeBudget = useCallback((value: string | string[]) => onChange(value as string), [onChange]);

  return (
    <Select
      id="deployment-try-out-budget"
      labelProps={{ label: t(DeploymentTryOutI18nKey.Budget) }}
      caption={t(DeploymentTryOutI18nKey.BudgetCaption)}
      options={options}
      value={selectedId ?? NO_BUDGET_OPTION_VALUE}
      disabled={isDisabled}
      onChange={onChangeBudget}
    />
  );
};

export default BudgetSelect;
