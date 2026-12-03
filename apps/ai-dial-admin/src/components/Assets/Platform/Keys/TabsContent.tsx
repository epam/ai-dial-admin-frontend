'use client';

import { FC } from 'react';

import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { DialRole } from '@/src/models/dial/role';
import { DialKeyResource } from '@/src/models/dial/resource';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import KeyBudgetTab from './KeyBudget';
import KeyRoles from './KeyRoles';
import KeyAssetProperties from './Properties';

interface Props {
  activeTab: EntityViewTab;
  selectedKey: DialKeyResource;
  originalKey: DialKeyResource;
  roles: DialRole[];
  budgetOptions: KeyBudgetOptions;
  shouldCopyCounters: boolean;
  onChange: (key: DialKeyResource) => void;
  onChangeShouldCopyCounters: (shouldCopyCounters: boolean) => void;
}

const TabsContent: FC<Props> = ({
  activeTab,
  selectedKey,
  originalKey,
  roles,
  budgetOptions,
  shouldCopyCounters,
  onChange,
  onChangeShouldCopyCounters,
}) => {
  return (
    <>
      {activeTab === EntityViewTab.Properties && (
        <KeyAssetProperties asset={selectedKey} originalAsset={originalKey} onChange={onChange} />
      )}

      {activeTab === EntityViewTab.Roles && <KeyRoles asset={selectedKey} roles={roles} onChange={onChange} />}

      {activeTab === EntityViewTab.Budget && (
        <KeyBudgetTab
          asset={selectedKey}
          budgetOptions={budgetOptions}
          shouldCopyCounters={shouldCopyCounters}
          onChange={onChange}
          onChangeShouldCopyCounters={onChangeShouldCopyCounters}
        />
      )}
    </>
  );
};

export default TabsContent;
