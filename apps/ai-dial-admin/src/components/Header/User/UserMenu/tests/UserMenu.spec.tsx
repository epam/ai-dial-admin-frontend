import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn, signOut, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AuthI18nKey, ButtonsI18nKey, HeaderI18nKey, SettingsModalI18nKey } from '@/src/constants/i18n';

import UserMenu from '@/src/components/Header/User/UserMenu/UserMenu';

describe('UserMenu', () => {
  const openMenu = async () => {
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth />);
    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
  };

  beforeEach(() => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { name: 'Dana Kim', email: 'dana@example.com' }, expires: '' },
      status: 'authenticated',
      update: vi.fn(),
    });
  });

  test('shows the user name and email in the menu header', async () => {
    await openMenu();

    expect(await screen.findByText('dana@example.com')).toBeTruthy();
    expect(screen.getByText('Dana Kim')).toBeTruthy();
  });

  test('omits the email line when the session has no email', async () => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { name: 'Dana Kim' }, expires: '' },
      status: 'authenticated',
      update: vi.fn(),
    });

    await openMenu();

    expect(await screen.findByText('Dana Kim')).toBeTruthy();
    expect(screen.queryByText('dana@example.com')).toBeNull();
  });

  test('opens and closes the account menu from the sidebar', async () => {
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth isInSidebar />);

    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
    expect(await screen.findByText('dana@example.com')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Close }));
    expect(screen.queryByText('dana@example.com')).toBeNull();
  });

  test('closes an open menu when the viewport crosses the mobile breakpoint', async () => {
    vi.stubGlobal('innerWidth', 1200);
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth isInSidebar />);

    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
    expect(await screen.findByText('dana@example.com')).toBeTruthy();
    vi.stubGlobal('innerWidth', 800);
    act(() => window.dispatchEvent(new Event('resize')));

    expect(screen.queryByText('dana@example.com')).toBeNull();
    expect(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings })).toBeTruthy();
  });

  test('opens settings from the sidebar account menu', async () => {
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth isInSidebar />);
    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
    await user.click(await screen.findByRole('menuitem', { name: SettingsModalI18nKey.Settings }));

    expect(await screen.findByText(SettingsModalI18nKey.Theme)).toBeTruthy();
  });

  test('confirms logout from the sidebar account menu', async () => {
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth isInSidebar />);
    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
    await user.click(await screen.findByRole('menuitem', { name: AuthI18nKey.Logout }));
    await user.click(await screen.findByRole('button', { name: AuthI18nKey.Logout }));

    expect(signOut).toHaveBeenCalledWith({ redirect: true, callbackUrl: '/' });
  });

  test('starts sign-in from the sidebar account menu without a session', async () => {
    vi.mocked(useSession).mockReturnValue({ data: null, status: 'unauthenticated', update: vi.fn() });
    const user = userEvent.setup();
    render(<UserMenu isEnableAuth isInSidebar />);
    await user.click(screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }));
    await user.click(await screen.findByRole('menuitem', { name: AuthI18nKey.Login }));

    expect(signIn).toHaveBeenCalledWith('azure-ad', { redirect: true });
  });
});
