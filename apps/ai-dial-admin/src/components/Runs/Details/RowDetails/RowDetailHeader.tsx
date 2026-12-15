'use client';

import { IconAdjustmentsHorizontal, IconLayoutBottombar, IconLayoutSidebarRight } from '@tabler/icons-react';
import { FC } from 'react';

import classNames from 'classnames';
import { CloseButton, GhostButton, GhostIconButton, ElementSize, LinkButton } from '@epam/ai-dial-ui-kit';

import Grafana from '@/public/images/icons/grafana.svg';
import { SidebarPosition } from '@/src/components/Common/Sidebar/models';
import { RunsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

interface Props {
  title: string;
  onClose: () => void;
  onOpenDisplay: () => void;
  isDisplayOpen: boolean;
  position: SidebarPosition;
  onSwitchDisplayMode: () => void;
  grafanaUrl?: string;
}

const RowDetailHeader: FC<Props> = ({
  title,
  onClose,
  onOpenDisplay,
  isDisplayOpen,
  position,
  onSwitchDisplayMode,
  grafanaUrl,
}) => {
  const t = useI18n();

  const isBottom = position === SidebarPosition.Bottom;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 shrink-0 px-6 py-4">
      <h3 className="dial-h3-text text-primary min-w-0 truncate">{title}</h3>
      <div className="flex flex-wrap items-center gap-4 min-w-0">
        {grafanaUrl && (
          <LinkButton
            iconBefore={<Grafana />}
            label={t(RunsI18nKey.GrafanaDetails)}
            onClick={() => window.open(grafanaUrl, '_blank')}
          />
        )}
        <GhostButton
          label={t(RunsI18nKey.RunCompareDisplay)}
          iconBefore={<IconAdjustmentsHorizontal {...BASE_BUTTON_ICON_PROPS} />}
          onClick={onOpenDisplay}
          className={classNames(isDisplayOpen && 'text-accent')}
        />
        <GhostIconButton
          size={ElementSize.Small}
          icon={isBottom ? <IconLayoutSidebarRight size={24} /> : <IconLayoutBottombar size={24} />}
          onClick={onSwitchDisplayMode}
          title={t(isBottom ? RunsI18nKey.SwitchToSidebar : RunsI18nKey.SwitchToBottom)}
        />
        <div className="h-4 w-px bg-secondary shrink-0" aria-hidden />
        <CloseButton className="h-10" onClose={onClose} />
      </div>
    </div>
  );
};

export default RowDetailHeader;
