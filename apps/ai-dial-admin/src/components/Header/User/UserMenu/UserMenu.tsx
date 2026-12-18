import { ConfirmationPopup, UserMenu as KitUserMenu, UserMenuAppearance } from '@epam/ai-dial-ui-kit';
import { FC, useMemo, useState } from 'react';

import { AuthI18nKey, HeaderI18nKey } from '@/src/constants/i18n';
import { useTheme } from '@/src/context/ThemeContext';
import { useLogout } from '@/src/hooks/use-logout';
import { useI18n } from '@/src/locales/client';

interface Props {
  isEnableAuth: boolean;
  isInSidebar?: boolean;
  /** Shows the avatar alone, without the name (mobile header, collapsed sidebar). */
  isCompact?: boolean;
}

/**
 * The account menu, the kit `UserMenu` shared with DIAL Chat: the user's name and email,
 * the Appearance submenu for the theme and Log out behind a confirmation.
 */
const UserMenu: FC<Props> = ({ isEnableAuth, isInSidebar = false, isCompact = false }) => {
  const t = useI18n();
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);
  const { session, handleLogout } = useLogout();
  const { themes, currentTheme, setTheme } = useTheme();

  const appearance = useMemo<UserMenuAppearance>(
    () => ({
      label: t(HeaderI18nKey.Appearance),
      options: (themes ?? []).map(({ id, displayName }) => ({ id, label: displayName })),
      selectedId: currentTheme,
      onSelect: setTheme,
    }),
    [currentTheme, setTheme, t, themes],
  );

  const accountSettingsLabel = t(HeaderI18nKey.AccountSettings);
  const canLogout = isEnableAuth && Boolean(session);

  return (
    <>
      <KitUserMenu
        name={session?.user?.name || accountSettingsLabel}
        email={session?.user?.email ?? undefined}
        avatarSrc={session?.user?.image ?? undefined}
        appearance={appearance}
        onLogout={canLogout ? () => setIsLogoutConfirmationOpen(true) : undefined}
        logoutLabel={t(AuthI18nKey.Logout)}
        triggerAriaLabel={accountSettingsLabel}
        compact={isCompact}
        placement={isInSidebar ? 'top-start' : 'bottom-end'}
      />
      {isLogoutConfirmationOpen && (
        <ConfirmationPopup
          open={isLogoutConfirmationOpen}
          header={t(AuthI18nKey.ModalTitle)}
          description={t(AuthI18nKey.ModalDescription)}
          confirmLabel={t(AuthI18nKey.Logout)}
          onClose={() => setIsLogoutConfirmationOpen(false)}
          onConfirm={() => {
            setIsLogoutConfirmationOpen(false);
            handleLogout();
          }}
        />
      )}
    </>
  );
};

export default UserMenu;
