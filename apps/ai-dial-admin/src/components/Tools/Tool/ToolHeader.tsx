import { FC, ReactNode, useMemo } from 'react';

import { DIAL_KIT_ICON_STROKE, OutlinedButton } from '@epam/ai-dial-ui-kit';
import { IconPlayerPlay } from '@tabler/icons-react';
import classNames from 'classnames';

import TryOut from '@/src/components/Tools/Tool/TryOut';
import { useOpenTryOutSidebar } from '@/src/components/TryOut/hooks/use-try-out-sidebar';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { Tool as ToolType } from '@/src/models/dial/toolset';
import { ApplicationRoute } from '@/src/types/routes';

interface Props {
  tool: ToolType;
  toolSetName: string;
  disabled?: boolean;
  isCollapsed?: boolean;
  isMcpToolset?: boolean;
  isAssetToolset?: boolean;
  containerId?: string;
  viewSelector?: ReactNode;
  view?: ApplicationRoute;
}

const ToolHeader: FC<Props> = ({
  tool,
  toolSetName,
  disabled,
  isCollapsed,
  isMcpToolset,
  isAssetToolset,
  containerId,
  viewSelector,
  view,
}) => {
  const t = useI18n();

  const content = useMemo(
    () => (
      <SaveValidationContextProvider>
        <TryOut
          tool={tool}
          toolSetName={toolSetName}
          isAssetToolset={isAssetToolset}
          isMcpToolset={isMcpToolset}
          containerId={containerId}
          view={view}
        />
      </SaveValidationContextProvider>
    ),
    [containerId, isAssetToolset, isMcpToolset, tool, toolSetName, view],
  );
  const openTryOutSidebar = useOpenTryOutSidebar(content);

  return (
    <div className="flex flex-row items-center gap-4">
      {!isCollapsed && viewSelector}
      {!isCollapsed && !!viewSelector && !disabled && <div className="w-px h-6 bg-control-neutral-hover-muted"></div>}

      {!disabled && (
        <OutlinedButton
          className={classNames(
            isCollapsed && 'invisible group-hover/accordion:visible group-focus-within/accordion:visible',
          )}
          iconBefore={<IconPlayerPlay size={20} stroke={DIAL_KIT_ICON_STROKE} aria-hidden />}
          onClick={openTryOutSidebar}
          label={t(ButtonsI18nKey.TryOut)}
        />
      )}
    </div>
  );
};

export default ToolHeader;
