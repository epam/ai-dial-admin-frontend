'use client';

import { Input, Select, SelectOption } from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useMemo } from 'react';

import { NO_BUDGET_VALUE } from '@/src/components/Assets/Platform/Keys/constants';
import { KeysI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOption } from '@/src/models/dial/key-budget';
import { KeyBudget } from '@/src/models/dial/resource';
import { findKeyBudgetOption, toKeyBudget } from '@/src/utils/keys/budget';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';

interface Props {
  budget?: KeyBudget;
  assignments: KeyBudgetOption[];
  isRequired: boolean;
  isDisabled?: boolean;
  onChange: (budget?: KeyBudget) => void;
}

/**
 * Picks the Policy Assignment that pays for a key. A project assignment fixes the cost object, so it is shown
 * read-only; a global one has none, so the user types it. A stored policy no listed assignment owns stays
 * selectable as it is, so opening a key never rewrites its budget.
 */
const BudgetControl: FC<Props> = ({ budget, assignments, isRequired, isDisabled, onChange }) => {
  const t = useI18n();

  const selected = findKeyBudgetOption(assignments, budget);
  const isCostObjectEditable = !!selected && !selected.costObject && !isDisabled;
  const hasInvalidCostObject = !!budget?.costObject && !isPolicyPathElementValid(budget.costObject);

  const options = useMemo<SelectOption[]>(() => {
    const items: SelectOption[] = assignments.map((option) => ({ value: option.policy, label: option.policy }));
    if (budget && !selected) {
      items.unshift({ value: budget.policy, label: budget.policy });
    }
    if (!isRequired && items.length > 0) {
      items.unshift({ value: NO_BUDGET_VALUE, label: t(KeysI18nKey.BudgetNone) });
    }
    return items;
  }, [assignments, budget, selected, isRequired, t]);

  const onChangePolicy = useCallback(
    (next: string | string[]) => {
      const value = Array.isArray(next) ? next[0] : next;
      if (value === NO_BUDGET_VALUE) {
        onChange(undefined);
        return;
      }
      const option = assignments.find((item) => item.policy === value);
      if (option) {
        const isTypedCostObjectKept = !!selected && !selected.costObject;
        onChange(toKeyBudget(option, isTypedCostObjectKept ? budget?.costObject : ''));
      }
    },
    [assignments, budget?.costObject, onChange, selected],
  );

  const onChangeCostObject = useCallback(
    (costObject?: string) => {
      if (budget) {
        onChange({ ...budget, costObject: costObject ?? '' });
      }
    },
    [budget, onChange],
  );

  return (
    <div className="flex flex-col gap-y-8">
      <Select
        id="key-budget-policy"
        labelProps={{ label: t(KeysI18nKey.BudgetPolicyLabel), required: isRequired }}
        caption={t(KeysI18nKey.BudgetDescription)}
        placeholder={t(KeysI18nKey.BudgetPolicyPlaceholder)}
        emptyStateTitle={t(KeysI18nKey.BudgetNoAssignments)}
        options={options}
        value={budget?.policy ?? (options.some((o) => o.value === NO_BUDGET_VALUE) ? NO_BUDGET_VALUE : undefined)}
        searchable
        disabled={isDisabled}
        onChange={onChangePolicy}
      />
      {budget && (
        <Input
          id="key-budget-cost-object"
          labelProps={{ label: t(PolicyAssignmentsI18nKey.CostObject), required: isCostObjectEditable }}
          placeholder={t(PolicyAssignmentsI18nKey.CostObjectPlaceholder)}
          value={budget.costObject}
          invalid={hasInvalidCostObject}
          error={hasInvalidCostObject ? t(PolicyAssignmentsI18nKey.InvalidPathElement) : undefined}
          disabled={!isCostObjectEditable}
          onChange={onChangeCostObject}
        />
      )}
    </div>
  );
};

export default BudgetControl;
