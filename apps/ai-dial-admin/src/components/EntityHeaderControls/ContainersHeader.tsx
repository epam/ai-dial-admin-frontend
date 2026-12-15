'use client';

import { FC, ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import ContainersButtonsWrapper, { ContainersButtonsWrapperProps } from './Wrappers/ContainersButtonsWrapper';

interface Props extends ContainersButtonsWrapperProps {
  tabs: TabItem[];
  activeTab: EntityViewTab;
  children?: ReactNode;
  onChangeActiveTab: (tab: EntityViewTab) => void;
}

const ContainersHeader: FC<Props> = ({ jsonConfiguration, children, tabs, activeTab, onChangeActiveTab, ...props }) => {
  const isEditorEnabled = jsonConfiguration?.isEditorEnabled;

  return (
    <div className="flex flex-col">
      <DetailHeader>
        <ContainersButtonsWrapper jsonConfiguration={jsonConfiguration} {...props}>
          {children}
        </ContainersButtonsWrapper>
      </DetailHeader>
      <Tabs isEditorEnabled={isEditorEnabled} tabs={tabs} activeTab={activeTab} onChangeActiveTab={onChangeActiveTab} />
    </div>
  );
};

export default ContainersHeader;
