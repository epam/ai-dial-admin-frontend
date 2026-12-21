'use client';

import { GhostIconButton } from '@epam/ai-dial-ui-kit';
import { IconLayoutSidebar } from '@tabler/icons-react';
import classNames from 'classnames';
import { FC, useId } from 'react';

import { HeaderI18nKey } from '@/src/constants/i18n';
import { MAIN_MENU_ID } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useTheme } from '@/src/context/ThemeContext';
import { useI18n } from '@/src/locales/client';
import { getIconPath } from '@/src/utils/themes/icon-path';

interface Props {
  className?: string;
  isCollapsed?: boolean;
}

const SidebarToggle: FC<Props> = ({ className, isCollapsed = false }) => {
  const t = useI18n();
  const { sidebarOpen, toggleSidebar, sidebar } = useAppContext();
  const descriptionId = useId();
  const { themesImageConfig } = useTheme();
  const favicon = themesImageConfig?.['admin-favicon'] || themesImageConfig?.favicon;
  const faviconUrl = favicon ? getIconPath(favicon) : '/favicon.ico';

  const icon = isCollapsed ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- served by the themes service at runtime */}
      <img
        src={faviconUrl}
        alt=""
        aria-hidden
        className="size-6 object-contain group-hover:hidden group-focus-visible:hidden"
      />
      <IconLayoutSidebar
        size={24}
        stroke={1.5}
        aria-hidden
        className="hidden group-hover:block group-focus-visible:block"
      />
    </>
  ) : (
    <IconLayoutSidebar size={24} stroke={1.5} aria-hidden />
  );

  return (
    <>
      <GhostIconButton
        aria-label={t(HeaderI18nKey.ToggleSidebar)}
        aria-expanded={sidebarOpen}
        aria-controls={MAIN_MENU_ID}
        aria-disabled={sidebar.isTryOutOpen || undefined}
        aria-describedby={sidebar.isTryOutOpen ? descriptionId : undefined}
        title={sidebar.isTryOutOpen ? t(HeaderI18nKey.ToggleSidebarUnavailable) : undefined}
        className={classNames('group', className)}
        icon={icon}
        onClick={sidebar.isTryOutOpen ? undefined : toggleSidebar}
      />
      {sidebar.isTryOutOpen && (
        <span id={descriptionId} className="sr-only">
          {t(HeaderI18nKey.ToggleSidebarUnavailable)}
        </span>
      )}
    </>
  );
};

export default SidebarToggle;
