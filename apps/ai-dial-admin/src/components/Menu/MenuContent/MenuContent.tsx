'use client';

import { IconDownload, IconUpload, IconWorldCog } from '@tabler/icons-react';
import classNames from 'classnames';
import { usePathname } from 'next/navigation';
import { FC } from 'react';

import Logo from '@/src/components/Header/Logo';
import SidebarToggle from '@/src/components/Header/SidebarToggle';
import UserMenu from '@/src/components/Header/User/UserMenu/UserMenu';
import { MenuI18nKey } from '@/src/constants/i18n';
import { MAIN_MENU_ID } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import { getIsConfigTransferEnabled } from '@/src/utils/env/get-config-transfer-toggle';
import { getActualMenuItems } from '@/src/utils/env/get-menu-items';
import { filterMenuForUnitMode } from '@/src/utils/org-units/menu';
import { MENU_CONFIGURATION } from '../menu-configuration';
import MenuIconGradient from '../MenuIconGradient';
import MenuItem from '../MenuItem/MenuItem';
import MenuAction from './MenuAction';

interface Props {
  disableMenuItems: string[];
  isSidebarOpen: boolean;
  appName: string;
}
const MenuContent: FC<Props> = ({ disableMenuItems, isSidebarOpen, appName }) => {
  const t = useI18n();
  const { featureFlags, isUnitMode, isFullAdmin, canReadNamespace, isEnableAuth } = useAppContext();
  const isConfigTransferEnabled = getIsConfigTransferEnabled(featureFlags);

  // pathname - /en/models/[id]
  // 0 - empty ''
  // 1 - en
  // 2 - models
  const splittedPathname = usePathname().split('/');
  const pathname = `/${splittedPathname[2]}`;
  const enabledConfig = getActualMenuItems(MENU_CONFIGURATION(16, featureFlags), disableMenuItems);
  const actualConfig = isUnitMode ? filterMenuForUnitMode(enabledConfig, canReadNamespace) : enabledConfig;

  // Config transfer and system properties are available to full admins only.
  const showImportExport = isConfigTransferEnabled && isFullAdmin && !isUnitMode;
  const showSystemProperties = isFullAdmin && !isUnitMode;

  return (
    <div id={MAIN_MENU_ID} className="flex flex-col h-full">
      <MenuIconGradient />
      <div
        className={classNames(
          'hidden h-16 shrink-0 items-center px-3 lg:flex',
          isSidebarOpen ? 'justify-between gap-2' : 'justify-center',
        )}
      >
        {isSidebarOpen && <Logo appName={appName} />}
        <SidebarToggle className="shrink-0" isCollapsed={!isSidebarOpen} />
      </div>
      <nav
        aria-label={t(MenuI18nKey.MainNavigation)}
        className={classNames(
          'p-2 flex-1 min-h-0',
          isSidebarOpen
            ? 'overflow-auto'
            : 'overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        )}
      >
        <ul>
          {actualConfig.map((config) => (
            <MenuItem
              key={config.key}
              config={config}
              activeMenuItem={pathname}
              isSidebarOpen={isSidebarOpen}
              hasDivider
            />
          ))}
        </ul>
      </nav>

      <div
        className={classNames(
          'p-2 flex gap-0.5 items-center border-t border-tertiary lg:border-0 lg:shadow-xs',
          isSidebarOpen ? 'flex-row justify-start lg:justify-between' : 'flex-col justify-center',
        )}
      >
        <div className={classNames('flex gap-0.5 items-center', isSidebarOpen ? 'flex-row' : 'flex-col')}>
          {showImportExport && (
            <>
              <MenuAction
                tooltip={t(MenuI18nKey.ImportConfig)}
                icon={IconDownload}
                href={ApplicationRoute.ImportConfig}
                isActive={pathname === ApplicationRoute.ImportConfig}
              />
              <MenuAction
                tooltip={t(MenuI18nKey.ExportConfig)}
                icon={IconUpload}
                href={ApplicationRoute.ExportConfig}
                isActive={pathname === ApplicationRoute.ExportConfig}
              />
            </>
          )}
          {showSystemProperties && (
            <MenuAction
              tooltip={t(MenuI18nKey.SystemProperties)}
              icon={IconWorldCog}
              href={ApplicationRoute.SystemProperties}
              isActive={pathname === ApplicationRoute.SystemProperties}
            />
          )}
        </div>
        <div className={classNames('hidden min-w-0 lg:flex', isSidebarOpen && 'lg:order-first')}>
          <UserMenu isEnableAuth={isEnableAuth} isInSidebar isCompact={!isSidebarOpen} />
        </div>
      </div>
    </div>
  );
};

export default MenuContent;
