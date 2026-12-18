import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { AppContextProvider, useAppContext } from '@/src/context/AppContext';
import { FeatureFlags } from '@/src/models/feature-flags';
import { LOCAL_STORAGE_SIDEBAR_OPEN_KEY } from '@/src/constants/main-layout';
import { AccessMode, AdminAccess, UnitAction, UnitNamespace, UserAccess, UserOrgUnit } from '@/src/models/user-access';

vi.unmock('@/src/context/AppContext');

const featureFlags = { adminApiEnabled: true } as FeatureFlags;

const unit = (folder: string, permissions: UserOrgUnit['permissions']): UserOrgUnit => ({
  id: folder,
  name: folder,
  displayName: folder,
  path: folder.replace(/\/$/, ''),
  folder,
  roles: [],
  permissions,
});

const UNIT_ACCESS: UserAccess = {
  mode: AccessMode.UNIT,
  adminAccess: AdminAccess.NONE,
  units: [unit('public/Acme/Risk/', { [UnitNamespace.APPLICATIONS]: [UnitAction.READ, UnitAction.WRITE] })],
};

const renderContext = (userAccess?: UserAccess) =>
  renderHook(() => useAppContext(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <AppContextProvider featureFlags={featureFlags} userAccess={userAccess}>
        {children}
      </AppContextProvider>
    ),
  }).result.current;

describe('AppContext — access', () => {
  test('treats the caller as a full admin when no access is supplied', () => {
    const context = renderContext();

    expect(context.isFullAdmin).toBe(true);
    expect(context.isUnitMode).toBe(false);
    expect(context.isReadOnlyAdmin).toBe(false);
  });

  test('is a full admin who may read and write anywhere for adminAccess FULL', () => {
    const context = renderContext({ mode: AccessMode.FULL, adminAccess: AdminAccess.FULL, units: [] });

    expect(context.isFullAdmin).toBe(true);
    expect(context.canReadNamespace(UnitNamespace.PROMPTS)).toBe(true);
    expect(context.canWriteAt(UnitNamespace.PROMPTS, 'public/Anywhere/')).toBe(true);
  });

  test('is neither full admin nor read-only in unit mode', () => {
    const context = renderContext(UNIT_ACCESS);

    expect(context.isFullAdmin).toBe(false);
    expect(context.isUnitMode).toBe(true);
    expect(context.isReadOnlyAdmin).toBe(false);
  });

  test('follows the unit grants for reads and writes in unit mode', () => {
    const context = renderContext(UNIT_ACCESS);

    expect(context.canReadNamespace(UnitNamespace.APPLICATIONS)).toBe(true);
    expect(context.canReadNamespace(UnitNamespace.PROMPTS)).toBe(false);
    expect(context.canWriteAt(UnitNamespace.APPLICATIONS, 'public/Acme/Risk/app/')).toBe(true);
    expect(context.canWriteAt(UnitNamespace.APPLICATIONS, 'public/Acme/')).toBe(false);
  });

  test('is read-only, not full, when Core reports READ_ONLY', () => {
    const context = renderContext({ mode: AccessMode.FULL, adminAccess: AdminAccess.READ_ONLY, units: [] });

    expect(context.isReadOnlyAdmin).toBe(true);
    expect(context.isFullAdmin).toBe(false);
    expect(context.canWriteAt(UnitNamespace.PROMPTS, 'public/Acme/')).toBe(false);
  });
});

describe('AppContext — sidebar', () => {
  test('restores and persists the sidebar open state', () => {
    localStorage.setItem(LOCAL_STORAGE_SIDEBAR_OPEN_KEY, 'false');
    const { result } = renderHook(() => useAppContext(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AppContextProvider featureFlags={featureFlags}>{children}</AppContextProvider>
      ),
    });

    expect(result.current.sidebarOpen).toBe(false);
    act(() => result.current.toggleSidebar());
    expect(result.current.sidebarOpen).toBe(true);
    expect(localStorage.getItem(LOCAL_STORAGE_SIDEBAR_OPEN_KEY)).toBe('true');
  });

  test.each(['true', 'false'])('keeps the %s navigation preference during Try Out', (preference) => {
    localStorage.setItem(LOCAL_STORAGE_SIDEBAR_OPEN_KEY, preference);
    const { result } = renderHook(() => useAppContext(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AppContextProvider featureFlags={featureFlags}>{children}</AppContextProvider>
      ),
    });
    const owner = Symbol('owner');
    act(() => result.current.sidebar.showTryOutSidebar(<div>Try Out</div>, 'panel', owner));
    expect(result.current.sidebarOpen).toBe(false);
    expect(result.current.sidebar.isTryOutOpen).toBe(true);
    act(() => result.current.toggleSidebar());
    expect(localStorage.getItem(LOCAL_STORAGE_SIDEBAR_OPEN_KEY)).toBe(preference);
    act(() => result.current.sidebar.closeTryOutSidebar(owner));
    expect(result.current.sidebarOpen).toBe(preference === 'true');
    expect(result.current.sidebar.isTryOutOpen).toBe(false);
  });

  test('ignores stale owners and restores navigation when another panel replaces Try Out', () => {
    localStorage.setItem(LOCAL_STORAGE_SIDEBAR_OPEN_KEY, 'true');
    const { result } = renderHook(() => useAppContext(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AppContextProvider featureFlags={featureFlags}>{children}</AppContextProvider>
      ),
    });
    const first = Symbol('first');
    const second = Symbol('second');
    act(() => result.current.sidebar.showTryOutSidebar(<div>first</div>, 'panel', first));
    act(() => result.current.sidebar.showTryOutSidebar(<div>second</div>, 'panel', second));
    act(() => result.current.sidebar.closeTryOutSidebar(first));
    expect(result.current.sidebar.isTryOutOpen).toBe(true);
    act(() => result.current.sidebar.showSidebar(<div>other</div>));
    expect(result.current.sidebar.isTryOutOpen).toBe(false);
    expect(result.current.sidebarOpen).toBe(true);
    act(() => result.current.sidebar.closeTryOutSidebar(second));
    expect(result.current.sidebar.show).toBe(true);
  });

  test('returns focus to the visible trigger after closing Try Out', async () => {
    render(
      <>
        <button>Open</button>
        <button>Panel</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    vi.spyOn(trigger, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList);
    trigger.focus();
    const { result } = renderHook(() => useAppContext(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AppContextProvider featureFlags={featureFlags}>{children}</AppContextProvider>
      ),
    });
    const owner = Symbol('owner');
    act(() => result.current.sidebar.showTryOutSidebar(<div>Try Out</div>, 'panel', owner));
    screen.getByRole('button', { name: 'Panel' }).focus();
    act(() => result.current.sidebar.closeTryOutSidebar(owner));
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
