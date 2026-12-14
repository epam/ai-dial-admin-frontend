'use client';

import { FC, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import classNames from 'classnames';

import { CENTRAL_WINDOW_MIN_WIDTH, LOCAL_STORAGE_CENTRAL_WINDOW_KEY } from '@/src/constants/main-layout';
import { SideBarOrientation } from '@/src/types/side-bar';
import { getFromLocalStorage, setToLocalStorage } from '@/src/utils/local-storage';
import { isMediumScreen, isSmallScreen } from '@/src/utils/mobile';
import { Resizable, ResizableProps, ResizeCallback } from 're-resizable';
import { LeftSideBarResizeIcon, RightSideBarResizeIcon } from './ResizeIcons';
import {
  MOBILE_SIDEBAR_MIN_WIDTH,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_HEIGHT,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
} from './constants';
import { useIsTabletScreen } from '@/src/hooks/use-is-tablet-screen';

interface Props {
  isSidebarOpen: boolean;
  side: SideBarOrientation;
  itemComponent: ReactNode;
}

const Sidebar: FC<Props> = ({ isSidebarOpen, side, itemComponent }) => {
  const [sidebarMinWidth, setSidebarMinWidth] = useState(SIDEBAR_MIN_WIDTH);

  const [isResizing, setIsResizing] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);

  const isLeftSidebar = side === SideBarOrientation.Left;
  const isRightSidebar = side === SideBarOrientation.Right;

  const sideBarElementRef = useRef<Resizable>(null);

  const [windowWidth, setWindowWidth] = useState<number | undefined>(undefined);

  const resizeTriggerClassName = classNames(
    'invisible h-full w-0.5 group-hover:visible md:visible xl:bg-control-accent xl:text-accent',
    isResizing ? 'bg-control-accent text-accent xl:visible' : 'bg-layer-sunken text-primary xl:invisible',
  );

  const centralWindowMinWidth =
    windowWidth && isMediumScreen()
      ? windowWidth / 12 // windowWidth / 12 = 8% of the windowWidth
      : CENTRAL_WINDOW_MIN_WIDTH; // fallback min width

  const maxWidth = useMemo(() => {
    if (!windowWidth) {
      return;
    }
    return !isMediumScreen() ? SIDEBAR_MAX_WIDTH : Math.round(windowWidth - centralWindowMinWidth);
  }, [windowWidth, centralWindowMinWidth]);

  const onResizeStart = useCallback(() => {
    setIsResizing(true);
  }, []);

  const onResize: ResizeCallback = useCallback(() => {
    if (!windowWidth) {
      return;
    }

    const sidebarCurrentWidth = sideBarElementRef.current?.resizable?.getClientRects()[0].width;

    const resizableWidth = sidebarCurrentWidth && Math.round(sidebarCurrentWidth);

    const width = resizableWidth ?? sidebarMinWidth;
    setSidebarWidth(width);
    setToLocalStorage(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, width.toString());
  }, [windowWidth, sidebarMinWidth]);

  const onResizeStop = useCallback(() => {
    setIsResizing(false);
    const resizableWidth =
      sideBarElementRef.current?.resizable?.getClientRects()[0].width &&
      Math.round(sideBarElementRef.current?.resizable?.getClientRects()[0].width);

    const width = resizableWidth ?? sidebarMinWidth;

    setSidebarWidth(width);
    setToLocalStorage(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, width.toString());
  }, [sidebarMinWidth]);

  const resizeSettings: ResizableProps = useMemo(() => {
    const currentWidth = isSidebarOpen ? (sidebarWidth ?? sidebarMinWidth) : 64;
    return {
      defaultSize: {
        width: currentWidth,
        height: SIDEBAR_HEIGHT,
      },
      minWidth: isSidebarOpen ? sidebarMinWidth : 64,
      maxWidth: isSidebarOpen ? maxWidth : 64,
      size: {
        width: currentWidth,
        height: SIDEBAR_HEIGHT,
      },
      enable: {
        top: false,
        right: isSidebarOpen && isLeftSidebar,
        bottom: false,
        left: isSidebarOpen && isRightSidebar,
        topRight: false,
        bottomRight: false,
        bottomLeft: false,
        topLeft: false,
      },
      handleClasses: {
        right: 'group invisible md:visible',
        left: 'group invisible md:visible',
      },
      handleStyles: { right: { right: '-11px' }, left: { left: '-3px' } },
      handleComponent: {
        left: <LeftSideBarResizeIcon className={resizeTriggerClassName} />,
        right: <RightSideBarResizeIcon className={resizeTriggerClassName} />,
      },
      onResizeStart: onResizeStart,
      onResizeStop: onResizeStop,
      onResize: onResize,
    };
  }, [
    isLeftSidebar,
    isRightSidebar,
    isSidebarOpen,
    resizeTriggerClassName,
    onResizeStart,
    onResizeStop,
    onResize,
    maxWidth,
    sidebarMinWidth,
    sidebarWidth,
  ]);
  const isTablet = useIsTabletScreen();

  useEffect(() => {
    const savedWidth = getFromLocalStorage(LOCAL_STORAGE_CENTRAL_WINDOW_KEY);
    if (savedWidth) {
      setSidebarWidth(Number(savedWidth));
    }
    setSidebarMinWidth(isSmallScreen() ? MOBILE_SIDEBAR_MIN_WIDTH : SIDEBAR_MIN_WIDTH);
    setWindowWidth(window.innerWidth);

    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      setSidebarMinWidth(isSmallScreen() ? MOBILE_SIDEBAR_MIN_WIDTH : SIDEBAR_MIN_WIDTH);
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const menuClassName = classNames(
    'flex z-[51]',
    isSidebarOpen
      ? 'max-w-[95%] border-tertiary md:max-w-[45%] absolute lg:relative xl:relative'
      : 'relative flex-none',
  );

  if (!isSidebarOpen && isTablet) {
    return null;
  }

  return (
    <Resizable ref={sideBarElementRef} {...resizeSettings} className={menuClassName}>
      <SidebarContent itemComponent={itemComponent} isLeftSidebar={isLeftSidebar} />
    </Resizable>
  );
};

export default Sidebar;

interface SidebarContentProps {
  itemComponent: ReactNode;
  isLeftSidebar: boolean;
}

const SidebarContent: FC<SidebarContentProps> = ({ itemComponent, isLeftSidebar }) => {
  return (
    <div
      className={classNames(
        'flex flex-none shrink-0 flex-col divide-y divide-tertiary shadow-[inset_-1px_0_0_var(--border-color-tertiary)] bg-layer-base transition-all z-20 size-full',
        isLeftSidebar && 'lg:shadow-none',
      )}
    >
      <div className="h-full min-w-0 grow">{itemComponent}</div>
    </div>
  );
};
