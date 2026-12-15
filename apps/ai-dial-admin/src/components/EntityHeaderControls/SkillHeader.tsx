'use client';

import { FC, ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import SkillButtonsWrapper, { SkillButtonsWrapperProps } from './Wrappers/SkillButtonsWrapper';
import { EntityViewTab } from '@/src/utils/tabs/utils';

interface Props extends SkillButtonsWrapperProps {
  /** Omit to render the header without a tab row, for a view that has a single page. */
  tabs?: TabItem[];
  activeTab?: EntityViewTab;
  children?: ReactNode;

  onChangeActiveTab?: (tab: EntityViewTab) => void;
}

const SkillHeader: FC<Props> = ({ children, tabs, activeTab, onChangeActiveTab, ...props }) => {
  return (
    <div className="flex flex-col">
      <DetailHeader>
        <SkillButtonsWrapper {...props}>{children}</SkillButtonsWrapper>
      </DetailHeader>
      {tabs && activeTab && onChangeActiveTab && (
        <Tabs isEditorEnabled={false} tabs={tabs} activeTab={activeTab} onChangeActiveTab={onChangeActiveTab} />
      )}
    </div>
  );
};

export default SkillHeader;
