'use client';

import { createContext, useContext } from 'react';

import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';

interface HeaderActionsRegistry {
  register: (id: string, actions: AdaptiveHeaderAction[]) => void;
  unregister: (id: string) => void;
}

export const HeaderActionsContext = createContext<HeaderActionsRegistry | null>(null);

export const useHeaderActionsRegistry = () => useContext(HeaderActionsContext);
