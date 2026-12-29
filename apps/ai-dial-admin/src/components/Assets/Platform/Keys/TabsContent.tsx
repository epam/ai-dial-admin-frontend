'use client';

import { FC } from 'react';

import { KeyBudgetOptions, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialRole } from '@/src/models/dial/role';
import { DialKeyResource } from '@/src/models/dial/resource';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import KeyBudgetTab from './KeyBudget';
import KeyRoles from './KeyRoles';
import KeyAssetProperties from './Properties';

interface Props {
  discardKey?: number;
  activeTab: EntityViewTab;
  selectedKey: DialKeyResource;
  originalKey: DialKeyResource;
  roles: DialRole[];
  budgetOptions: KeyBudgetOptions;
  policy?: KeyPolicyDraft;
  shouldCopyCounters: boolean;
  onChange: (key: DialKeyResource) => void;
  onChangePolicy: (policy?: KeyPolicyDraft) => void;
  onChangeShouldCopyCounters: (shouldCopyCounters: boolean) => void;
}

const TabsContent: FC<Props> = ({
  discardKey,
  activeTab,
  selectedKey,
  originalKey,
  roles,
  budgetOptions,
  policy,
  shouldCopyCounters,
  onChange,
  onChangePolicy,
  onChangeShouldCopyCounters,
}) => {
  return (
    <>
      {activeTab === EntityViewTab.Properties && (
        <KeyAssetProperties
          asset={selectedKey}
          originalAsset={originalKey}
          onChange={onChange}
          discardKey={discardKey}
        />
      )}

      {activeTab === EntityViewTab.Roles && <KeyRoles asset={selectedKey} roles={roles} onChange={onChange} />}

      {activeTab === EntityViewTab.Budget && (
        <KeyBudgetTab
          asset={selectedKey}
          budgetOptions={budgetOptions}
          policy={policy}
          shouldCopyCounters={shouldCopyCounters}
          onChangePolicy={onChangePolicy}
          onChangeShouldCopyCounters={onChangeShouldCopyCounters}
        />
      )}
    </>
  );
};

export default TabsContent;
