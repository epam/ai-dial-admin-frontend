'use client';

import { FC } from 'react';

import Breadcrumbs from '@/src/components/Breadcrumbs/Breadcrumbs';
import ReadOnlyAdminBadge from '@/src/components/Common/ReadOnlyBadge/ReadOnlyBadge';
import HelpButton from './HelpButton/HelpButton';
import Logo from './Logo';
import SidebarToggle from './SidebarToggle';
import UserMenu from './User/UserMenu/UserMenu';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';

interface Props {
  isEnableAuth: boolean;
  appName: string;
  docLink?: string;
}

const Header: FC<Props> = ({ isEnableAuth, appName, docLink }) => {
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  return (
    <header className="relative z-40 flex w-full items-center gap-3 bg-layer-base px-4 py-3 shadow-[inset_0_-1px_0_var(--border-color-tertiary)] lg:hidden">
      <div className="flex min-w-0 items-center gap-4 lg:gap-6">
        <SidebarToggle className="-m-2 shrink-0" />
        <Logo appName={appName} />
      </div>
      <div className="min-w-0 flex-1 lg:pl-10">
        <Breadcrumbs mobile={false} />
      </div>

      <div className="flex shrink-0 items-center gap-5">
        {isReadOnlyAdmin && (
          <div className="-my-1 flex">
            <ReadOnlyAdminBadge />
          </div>
        )}
        <div className="flex items-center gap-5 lg:gap-6">
          {docLink && (
            <div className="-m-2 flex">
              <HelpButton docLink={docLink} />
            </div>
          )}
          <div className="-m-2 flex">
            <UserMenu isEnableAuth={isEnableAuth} isCompact />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
