'use client';

import { FC, useCallback } from 'react';

import { Tabs, TabItem } from '@epam/ai-dial-ui-kit';

import { TabsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { EntityViewTab } from '@/src/utils/tabs/utils';

interface Props {
  tabs: TabItem[];
  activeTab: EntityViewTab;
  isEditorEnabled?: boolean;
  onChangeActiveTab: (tab: EntityViewTab) => void;
}

const HeaderTabs: FC<Props> = ({ isEditorEnabled = false, tabs, activeTab, onChangeActiveTab }) => {
  const t = useI18n();

  const onChange = useCallback(
    (tab: string) => {
      if (tab !== activeTab) {
        onChangeActiveTab(tab as EntityViewTab);
      }
    },
    [activeTab, onChangeActiveTab],
  );

  const showTabs = !isEditorEnabled && tabs.length > 1;

  return (
    showTabs && (
      <div className="flex-1 min-w-0 px-6">
        <Tabs
          tabs={tabs}
          activeTabId={activeTab}
          onTabChange={onChange}
          ariaLabel={t(TabsI18nKey.ListLabel)}
          tabListClassName="h-10 overflow-x-auto overflow-y-hidden "
          tabClassName="h-10 enabled:hover:text-primary disabled:border-transparent"
        />
      </div>
    )
  );
};

export default HeaderTabs;
