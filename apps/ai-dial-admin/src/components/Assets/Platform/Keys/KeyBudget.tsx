'use client';

import { Checkbox } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

import KeyBudgetControl from '@/src/components/Assets/Platform/Keys/KeyBudgetControl';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { KeysI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOptions, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { isKeyBudgetRequired, isPerModel } from '@/src/utils/keys/budget';

interface Props {
  asset: DialKeyResource;
  /** The policy the key owns, edited here; undefined while spending is not limited. */
  policy?: KeyPolicyDraft;
  budgetOptions: KeyBudgetOptions;
  shouldCopyCounters: boolean;
  onChangePolicy: (policy?: KeyPolicyDraft) => void;
  onChangeShouldCopyCounters: (shouldCopyCounters: boolean) => void;
}

/**
 * The Budget tab of a key: the policy that pays for its calls, whose fields are edited here, and — while there is
 * one — the choice to carry this period's spend over to it. The checkbox belongs to the next save, not to the key,
 * so it is lifted to the view and never reaches the entity. Core refuses the copy for a budget kept per model.
 */
const KeyBudgetTab: FC<Props> = ({
  asset,
  policy,
  budgetOptions,
  shouldCopyCounters,
  onChangePolicy,
  onChangeShouldCopyCounters,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isCopyBlockedByPerModel = !!policy && isPerModel(policy);

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader entity={asset} />
      <div className={classNames('detail-body flex flex-col gap-y-8 mt-8', STANDARD_CONTROL_WIDTH)}>
        <KeyBudgetControl
          draft={policy}
          keyName={asset.name ?? asset._metadata?.name ?? ''}
          isRequired={isKeyBudgetRequired(budgetOptions.mode)}
          isDisabled={isReadOnlyAdmin}
          onChange={onChangePolicy}
        />
        {policy && (
          <Checkbox
            id="key-budget-copy-counters"
            labelProps={{ label: t(KeysI18nKey.CopyCountersLabel) }}
            caption={t(
              isCopyBlockedByPerModel ? KeysI18nKey.CopyCountersPerModelCaption : KeysI18nKey.CopyCountersCaption,
            )}
            isSelected={shouldCopyCounters && !isCopyBlockedByPerModel}
            disabled={isReadOnlyAdmin || isCopyBlockedByPerModel}
            onChange={onChangeShouldCopyCounters}
          />
        )}
      </div>
    </div>
  );
};

export default KeyBudgetTab;
