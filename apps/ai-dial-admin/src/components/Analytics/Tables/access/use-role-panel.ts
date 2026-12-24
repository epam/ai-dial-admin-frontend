'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { RolePanelTarget } from '@/src/components/Analytics/Tables/access/models';

export interface RolePanelState {
  target: RolePanelTarget | null;
  removedRole: string | null;
  openAdd: () => void;
  openRole: (role: string) => void;
  onStored: (role: string) => void;
  close: () => void;
  requestRemoval: (role: string) => void;
  closeRemoval: () => void;
}

export const useRolePanel = (isAvailable: boolean): RolePanelState => {
  const [target, setTarget] = useState<RolePanelTarget | null>(null);
  const [removedRole, setRemovedRole] = useState<string | null>(null);

  const open = useCallback((role: string | null) => {
    setTarget((prev) => (prev && prev.role === role ? prev : { id: (prev?.id ?? 0) + 1, role }));
  }, []);
  const openAdd = useCallback(() => open(null), [open]);
  const onStored = useCallback((role: string) => setTarget((prev) => prev && { ...prev, role }), []);
  const close = useCallback(() => setTarget(null), []);
  const closeRemoval = useCallback(() => setRemovedRole(null), []);

  useEffect(() => {
    if (isAvailable) return;
    setTarget(null);
    setRemovedRole(null);
  }, [isAvailable]);

  return useMemo(
    () => ({
      target: isAvailable ? target : null,
      removedRole: isAvailable ? removedRole : null,
      openAdd,
      openRole: open,
      onStored,
      close,
      requestRemoval: setRemovedRole,
      closeRemoval,
    }),
    [isAvailable, target, removedRole, openAdd, open, onStored, close, closeRemoval],
  );
};
