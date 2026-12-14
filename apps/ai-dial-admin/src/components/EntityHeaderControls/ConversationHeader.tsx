'use client';

import { FC, ReactNode } from 'react';

import { TabItem } from '@epam/ai-dial-ui-kit';

import Tabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import ConversationButtonsWrapper, { ConversationButtonsWrapperProps } from './Wrappers/ConversationButtonsWrapper';
import { DialConversation } from '@/src/models/dial/conversation';
import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';

interface Props extends ConversationButtonsWrapperProps<DialConversation> {
  tabs: TabItem[];
  activeTab: EntityViewTab;
  children?: ReactNode;

  onChangeActiveTab: (tab: EntityViewTab) => void;
}

const ConversationHeader: FC<Props> = ({ children, tabs, activeTab, onChangeActiveTab, ...props }) => {
  return (
    <div className="flex flex-col">
      <DetailHeader>
        <ConversationButtonsWrapper {...props}>{children}</ConversationButtonsWrapper>
      </DetailHeader>
      <Tabs isEditorEnabled={false} tabs={tabs} activeTab={activeTab} onChangeActiveTab={onChangeActiveTab} />
    </div>
  );
};

export default ConversationHeader;
