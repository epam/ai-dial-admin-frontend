'use client';

import { FC, useEffect, useState } from 'react';

import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';
import { DialConversation } from '@/src/models/dial/conversation';
import { deleteConversation } from '@/src/app/[lang]/conversations/actions';
import ConversationHeader from '@/src/components/EntityHeaderControls/ConversationHeader';
import { useConversationFolder } from '@/src/context/assets/ConversationsFolderContext';
import { useEntityReadOnlyAt } from '@/src/hooks/use-entity-read-only-at';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import TabsContent from './TabsContent';

interface Props {
  conversation: DialConversation;
}

const ConversationView: FC<Props> = ({ conversation }) => {
  const t = useI18n();
  const tabs = getTabsForAsset(t, ApplicationRoute.Conversations);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedConversation, setSelectedConversation] = useState(structuredClone(conversation));

  useEntityReadOnlyAt(ApplicationRoute.Conversations, conversation.folderId || conversation._metadata?.folderId);

  useEffect(() => {
    setSelectedConversation(structuredClone(conversation));
  }, [conversation]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <ConversationHeader
        view={ApplicationRoute.Conversations}
        entity={selectedConversation}
        onRemove={deleteConversation}
        tabs={tabs}
        activeTab={activeTab}
        onChangeActiveTab={setActiveTab}
        getAssetContext={useConversationFolder}
      />
      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        <TabsContent activeTab={activeTab} selectedConversation={selectedConversation} />
      </div>
    </div>
  );
};

export default ConversationView;
