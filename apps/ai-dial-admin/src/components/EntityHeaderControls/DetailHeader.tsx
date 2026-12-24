'use client';

import { FC, ReactNode, useRef } from 'react';

import Breadcrumbs from '@/src/components/Breadcrumbs/Breadcrumbs';
import ReadOnlyBadge from '@/src/components/Common/ReadOnlyBadge/ReadOnlyBadge';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';
import { useAppContext } from '@/src/context/AppContext';
import { DetailHeaderContext } from '@/src/context/DetailHeaderContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';

interface Props {
  children?: ReactNode;
  statusBadges?: ReactNode;
}

const DetailHeader: FC<Props> = ({ children, statusBadges }) => {
  const isReadOnly = useIsReadOnlyAdmin();
  const { sidebar } = useAppContext();
  const titleRef = useRef<HTMLDivElement>(null);

  return (
    <header className="flex h-16 min-w-0 shrink-0 items-center gap-4 px-6">
      <div ref={titleRef} className="flex flex-1 min-w-0 items-center gap-3">
        <Breadcrumbs mobile={false} isDetail />
        <div className="flex shrink-0 items-center gap-5 empty:hidden">{statusBadges}</div>
        {isReadOnly && (
          <div className="hidden shrink-0 lg:flex">
            <ReadOnlyBadge />
          </div>
        )}
      </div>
      <div className="flex min-w-0 lg:shrink-0 items-center justify-end gap-4">
        <DetailHeaderContext.Provider value={titleRef}>{children}</DetailHeaderContext.Provider>
        <div hidden={sidebar.isTryOutOpen}>
          <HelpButton isPageHeader />
        </div>
      </div>
    </header>
  );
};

export default DetailHeader;
