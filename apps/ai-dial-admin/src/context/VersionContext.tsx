'use client';

import { createContext, Dispatch, FC, ReactNode, SetStateAction, useContext, useMemo } from 'react';

import { CoreVersions } from '@/src/models/core-version';

interface VersionInfo {
  beVersion: string | null;
  coreVersions?: CoreVersions;
  onChangeCoreVersion: Dispatch<SetStateAction<CoreVersions | undefined>>;
  isOnlyFE: boolean;
}

interface Props extends VersionInfo {
  children: ReactNode;
}

const VersionContext = createContext<VersionInfo | undefined>(undefined);

export const VersionProvider: FC<Props> = ({ children, beVersion, coreVersions, onChangeCoreVersion, isOnlyFE }) => {
  const value = useMemo(
    () => ({ beVersion, coreVersions, onChangeCoreVersion, isOnlyFE }),
    [beVersion, coreVersions, onChangeCoreVersion, isOnlyFE],
  );

  return <VersionContext.Provider value={value}>{children}</VersionContext.Provider>;
};

export const useVersionInfo = () => useContext(VersionContext);
