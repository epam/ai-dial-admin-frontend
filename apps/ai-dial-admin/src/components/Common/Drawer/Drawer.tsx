'use client';

import { SideDrawer } from '@epam/ai-dial-ui-kit';
import { FC, KeyboardEvent, MouseEvent, ReactNode, useCallback, useRef } from 'react';

import { ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const DEFAULT_WIDTH = 460;

// Marks this drawer's own scrim: a kit popup opened from inside the drawer paints an overlay of its own.
const SCRIM_CLASS = 'admin-drawer-scrim';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Panel width in px on wide screens; the panel never exceeds the viewport. */
  width?: number;
  /** Closes the drawer on a press on its scrim. Off by default: the body usually holds input a stray click must not discard. */
  closeOnScrimPress?: boolean;
}

// The Escape that dismisses an open popup inside the drawer (a select's list) must not also close the drawer.
const isEscapeForInnerPopup = (event: KeyboardEvent): boolean =>
  event.key === 'Escape' &&
  event.target instanceof Element &&
  !!event.target.closest('[aria-expanded="true"], [role="listbox"], [role="menu"]');

/**
 * A modal panel on the right edge, on the kit `SideDrawer`. It is not mounted while closed, so each opening starts
 * afresh. A press outside the panel closes it only on its own scrim, and only when `closeOnScrimPress` is set:
 * a press on a popup opened from inside the drawer (a calendar, a confirmation) is outside the panel too.
 */
const Drawer: FC<Props> = ({
  isOpen,
  onClose,
  ariaLabel,
  header,
  children,
  footer,
  width = DEFAULT_WIDTH,
  closeOnScrimPress = false,
}) => {
  const t = useI18n();
  const isInnerEscapeRef = useRef(false);

  // Runs before the drawer's own Escape listener on the document, so that listener's close can be told apart.
  const onKeyDownCapture = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (!isEscapeForInnerPopup(event)) return;
    isInnerEscapeRef.current = true;
    setTimeout(() => {
      isInnerEscapeRef.current = false;
    });
  }, []);

  const onMouseDown = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (closeOnScrimPress && event.target instanceof Element && event.target.classList.contains(SCRIM_CLASS)) {
        onClose();
      }
    },
    [closeOnScrimPress, onClose],
  );

  const onRequestClose = useCallback(() => {
    if (!isInnerEscapeRef.current) onClose();
  }, [onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    // Presentational: it only observes key and pointer events bubbling from the portaled drawer.
    <div role="presentation" className="contents" onKeyDownCapture={onKeyDownCapture} onMouseDown={onMouseDown}>
      <SideDrawer
        open
        onClose={onRequestClose}
        header={header}
        ariaLabel={ariaLabel}
        closeAriaLabel={t(ButtonsI18nKey.Close)}
        closeOnOutsideClick={false}
        overlayClassName={SCRIM_CLASS}
        style={{ width, maxWidth: '100%' }}
        bodyClassName="flex flex-col gap-6 px-6 py-4"
        footer={footer ? <footer className="shrink-0 px-6 pb-6 pt-2">{footer}</footer> : null}
      >
        {children}
      </SideDrawer>
    </div>
  );
};

export default Drawer;
