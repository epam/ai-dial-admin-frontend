import { appContextMock } from '@/test-mocks/app-context';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { HeaderI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { MAIN_MENU_ID } from '@/src/constants/main-layout';
import { useTheme } from '@/src/context/ThemeContext';
import { UnitNamespace } from '@/src/models/user-access';
import { navigationMock } from '@/test-mocks/navigation';

import MenuContent from '../MenuContent';

beforeEach(() => {
  navigationMock.setPathname('/en/home');
});

const adminApiEnabled = { value: true };
const fullAdmin = { value: true };
const unitMode = { isUnitMode: false, readable: new Set<UnitNamespace>() };
beforeEach(() => {
  appContextMock.use(() => ({
    featureFlags: { adminApiEnabled: adminApiEnabled.value },
    isFullAdmin: fullAdmin.value,
    isUnitMode: unitMode.isUnitMode,
    canReadNamespace: (namespace: UnitNamespace) => unitMode.readable.has(namespace),
  }));
});

const renderMenu = (isSidebarOpen: boolean) =>
  render(<MenuContent disableMenuItems={[]} isSidebarOpen={isSidebarOpen} appName="DIAL Admin" />);

describe('MenuContent — desktop header', () => {
  test('shows the themed home logo and the accessible sidebar toggle when expanded', async () => {
    vi.mocked(useTheme).mockReturnValueOnce({ currentThemeLogo: 'admin-logo.svg' } as ReturnType<typeof useTheme>);
    appContextMock.set({ sidebarOpen: true });
    const user = userEvent.setup();
    renderMenu(true);

    expect(screen.getByRole('img', { name: 'DIAL Admin' }).closest('a')).toHaveAttribute('href', '/');
    const toggle = screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', MAIN_MENU_ID);
    expect(toggle.parentElement).toHaveClass('h-16', 'hidden', 'lg:flex', 'justify-between');
    await user.click(toggle);
    expect(appContextMock.toggleSidebar).toHaveBeenCalledOnce();
  });

  test('shows only the toggle in the collapsed desktop header', () => {
    renderMenu(false);

    const toggle = screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle.parentElement).toHaveClass('justify-center');
    expect(screen.queryByRole('img', { name: 'DIAL Admin' })).toBeNull();
  });

  test('toggles the collapsed sidebar with the keyboard', async () => {
    const user = userEvent.setup();
    renderMenu(false);

    screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar }).focus();
    await user.keyboard('{Enter}');
    expect(appContextMock.toggleSidebar).toHaveBeenCalledOnce();
  });

  test('keeps the toggle when the theme has no logo', () => {
    renderMenu(true);

    expect(screen.queryByRole('img', { name: 'DIAL Admin' })).toBeNull();
    expect(screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar })).toBeInTheDocument();
  });
});

describe('MenuContent — Import/Export actions', () => {
  beforeEach(() => {
    adminApiEnabled.value = true;
  });

  test('renders Import/Export config actions when the admin API is enabled', () => {
    renderMenu(true);

    expect(screen.getByRole('link', { name: MenuI18nKey.ImportConfig })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MenuI18nKey.ExportConfig })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MenuI18nKey.SystemProperties })).toBeInTheDocument();
  });

  test('hides Import/Export config actions in the expanded bar when the admin API is disabled', () => {
    adminApiEnabled.value = false;
    renderMenu(true);

    expect(screen.queryByRole('link', { name: MenuI18nKey.ImportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.ExportConfig })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: MenuI18nKey.SystemProperties })).toBeInTheDocument();
  });

  test('hides Import/Export config actions in the collapsed dropdown when the admin API is disabled', () => {
    adminApiEnabled.value = false;
    renderMenu(false);

    expect(screen.queryByRole('link', { name: MenuI18nKey.ImportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.ExportConfig })).not.toBeInTheDocument();
  });
});

