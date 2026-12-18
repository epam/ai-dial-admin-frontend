import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signOut, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AuthI18nKey, HeaderI18nKey } from '@/src/constants/i18n';
import { useTheme } from '@/src/context/ThemeContext';
import { FALLBACK_THEMES } from '@/test-mocks/themes';

import UserMenu from '@/src/components/Header/User/UserMenu/UserMenu';

const authenticated = (user: { name?: string; email?: string }) =>
  vi.mocked(useSession).mockReturnValue({ data: { user, expires: '' }, status: 'authenticated', update: vi.fn() });

const openMenu = async (props: { isEnableAuth?: boolean; isInSidebar?: boolean } = {}) => {
  const user = userEvent.setup();
  render(<UserMenu isEnableAuth={props.isEnableAuth ?? true} isInSidebar={props.isInSidebar} />);
  await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
  return user;
};

describe('UserMenu', () => {
  beforeEach(() => {
    authenticated({ name: 'Dana Kim', email: 'dana@example.com' });
  });

  test('names the menu by the user name and email', async () => {
    await openMenu();

    expect(screen.getByRole('menu', { name: 'Dana Kim dana@example.com' })).toBeInTheDocument();
  });

  test('omits the email when the session has none', async () => {
    authenticated({ name: 'Dana Kim' });

    await openMenu();

    expect(screen.getByRole('menu', { name: 'Dana Kim' })).toBeInTheDocument();
    expect(screen.queryByText('dana@example.com')).not.toBeInTheDocument();
  });

  test('switches the theme from the Appearance submenu', async () => {
    const setTheme = vi.fn();
    vi.mocked(useTheme).mockReturnValue({ currentTheme: 'dark', themes: FALLBACK_THEMES, images: null, setTheme });

    const user = await openMenu({ isInSidebar: true });
    await user.hover(screen.getByRole('menuitem', { name: new RegExp(HeaderI18nKey.Appearance) }));

    expect(await screen.findByRole('menuitemradio', { name: 'dark' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('menuitemradio', { name: 'light' }));

    expect(setTheme).toHaveBeenCalledWith('light');
  });

  test('confirms logout before signing out', async () => {
    const user = await openMenu({ isInSidebar: true });
    await user.click(screen.getByRole('menuitem', { name: AuthI18nKey.Logout }));

    expect(signOut).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: AuthI18nKey.Logout }));

    expect(signOut).toHaveBeenCalledWith({ redirect: true, callbackUrl: '/' });
  });

  test('offers no Log out without authentication', async () => {
    await openMenu({ isEnableAuth: false });

    expect(screen.queryByRole('menuitem', { name: AuthI18nKey.Logout })).not.toBeInTheDocument();
  });

  test('offers no Log out while there is no session', async () => {
    vi.mocked(useSession).mockReturnValue({ data: null, status: 'unauthenticated', update: vi.fn() });

    await openMenu();

    expect(screen.getByRole('menu', { name: HeaderI18nKey.AccountSettings })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: AuthI18nKey.Logout })).not.toBeInTheDocument();
  });
});
