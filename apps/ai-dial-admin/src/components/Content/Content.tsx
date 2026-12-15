'use client';
import { FC, ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { getAppProcessStatus, getBeVersion, getCoreVersions } from '@/src/app/actions';
import Breadcrumbs from '@/src/components/Breadcrumbs/Breadcrumbs';
import { isDetailPage } from '@/src/components/Breadcrumbs/utils';
import Blackout from '@/src/components/Common/Blackout/Blackout';
import Sidebar from '@/src/components/Common/Sidebar/Sidebar';
import { SidebarPosition } from '@/src/components/Common/Sidebar/models';
import { ErrorI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { VersionProvider } from '@/src/context/VersionContext';
import { useIsTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useCurrentLocale, useI18n } from '@/src/locales/client';
import { AppProcessStatus } from '@/src/models/app-process-status';
import { CoreVersions } from '@/src/models/core-version';
import { getErrorNotification } from '@/src/utils/notification';
import { usePathname } from 'next/navigation';

interface Props {
  children: ReactNode;
}

const CHECK_CORE_VERSION_INTERVAL = 60 * 1000;
const CHECK_STATUS_INTERVAL = 2 * 60 * 1000;

const Content: FC<Props> = ({ children }) => {
  const isTabletScreen = useIsTabletScreen();
  const pathname = usePathname();
  const locale = useCurrentLocale();
  const hasDetailHeader = !!pathname && isDetailPage(pathname, locale);
  const { featureFlags } = useAppContext();
  const showNotificationRef = useRef(useNotification().showNotification);
  const getReqRef = useRef(useProtectedRequest());
  const statusIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const versionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const t = useI18n();

  const [coreVersions, setCoreVersions] = useState<CoreVersions | undefined>();
  const [beVersion, setBeVersion] = useState<string | null>(null);

  const checkAppStatus = useCallback((): void => {
    getReqRef.current(getAppProcessStatus).then((response) => {
      const state = response.response as AppProcessStatus;
      if (!state?.success && state.errors?.length > 0) {
        showNotificationRef.current(getErrorNotification(t(ErrorI18nKey.ServerError), state.errors.join('; ')));
      }
    });
  }, [t]);

  const checkCoreVersion = useCallback((): void => {
    getReqRef.current(getCoreVersions).then((response) => {
      setCoreVersions(response.response);
    });
  }, []);

  useEffect(() => {
    if (!featureFlags.adminApiEnabled) {
      return;
    }

    getBeVersion().then((version) => setBeVersion(version));
  }, [featureFlags.adminApiEnabled]);

  useEffect(() => {
    if (!featureFlags.adminApiEnabled) {
      return;
    }

    checkAppStatus();
    statusIntervalRef.current = setInterval(() => {
      checkAppStatus();
    }, CHECK_STATUS_INTERVAL);

    return () => {
      if (statusIntervalRef.current) {
        clearInterval(statusIntervalRef.current);
      }
    };
  }, [checkAppStatus, featureFlags.adminApiEnabled]);

  useEffect(() => {
    checkCoreVersion();
    versionIntervalRef.current = setInterval(() => {
      checkCoreVersion();
    }, CHECK_CORE_VERSION_INTERVAL);

    return () => {
      if (versionIntervalRef.current) {
        clearInterval(versionIntervalRef.current);
      }
    };
  }, [checkCoreVersion]);

  return (
    <VersionProvider
      beVersion={beVersion}
      coreVersions={coreVersions}
      onChangeCoreVersion={setCoreVersions}
      isOnlyFE={!featureFlags.adminApiEnabled}
    >
      <div className="flex flex-col flex-1 min-h-0 min-w-0 relative overflow-clip">
        <Blackout />
        <div className="flex flex-row flex-1 min-h-0 relative">
          <div className="h-full min-w-0 flex-1 flex flex-col">
            {isTabletScreen && !hasDetailHeader && <Breadcrumbs mobile={true} />}
            <div className="flex-1 min-h-0 flex flex-col">{children}</div>
          </div>
          <Sidebar />
        </div>
        <Sidebar slot={SidebarPosition.Bottom} />
      </div>
    </VersionProvider>
  );
};

export default Content;
