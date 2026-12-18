import { useCallback, useEffect, useState } from 'react';

import { LOCAL_STORAGE_CENTRAL_WINDOW_KEY } from '@/src/constants/main-layout';
import { getFromLocalStorage, setToLocalStorage } from '@/src/utils/local-storage';
import { isMediumScreen, isSmallScreen } from '@/src/utils/mobile';
import { MOBILE_SIDEBAR_MIN_WIDTH, SIDEBAR_DEFAULT_WIDTH, SIDEBAR_MAX_WIDTH, SIDEBAR_MIN_WIDTH } from './constants';

const getMinWidth = () => (isSmallScreen() ? MOBILE_SIDEBAR_MIN_WIDTH : SIDEBAR_MIN_WIDTH);

// Below the desktop breakpoint the sidebar overlays the page, so it may grow until 8% of the window is left.
const getMaxWidth = () =>
  isMediumScreen() ? Math.round(window.innerWidth - window.innerWidth / 12) : SIDEBAR_MAX_WIDTH;

/**
 * The width of the resizable sidebar: restored from and saved to local storage, bounded by the viewport.
 */
export const useSidebarWidth = () => {
  const [width, setWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [minWidth, setMinWidth] = useState(SIDEBAR_MIN_WIDTH);
  const [maxWidth, setMaxWidth] = useState(SIDEBAR_MAX_WIDTH);

  useEffect(() => {
    const savedWidth = Number(getFromLocalStorage(LOCAL_STORAGE_CENTRAL_WINDOW_KEY));
    if (savedWidth) {
      setWidth(savedWidth);
    }

    const updateBounds = () => {
      setMinWidth(getMinWidth());
      setMaxWidth(Math.max(getMaxWidth(), getMinWidth()));
    };
    updateBounds();

    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  const saveWidth = useCallback((nextWidth: number) => {
    setWidth(nextWidth);
    setToLocalStorage(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, nextWidth.toString());
  }, []);

  return { width: Math.min(Math.max(width, minWidth), maxWidth), minWidth, maxWidth, saveWidth };
};
