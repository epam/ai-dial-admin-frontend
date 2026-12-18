'use client';

import { ResizableContainer, ResizableContainerSide } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC, ReactNode } from 'react';

import { MenuI18nKey } from '@/src/constants/i18n';
import { useIsTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';
import { SideBarOrientation } from '@/src/types/side-bar';
import { useSidebarWidth } from './use-sidebar-width';

interface Props {
  isSidebarOpen: boolean;
  side: SideBarOrientation;
  itemComponent: ReactNode;
}

/**
 * The resizable side column on the kit `ResizableContainer`. Collapsed, it is a 64px rail without a resize handle;
 * the same container stays mounted, so the content keeps its state.
 */
const Sidebar: FC<Props> = ({ isSidebarOpen, side, itemComponent }) => {
  const t = useI18n();
  const isTablet = useIsTabletScreen();
  const { width, minWidth, maxWidth, saveWidth } = useSidebarWidth();
  const isLeftSidebar = side === SideBarOrientation.Left;

  if (!isSidebarOpen && isTablet) {
    return null;
  }

  return (
    <div
      className={classNames(
        'z-[51] flex h-full',
        isSidebarOpen ? 'absolute max-w-[95%] md:max-w-[45%] lg:relative' : 'relative w-16 flex-none',
      )}
    >
      <ResizableContainer
        width={width}
        minWidth={minWidth}
        maxWidth={maxWidth}
        onResizeStop={saveWidth}
        side={isLeftSidebar ? ResizableContainerSide.Right : ResizableContainerSide.Left}
        ariaLabel={t(MenuI18nKey.ResizeNavigation)}
        disabled={!isSidebarOpen}
        className={classNames(
          'bg-layer-base shadow-[inset_-1px_0_0_var(--border-color-tertiary)]',
          isLeftSidebar && 'lg:shadow-none',
        )}
      >
        {itemComponent}
      </ResizableContainer>
    </div>
  );
};

export default Sidebar;
