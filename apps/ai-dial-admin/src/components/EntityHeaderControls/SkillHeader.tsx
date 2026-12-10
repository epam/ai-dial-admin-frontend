'use client';

import { FC, ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import HeaderIdBlock from '@/src/components/EntityHeaderControls/HeaderIdBlock';
import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import SkillButtonsWrapper, { SkillButtonsWrapperProps } from './Wrappers/SkillButtonsWrapper';
import { getHeaderClassName } from '@/src/utils/entities/view';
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
    <div className="flex flex-col gap-y-4 mb-8">
      <div className={getHeaderClassName(false)}>
        <HeaderIdBlock id={props.entity.name || ''} />
        <SkillButtonsWrapper {...props}>{children}</SkillButtonsWrapper>
      </div>
      {tabs && activeTab && onChangeActiveTab && (
        <Tabs isEditorEnabled={false} tabs={tabs} activeTab={activeTab} onChangeActiveTab={onChangeActiveTab} />
      )}
    </div>
  );
};

export default SkillHeader;
