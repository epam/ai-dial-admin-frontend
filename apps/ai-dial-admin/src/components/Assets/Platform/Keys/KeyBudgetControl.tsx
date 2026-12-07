'use client';

import { Checkbox, ErrorText, Switch } from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useId, useMemo } from 'react';

import PolicyFields from '@/src/components/Assets/Platform/PolicyAssignments/PolicyFields';
import { KeysI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { createKeyPolicyDraft, getKeyPolicyName, isPerModel, withPerModel } from '@/src/utils/keys/budget';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';

interface Props {
  /** The policy the key owns; undefined while spending is not limited. */
  draft?: KeyPolicyDraft;
  /** The key's name, which names the policy a new budget creates. */
  keyName: string;
  /** Core refuses a key without a budget in this mode, so the switch is on and locked. */
  isRequired: boolean;
  isDisabled?: boolean;
  /** Picks the models in place, for a step that cannot open another popup. */
  isDeploymentsInline?: boolean;
  onChange: (draft?: KeyPolicyDraft) => void;
}

/**
 * The budget of a key: a "Limit spending" switch and, while it is on, the fields of the key's own policy. The key is
 * its own subject, so only the policy's cost object, limits, models and the "per model" choice are offered.
 */
const KeyBudgetControl: FC<Props> = ({
  draft,
  keyName,
  isRequired,
  isDisabled,
  isDeploymentsInline = false,
  onChange,
}) => {
  const t = useI18n();
  const nameErrorId = useId();
  const emptyDraft = useMemo(createKeyPolicyDraft, []);
  // A required budget has its fields from the start, before anything is typed into them.
  const current = draft ?? (isRequired ? emptyDraft : undefined);
  const isNameInvalid = !!current && !isPolicyPathElementValid(getKeyPolicyName(keyName));

  const onToggleLimitSpending = useCallback(
    (isOn: boolean) => onChange(isOn ? createKeyPolicyDraft() : undefined),
    [onChange],
  );

  const onChangePerModel = useCallback(
    (isPerModelOn: boolean) => current && onChange(withPerModel(current, isPerModelOn)),
    [current, onChange],
  );

  return (
    <div className="flex flex-col gap-y-6">
      <Switch
        id="key-limit-spending"
        labelProps={{ label: t(KeysI18nKey.LimitSpendingLabel) }}
        caption={t(isRequired ? KeysI18nKey.LimitSpendingRequiredCaption : KeysI18nKey.LimitSpendingCaption)}
        isOn={!!current}
        disabled={isRequired || isDisabled}
        onChange={onToggleLimitSpending}
      />
      {current && (
        <>
          {isNameInvalid && <ErrorText id={nameErrorId} text={t(KeysI18nKey.PolicyNameInvalid)} />}
          <PolicyFields
            draft={current}
            isDeploymentsInline={isDeploymentsInline}
            isDisabled={isDisabled}
            onChange={onChange}
          />
          <Checkbox
            id="key-budget-per-model"
            labelProps={{ label: t(KeysI18nKey.PerModelLabel) }}
            caption={t(KeysI18nKey.PerModelCaption)}
            isSelected={isPerModel(current)}
            disabled={isDisabled}
            onChange={onChangePerModel}
          />
        </>
      )}
    </div>
  );
};

export default KeyBudgetControl;
