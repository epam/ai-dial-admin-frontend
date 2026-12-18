import { MouseEvent, ReactNode, useCallback, useEffect, useRef } from 'react';

import { TRY_OUT_SIDEBAR_CLASS_NAME } from '@/src/components/TryOut/constants';
import { useAppContext } from '@/src/context/AppContext';

/** Closes the Try out sidebar and gives back the main menu it collapsed on open. */
export const useCloseTryOutSidebar = () => {
  const { sidebar } = useAppContext();

  return useCallback(() => {
    sidebar.closeTryOutSidebar();
  }, [sidebar]);
};

export const useTryOutSidebar = () => {
  const { sidebar } = useAppContext();
  const owner = useRef(Symbol('try-out'));
  const sidebarRef = useRef(sidebar);
  sidebarRef.current = sidebar;

  useEffect(() => {
    const currentOwner = owner.current;
    return () => sidebarRef.current.closeTryOutSidebar(currentOwner);
  }, []);

  const open = useCallback((content: ReactNode, className = TRY_OUT_SIDEBAR_CLASS_NAME) => {
    sidebarRef.current.showTryOutSidebar(content, className, owner.current);
  }, []);

  const close = useCallback(() => sidebarRef.current.closeTryOutSidebar(owner.current), []);

  return { open, close };
};

export const useOpenTryOutSidebar = (content: ReactNode) => {
  const { open } = useTryOutSidebar();

  return useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      open(content);
    },
    [content, open],
  );
};
