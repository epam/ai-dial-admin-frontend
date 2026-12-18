'use client';

import { FC } from 'react';

import ReadOnlyAdminBanner from '@/src/components/Common/ReadOnlyBanner/ReadOnlyBanner';
import { MENU_CONFIGURATION } from '@/src/components/Menu/menu-configuration';
import { useAppContext } from '@/src/context/AppContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { getIsConfigTransferEnabled } from '@/src/utils/env/get-config-transfer-toggle';
import { getActualMenuItems } from '@/src/utils/env/get-menu-items';
import { filterMenuForUnitMode } from '@/src/utils/org-units/menu';
import AdminTools from './AdminTools';
import HomeShortcuts from './HomeShortcuts';
import WelcomeHeader from './WelcomeHeader';
import WorkspaceSections from './WorkspaceSections';

interface Props {
  docLink?: string;
  dialLink?: string;
  disableMenuItems: string[];
  dialButtonName?: string;
}

const WelcomeView: FC<Props> = ({ docLink, dialLink, disableMenuItems, dialButtonName }) => {
  const { featureFlags, isFullAdmin, isUnitMode, canReadNamespace } = useAppContext();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const enabledConfig = getActualMenuItems(MENU_CONFIGURATION(20, featureFlags), disableMenuItems);
  const groups = isUnitMode ? filterMenuForUnitMode(enabledConfig, canReadNamespace) : enabledConfig;
  const showAdminActions = isFullAdmin && !isUnitMode;

  return (
    <div className="size-full overflow-auto">
      {isReadOnlyAdmin && <ReadOnlyAdminBanner />}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-6">
        <WelcomeHeader docLink={docLink} dialLink={dialLink} dialButtonName={dialButtonName} />
        <HomeShortcuts groups={groups} />
        <WorkspaceSections groups={groups} />
        {showAdminActions && <AdminTools showConfigTransfer={getIsConfigTransferEnabled(featureFlags)} />}
      </div>
    </div>
  );
};

export default WelcomeView;
