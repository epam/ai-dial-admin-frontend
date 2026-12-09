import { FC, useState } from 'react';

import { Badge, BadgeColor, BadgeVariant } from '@epam/ai-dial-ui-kit';

import Accordion from '@/src/components/Common/Accordion/Accordion';
import ViewSelector from '@/src/components/Common/ViewSelector/ViewSelector';
import { ToolsetI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { Tool as ToolType } from '@/src/models/dial/toolset';
import { ParamsView } from '@/src/types/parameters';
import { ApplicationRoute } from '@/src/types/routes';
import ToolContent from './ToolContent';
import ToolHeader from './ToolHeader';

interface Props {
  tool: ToolType;
  disabled?: boolean;
  isAddedManual?: boolean;
  isMcpToolset?: boolean;
  isAssetToolset?: boolean;
  containerId?: string;
  toolSetName: string;
  view?: ApplicationRoute;
}

const Tool: FC<Props> = ({
  tool,
  isAddedManual,
  disabled,
  isMcpToolset,
  isAssetToolset,
  containerId,
  toolSetName,
  view,
}) => {
  const t = useI18n();
  const [currentView, setCurrentView] = useState(ParamsView.TABLE);
  const [isCollapsed, setIsCollapsed] = useState(true);

  if (isAddedManual) {
    return (
      <div className="flex flex-row items-center gap-4 rounded border border-secondary p-4 pl-[36px]">
        <span className="dial-body-text text-primary">{tool.name}</span>
        <Badge label={t(ToolsetI18nKey.AddedManually)} variant={BadgeVariant.Filled} color={BadgeColor.Blue} />
      </div>
    );
  }

  return (
    <Accordion
      title={tool.name}
      onCollapsedChange={setIsCollapsed}
      actionButtons={
        <ToolHeader
          disabled={disabled}
          isCollapsed={isCollapsed}
          viewSelector={<ViewSelector view={currentView} changeView={setCurrentView} />}
          tool={tool}
          toolSetName={toolSetName}
          isMcpToolset={isMcpToolset}
          isAssetToolset={isAssetToolset}
          containerId={containerId}
          view={view}
        />
      }
    >
      <ToolContent tool={tool} view={currentView} />
    </Accordion>
  );
};

export default Tool;
