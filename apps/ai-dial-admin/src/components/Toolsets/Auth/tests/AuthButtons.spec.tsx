import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ToolsetI18nKey } from '@/src/constants/i18n';
import { Toolset, ToolsetAuthCredentialLevel, ToolsetAuthStatus, ToolsetAuthType } from '@/src/models/dial/toolset';
import { ApplicationRoute } from '@/src/types/routes';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import AuthButtons from '../AuthButtons';

vi.mock('@/src/hooks/use-protected-request', () => ({
  useProtectedRequest:
    () =>
    (fn: (...args: unknown[]) => unknown, ...args: unknown[]) =>
      fn(...args),
}));

vi.mock('@/src/components/Toolsets/Auth/LoginPopup', () => ({
  default: ({ onLogin }: { onLogin: (levels: ToolsetAuthCredentialLevel[], apiKey: string) => void }) => (
    <button onClick={() => onLogin([ToolsetAuthCredentialLevel.USER], '')}>confirm-login</button>
  ),
}));

vi.mock('@/src/components/Toolsets/Auth/LogoutConfirmationPopup', () => ({
  default: ({ onConfirm }: { onConfirm: (levels: ToolsetAuthCredentialLevel[]) => void }) => (
    <button onClick={() => onConfirm([ToolsetAuthCredentialLevel.USER, ToolsetAuthCredentialLevel.GLOBAL])}>
      confirm-logout
    </button>
  ),
}));

const ok = { success: true };
const failure = { success: false, errorHeader: 'failed-header', errorMessage: 'failed-message' };

const toolsetWith = (levels: { user?: boolean; global?: boolean }): Toolset =>
  ({
    name: 'my-toolset',
    authSettings: {
      authenticationType: ToolsetAuthType.API_KEY,
      userLevelAuthStatus: levels.user ? ToolsetAuthStatus.SIGNED_IN : undefined,
      globalAuthStatus: levels.global ? ToolsetAuthStatus.SIGNED_IN : undefined,
    },
  }) as unknown as Toolset;

const authAction = () => vi.fn<ComponentProps<typeof AuthButtons>['signOutToolset']>();

const renderButtons = (
  selectedToolset: Toolset,
  options: {
    signOutToolset?: ReturnType<typeof authAction>;
    signInToolset?: ReturnType<typeof authAction>;
  } = {},
) => {
  const signOutToolset = options.signOutToolset ?? authAction().mockResolvedValue(ok);
  const signInToolset = options.signInToolset ?? authAction().mockResolvedValue(ok);
  const props = {
    view: ApplicationRoute.Toolsets,
    signInToolset,
    signOutToolset,
  };
  const result = render(<AuthButtons selectedToolset={selectedToolset} {...props} />);
  return { ...result, props, signOutToolset, signInToolset };
};

describe('AuthButtons — status refresh after login and logout', () => {
  test('refreshes the page instead of pushing the current URL after a successful single-level logout', async () => {
    const user = userEvent.setup();
    const { signOutToolset } = renderButtons(toolsetWith({ user: true }));

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogOut }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(signOutToolset).toHaveBeenCalledOnce();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
  });

  test('refreshes the page after a successful non-OAuth login', async () => {
    const user = userEvent.setup();
    const { signInToolset } = renderButtons(toolsetWith({}));

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogIn }));
    await user.click(screen.getByRole('button', { name: 'confirm-login' }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(signInToolset).toHaveBeenCalledOnce();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });

  test('still refreshes when only one of two levels signs out, and reports the failed level', async () => {
    const user = userEvent.setup();
    const signOutToolset = authAction().mockResolvedValueOnce(ok).mockResolvedValueOnce(failure);
    renderButtons(toolsetWith({ user: true, global: true }), { signOutToolset });

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogOut }));
    await user.click(screen.getByRole('button', { name: 'confirm-logout' }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(signOutToolset).toHaveBeenCalledTimes(2);
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(expect.objectContaining({ title: 'failed-header' }));
  });

  test('does not refresh when every level fails to sign out', async () => {
    const user = userEvent.setup();
    renderButtons(toolsetWith({ user: true }), { signOutToolset: authAction().mockResolvedValue(failure) });

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogOut }));

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(navigationMock.router.refresh).not.toHaveBeenCalled();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });
});
