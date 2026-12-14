'use client';

import { FC, ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import ImagesButtonsWrapper, { ImagesButtonsWrapperProps } from './Wrappers/ImagesButtonsWrapper';

interface Props extends ImagesButtonsWrapperProps {
  tabs: TabItem[];
  activeTab: EntityViewTab;
  children?: ReactNode;

  onChangeActiveTab: (tab: EntityViewTab) => void;
}

const ImagesHeader: FC<Props> = ({ jsonConfiguration, children, tabs, activeTab, onChangeActiveTab, ...props }) => {
  const isEditorEnabled = jsonConfiguration?.isEditorEnabled;

  return (
    <div className="flex flex-col">
      <DetailHeader>
        <ImagesButtonsWrapper jsonConfiguration={jsonConfiguration} {...props}>
          {children}
        </ImagesButtonsWrapper>
      </DetailHeader>
      <Tabs isEditorEnabled={isEditorEnabled} tabs={tabs} activeTab={activeTab} onChangeActiveTab={onChangeActiveTab} />
    </div>
  );
};

export default ImagesHeader;
