'use client';

import { FC, useCallback, useId, useMemo } from 'react';

import { ErrorText, Input, LiveRegionPoliteness, Select, SelectOption, Switch } from '@epam/ai-dial-ui-kit';

import { SystemPropertiesI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { SpendingLimitMode, SpendingLimits as SpendingLimitsModel } from '@/src/models/system-properties';
import { DEFAULT_SPENDING_LIMITS, SPENDING_LIMIT_MODE_I18N_KEYS } from './constants';
import { isDefaultCostObjectValid } from './utils/spending-limits';

interface Props {
  spendingLimits?: SpendingLimitsModel;
  onChangeSpendingLimits: (spendingLimits: SpendingLimitsModel) => void;
}

const SpendingLimits: FC<Props> = ({ spendingLimits, onChangeSpendingLimits }) => {
  const t = useI18n();
  const costObjectErrorId = useId();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  // An absent field displays Core's default but stays absent in the page state, so the page never goes falsely
  // dirty; the first edit to any control writes all four values. Spread last, so a field this tab does not
  // model survives the edit.
  const effectiveSpendingLimits = useMemo(() => ({ ...DEFAULT_SPENDING_LIMITS, ...spendingLimits }), [spendingLimits]);
  const { mode, defaultCostObject, autoBudgetSelection, budgetMandatory } = effectiveSpendingLimits;

  const modeOptions = useMemo<SelectOption[]>(
    () =>
      Object.values(SpendingLimitMode).map((value) => ({
        value,
        label: t(SPENDING_LIMIT_MODE_I18N_KEYS[value].label),
      })),
    [t],
  );

  const isCostObjectInvalid = !isDefaultCostObjectValid(defaultCostObject);

  const onModeChange = useCallback(
    (value: string | string[]) => {
      onChangeSpendingLimits({ ...effectiveSpendingLimits, mode: value as SpendingLimitMode });
    },
    [effectiveSpendingLimits, onChangeSpendingLimits],
  );

  const onDefaultCostObjectChange = useCallback(
    (value?: string) => {
      onChangeSpendingLimits({ ...effectiveSpendingLimits, defaultCostObject: value ?? '' });
    },
    [effectiveSpendingLimits, onChangeSpendingLimits],
  );

  const onAutoBudgetSelectionChange = useCallback(
    (isOn: boolean) => {
      onChangeSpendingLimits({ ...effectiveSpendingLimits, autoBudgetSelection: isOn });
    },
    [effectiveSpendingLimits, onChangeSpendingLimits],
  );

  const onBudgetMandatoryChange = useCallback(
    (isOn: boolean) => {
      onChangeSpendingLimits({ ...effectiveSpendingLimits, budgetMandatory: isOn });
    },
    [effectiveSpendingLimits, onChangeSpendingLimits],
  );

  return (
    <div className="h-full flex flex-col pt-3">
      <div className="flex items-center mb-4 h-10">
        <h1>{t(TabsI18nKey.SpendingLimits)}</h1>
      </div>
      <p className="dial-small-text text-secondary mb-4 max-w-[560px]">
        {t(SystemPropertiesI18nKey.SpendingLimitsDescription)}
      </p>
      <div className="flex flex-col gap-4 max-w-[420px]">
        <div className="flex flex-col gap-2">
          <Select
            id="spending-limits-mode"
            labelProps={{ label: t(SystemPropertiesI18nKey.SpendingLimitModeLabel) }}
            options={modeOptions}
            value={mode}
            disabled={isReadOnlyAdmin}
            onChange={onModeChange}
            caption={t(SPENDING_LIMIT_MODE_I18N_KEYS[mode].hint)}
            error={mode === SpendingLimitMode.Enforce ? t(SystemPropertiesI18nKey.SpendingLimitEnforceWarning) : ''}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Input
            id="spending-limits-default-cost-object"
            labelProps={{ label: t(SystemPropertiesI18nKey.DefaultCostObjectLabel) }}
            value={defaultCostObject}
            invalid={isCostObjectInvalid}
            disabled={isReadOnlyAdmin}
            aria-describedby={isCostObjectInvalid ? costObjectErrorId : undefined}
            onChange={onDefaultCostObjectChange}
          />
          <ErrorText
            id={costObjectErrorId}
            text={isCostObjectInvalid ? t(SystemPropertiesI18nKey.DefaultCostObjectInvalid) : undefined}
            announce={LiveRegionPoliteness.Assertive}
          />
        </div>
        <Switch
          id="spending-limits-auto-budget-selection"
          labelProps={{ label: t(SystemPropertiesI18nKey.AutoBudgetSelectionLabel) }}
          caption={t(SystemPropertiesI18nKey.AutoBudgetSelectionCaption)}
          isOn={autoBudgetSelection}
          disabled={isReadOnlyAdmin}
          onChange={onAutoBudgetSelectionChange}
        />
        <Switch
          id="spending-limits-budget-mandatory"
          labelProps={{ label: t(SystemPropertiesI18nKey.BudgetMandatoryLabel) }}
          caption={t(SystemPropertiesI18nKey.BudgetMandatoryCaption)}
          isOn={budgetMandatory}
          disabled={isReadOnlyAdmin}
          onChange={onBudgetMandatoryChange}
        />
      </div>
    </div>
  );
};

export default SpendingLimits;
