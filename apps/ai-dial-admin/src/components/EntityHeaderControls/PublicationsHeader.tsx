'use client';
import { ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import { Publication } from '@/src/models/dial/publications';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import PublicationsButtonsWrapper, { PublicationsButtonsWrapperProps } from './Wrappers/PublicationsButtonsWrapper';

interface Props<T> extends PublicationsButtonsWrapperProps<T> {
  tabs: TabItem[];
  activeTab: EntityViewTab;
  onChangeActiveTab: (tab: EntityViewTab) => void;
  warning: ReactNode | null;
  children?: ReactNode;
}

const PublicationsHeader = <T extends Publication>({
  jsonConfiguration,
  tabs,
  activeTab,
  warning,
  onChangeActiveTab,
  children,
  ...props
}: Props<T>) => {
  const isEditorEnabled = jsonConfiguration?.isEditorEnabled;
  return (
    <div className="flex flex-col">
      <DetailHeader>
        <div className="flex items-center gap-x-2">
          {children}
          <PublicationsButtonsWrapper
            jsonConfiguration={jsonConfiguration}
            {...props}
            isOnlyDeleteAvailable={!!warning}
          />
        </div>
      </DetailHeader>
      {warning ? (
        warning
      ) : (
        <Tabs
          isEditorEnabled={isEditorEnabled}
          tabs={tabs}
          activeTab={activeTab}
          onChangeActiveTab={onChangeActiveTab}
        />
      )}
    </div>
  );
};

export default PublicationsHeader;
