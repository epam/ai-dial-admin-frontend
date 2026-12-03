'use client';

import { Checkbox } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC, useCallback } from 'react';

import BudgetControl from '@/src/components/Assets/Platform/Keys/BudgetControl';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { KeysI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { DialKeyResource, KeyBudget } from '@/src/models/dial/resource';
import { isKeyBudgetRequired } from '@/src/utils/keys/budget';

interface Props {
  asset: DialKeyResource;
  budgetOptions: KeyBudgetOptions;
  shouldCopyCounters: boolean;
  onChange: (asset: DialKeyResource) => void;
  onChangeShouldCopyCounters: (shouldCopyCounters: boolean) => void;
}

/**
 * The Budget tab of a key: the Policy Assignment that pays for its calls, and — once one is chosen — the choice
 * to carry this period's spend over to it. The checkbox belongs to the next save, not to the key, so it is
 * lifted to the view and never reaches the entity.
 */
const KeyBudgetTab: FC<Props> = ({
  asset,
  budgetOptions,
  shouldCopyCounters,
  onChange,
  onChangeShouldCopyCounters,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  const onChangeBudget = useCallback(
    (budget?: KeyBudget) => {
      onChange({ ...asset, budget });
    },
    [asset, onChange],
  );

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader entity={asset} />
      <div className={classNames('flex flex-col gap-y-8 mt-8', STANDARD_CONTROL_WIDTH)}>
        <BudgetControl
          budget={asset.budget}
          assignments={budgetOptions.assignments}
          isRequired={isKeyBudgetRequired(budgetOptions.mode)}
          isDisabled={isReadOnlyAdmin}
          onChange={onChangeBudget}
        />
        {asset.budget && (
          <Checkbox
            id="key-budget-copy-counters"
            labelProps={{ label: t(KeysI18nKey.CopyCountersLabel) }}
            caption={t(KeysI18nKey.CopyCountersCaption)}
            isSelected={shouldCopyCounters}
            disabled={isReadOnlyAdmin}
            onChange={onChangeShouldCopyCounters}
          />
        )}
      </div>
    </div>
  );
};

export default KeyBudgetTab;
