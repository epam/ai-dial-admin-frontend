import { FC } from 'react';

import { CollapsibleSidebar, EllipsisTooltip } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import { TabsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { DialConversation } from '@/src/models/dial/conversation';

interface Props {
  conversations: DialConversation[];
  selectedConversation?: DialConversation;
  onSelect: (conversation: DialConversation) => void;
}

const ConversationsSidebar: FC<Props> = ({ conversations, selectedConversation, onSelect }) => {
  const t = useI18n();

  return (
    <CollapsibleSidebar width={296} title={t(TabsI18nKey.Conversations)} className="bg-layer-raised shadow-sm">
      <div className="h-full flex flex-col">
        <h1 className="mb-6">{t(TabsI18nKey.Conversations)}</h1>
        <div className="flex-1 min-h-0 flex flex-col gap-y-2 overflow-auto">
          {conversations.map((conversation, index) => {
            const isSelected = conversation === selectedConversation;
            return (
              <button
                key={conversation.name ?? index}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={classNames(
                  'rounded pl-3 py-2 flex flex-row h-[32px] w-full dial-small-text cursor-pointer hover:text-accent',
                  isSelected ? 'bg-control-accent-alpha border-l-2 border-l-accent' : 'text-primary',
                )}
                onClick={() => onSelect(conversation)}
              >
                <span className="flex-1 min-w-0 text-left truncate">
                  <EllipsisTooltip text={conversation.name} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </CollapsibleSidebar>
  );
};

export default ConversationsSidebar;
