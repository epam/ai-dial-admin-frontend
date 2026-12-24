'use client';

import { FC, useId, useLayoutEffect } from 'react';

import HeaderActionButton from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActionButton';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { useHeaderActionsRegistry } from '@/src/context/HeaderActionsContext';

interface Props {
  actions: AdaptiveHeaderAction[];
}

/**
 * Header actions declared by a page or a feature component. Inside `AdaptiveHeaderActions` they join the row that
 * collapses into the "…" menu; anywhere else they render as plain buttons.
 */
const HeaderActions: FC<Props> = ({ actions }) => {
  const id = useId();
  const registry = useHeaderActionsRegistry();

  useLayoutEffect(() => {
    registry?.register(id, actions);
  }, [registry, id, actions]);

  useLayoutEffect(() => () => registry?.unregister(id), [registry, id]);

  if (registry) {
    return null;
  }

  return actions.map((action) => <HeaderActionButton key={action.id} action={action} />);
};

export default HeaderActions;
