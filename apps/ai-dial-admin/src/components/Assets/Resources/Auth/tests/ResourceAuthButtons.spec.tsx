import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ToolsetI18nKey } from '@/src/constants/i18n';
import {
  DialToolsetResource,
  ToolsetAuthCredentialLevel,
  ToolsetAuthStatus,
  ToolsetAuthType,
} from '@/src/models/dial/resource';
import { ApplicationRoute } from '@/src/types/routes';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import ResourceAuthButtons from '../ResourceAuthButtons';

vi.mock('@/src/hooks/use-protected-request', () => ({
  useProtectedRequest:
    () =>
    (fn: (...args: unknown[]) => unknown, ...args: unknown[]) =>
      fn(...args),
}));

vi.mock('../ResourceLoginPopup', () => ({
  default: ({ onLogin }: { onLogin: (levels: ToolsetAuthCredentialLevel[], apiKey: string) => void }) => (
    <button onClick={() => onLogin([ToolsetAuthCredentialLevel.USER], '')}>confirm-login</button>
  ),
}));

vi.mock('../ResourceLogoutPopup', () => ({
  default: ({ onConfirm }: { onConfirm: (levels: ToolsetAuthCredentialLevel[]) => void }) => (
    <button onClick={() => onConfirm([ToolsetAuthCredentialLevel.USER, ToolsetAuthCredentialLevel.GLOBAL])}>
      confirm-logout
    </button>
  ),
}));

const originalLocation = window.location;

const toolset = (resource?: string): DialToolsetResource =>
  ({
    name: 'my-toolset',
    auth_settings: {
      authentication_type: ToolsetAuthType.OAUTH,
      client_id: 'client-id',
      authorization_endpoint: 'https://auth.example.com/authorize',
      resource,
    },
  }) as unknown as DialToolsetResource;

describe('ResourceAuthButtons — OAuth authorization URL', () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, origin: 'http://localhost', pathname: '/assets-toolsets', assign },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  const startLogin = async (selectedToolset: DialToolsetResource) => {
    const user = userEvent.setup();
    render(
      <ResourceAuthButtons
        view={ApplicationRoute.AssetsToolsets}
        selectedToolset={selectedToolset}
        signInToolset={vi.fn()}
        signOutToolset={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogIn }));
    await user.click(screen.getByRole('button', { name: 'confirm-login' }));
    return new URL(assign.mock.calls[0][0]);
  };

  test('adds the resource to the authorization URL when it is set', async () => {
    const url = await startLogin(toolset('https://mcp.example.com/mcp'));

    expect(url.searchParams.get('resource')).toBe('https://mcp.example.com/mcp');
    expect(url.searchParams.get('client_id')).toBe('client-id');
  });

  test.each([undefined, ''])('leaves the resource off the authorization URL when it is %j', async (resource) => {
    const url = await startLogin(toolset(resource));

    expect(url.searchParams.has('resource')).toBe(false);
  });
});

describe('ResourceAuthButtons — status refresh after login and logout', () => {
  const ok = { success: true };
  const failure = { success: false, errorHeader: 'failed-header', errorMessage: 'failed-message' };

  const toolsetWith = (levels: { user?: boolean; global?: boolean }): DialToolsetResource =>
    ({
      name: 'my-toolset',
      auth_settings: {
        authentication_type: ToolsetAuthType.API_KEY,
        user_level_auth_status: levels.user ? ToolsetAuthStatus.SIGNED_IN : undefined,
        global_auth_status: levels.global ? ToolsetAuthStatus.SIGNED_IN : undefined,
      },
    }) as unknown as DialToolsetResource;

  const renderButtons = (
    selectedToolset: DialToolsetResource,
    signOutToolset = vi.fn().mockResolvedValue(ok),
    signInToolset = vi.fn().mockResolvedValue(ok),
  ) => {
    render(
      <ResourceAuthButtons
        view={ApplicationRoute.AssetsToolsets}
        selectedToolset={selectedToolset}
        signInToolset={signInToolset}
        signOutToolset={signOutToolset}
      />,
    );
    return { signOutToolset, signInToolset };
  };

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
    const signOutToolset = vi.fn().mockResolvedValueOnce(ok).mockResolvedValueOnce(failure);
    renderButtons(toolsetWith({ user: true, global: true }), signOutToolset);

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogOut }));
    await user.click(screen.getByRole('button', { name: 'confirm-logout' }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(signOutToolset).toHaveBeenCalledTimes(2);
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(expect.objectContaining({ title: 'failed-header' }));
  });

  test('does not refresh when every level fails to sign out', async () => {
    const user = userEvent.setup();
    const signOutToolset = vi.fn().mockResolvedValue(failure);
    renderButtons(toolsetWith({ user: true }), signOutToolset);

    await user.click(screen.getByRole('button', { name: ToolsetI18nKey.LogOut }));

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(navigationMock.router.refresh).not.toHaveBeenCalled();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });
});