describe('MenuContent — footer pages', () => {
  beforeEach(() => {
    adminApiEnabled.value = true;
  });

  test('marks the footer page the user is on as the current page', () => {
    navigationMock.setPathname('/en/import-config');
    renderMenu(true);

    expect(screen.getByRole('link', { name: MenuI18nKey.ImportConfig })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: MenuI18nKey.ExportConfig })).not.toHaveAttribute('aria-current');
  });

  test('places the avatar before the actions in the expanded desktop footer', () => {
    renderMenu(true);

    const footer = screen.getByRole('navigation', { name: MenuI18nKey.MainNavigation }).nextElementSibling;
    expect(footer).toHaveClass('lg:shadow-xs', 'lg:justify-between');
    expect(footer?.lastElementChild).toHaveClass('lg:order-first');
    expect(footer?.lastElementChild).toContainElement(
      screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }),
    );
    expect(footer?.firstElementChild).toContainElement(screen.getByRole('link', { name: MenuI18nKey.ImportConfig }));
    expect(footer?.firstElementChild).toContainElement(screen.getByRole('link', { name: MenuI18nKey.ExportConfig }));
    expect(footer?.firstElementChild).toContainElement(
      screen.getByRole('link', { name: MenuI18nKey.SystemProperties }),
    );
  });

  test('places the avatar after the actions in the collapsed desktop footer', () => {
    renderMenu(false);

    const footer = screen.getByRole('navigation', { name: MenuI18nKey.MainNavigation }).nextElementSibling;
    expect(footer).toHaveClass('lg:shadow-xs', 'flex-col');
    expect(footer?.lastElementChild).not.toHaveClass('lg:order-first');
    expect(footer?.lastElementChild).toContainElement(
      screen.getByRole('button', { name: HeaderI18nKey.AccountSettings }),
    );
    expect(footer?.firstElementChild).toHaveClass('flex-col');
    expect(
      within(footer as HTMLElement)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label')),
    ).toEqual([MenuI18nKey.ImportConfig, MenuI18nKey.ExportConfig, MenuI18nKey.SystemProperties]);
  });

  test('renders a single navigation when collapsed', () => {
    renderMenu(false);

    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    expect(screen.getByRole('navigation', { name: MenuI18nKey.MainNavigation })).toBeInTheDocument();
  });
});

describe('MenuContent — non-full admin', () => {
  beforeEach(() => {
    adminApiEnabled.value = true;
    fullAdmin.value = false;
  });

  afterEach(() => {
    fullAdmin.value = true;
  });

  test.each([true, false])(
    'hides Import, Export and System properties actions when the sidebar open state is %s',
    (isSidebarOpen) => {
      renderMenu(isSidebarOpen);

      expect(screen.queryByRole('link', { name: MenuI18nKey.ImportConfig })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: MenuI18nKey.ExportConfig })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: MenuI18nKey.SystemProperties })).not.toBeInTheDocument();
    },
  );
});

describe('MenuContent — unit mode', () => {
  beforeEach(() => {
    adminApiEnabled.value = true;
    unitMode.isUnitMode = true;
    unitMode.readable = new Set([UnitNamespace.PROMPTS]);
  });

  afterEach(() => {
    unitMode.isUnitMode = false;
    unitMode.readable = new Set();
  });

  test('hides Folders when only org units are readable', () => {
    unitMode.readable = new Set([UnitNamespace.ORG_UNITS]);
    renderMenu(true);

    expect(screen.queryByRole('link', { name: MenuI18nKey.FoldersStorage })).not.toBeInTheDocument();
  });

  test('shows Folders when role assignments are readable', () => {
    unitMode.readable = new Set([UnitNamespace.ROLE_ASSIGNMENTS]);
    renderMenu(true);

    expect(screen.getByRole('link', { name: MenuI18nKey.FoldersStorage })).toBeInTheDocument();
  });

  test('hides the admin Import, Export and System properties actions', () => {
    renderMenu(true);

    expect(screen.queryByRole('link', { name: MenuI18nKey.ImportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.ExportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.SystemProperties })).not.toBeInTheDocument();
  });

  test('offers only the sections whose namespace is readable', () => {
    renderMenu(true);

    expect(screen.getByRole('link', { name: MenuI18nKey.Prompts })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.Files })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.PlatformModels })).not.toBeInTheDocument();
  });
});
