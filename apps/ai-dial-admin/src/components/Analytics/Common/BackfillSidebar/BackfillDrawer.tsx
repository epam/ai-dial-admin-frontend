'use client';

import { FC, ReactNode } from 'react';

import Drawer from '@/src/components/Common/Drawer/Drawer';
import { BACKFILL_DRAWER_WIDTH } from '@/src/constants/analytics/backfill';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * The drawer both backfills open in: the panel the table permissions use, a little wider, modal, and not mounted
 * while closed so each opening reads the service afresh.
 *
 * A press on the scrim closes it. The shared drawer ignores outside presses by default, because its permissions
 * form holds input a stray click would discard; a backfill form is two dates.
 */
const BackfillDrawer: FC<Props> = ({ isOpen, onClose, title, children }) => (
  <Drawer
    isOpen={isOpen}
    onClose={onClose}
    ariaLabel={title}
    header={<h2 className="text-primary">{title}</h2>}
    width={BACKFILL_DRAWER_WIDTH}
    closeOnScrimPress
  >
    {children}
  </Drawer>
);

export default BackfillDrawer;
