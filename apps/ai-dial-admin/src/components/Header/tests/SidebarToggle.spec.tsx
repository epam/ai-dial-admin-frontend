import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import SidebarToggle from '@/src/components/Header/SidebarToggle';
import { HeaderI18nKey } from '@/src/constants/i18n';
import { MAIN_MENU_ID } from '@/src/constants/main-layout';
import { useTheme } from '@/src/context/ThemeContext';
import { appContextMock } from '@/test-mocks/app-context';

describe('SidebarToggle', () => {
  test('shows the admin favicon until the collapsed toggle is hovered or keyboard-focused', async () => {
    vi.mocked(useTheme).mockReturnValueOnce({
      themesImageConfig: { 'admin-favicon': 'admin.svg', favicon: 'favicon.svg' },
    } as ReturnType<typeof useTheme>);
    const user = userEvent.setup();
    render(<SidebarToggle isCollapsed />);

    const toggle = screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar });
    const favicon = within(toggle).getByRole('presentation', { hidden: true });
    expect(favicon).toHaveAttribute('src', '/api/themes/admin.svg');
    expect(favicon).toHaveClass('group-hover:hidden', 'group-focus-visible:hidden');
    expect(toggle.querySelector('svg')).toHaveClass('hidden', 'group-hover:block', 'group-focus-visible:block');
    expect(toggle).toHaveAttribute('aria-controls', MAIN_MENU_ID);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    toggle.focus();
    await user.keyboard('{Enter}');
    expect(appContextMock.toggleSidebar).toHaveBeenCalledOnce();
  });

  test.each([
    [{ favicon: 'favicon.svg' }, '/api/themes/favicon.svg'],
    [undefined, '/favicon.ico'],
  ])('uses the existing favicon fallback', (themesImageConfig, expected) => {
    vi.mocked(useTheme).mockReturnValueOnce({ themesImageConfig } as ReturnType<typeof useTheme>);
    render(<SidebarToggle isCollapsed />);

    const toggle = screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar });
    expect(within(toggle).getByRole('presentation', { hidden: true })).toHaveAttribute('src', expected);
  });

  test('prevents expansion and explains the restriction during Try Out', async () => {
    appContextMock.use(() => ({ sidebar: { isTryOutOpen: true } }));
    const user = userEvent.setup();
    render(<SidebarToggle isCollapsed />);
    const toggle = screen.getByRole('button', { name: HeaderI18nKey.ToggleSidebar });
    expect(toggle).toHaveAttribute('aria-disabled', 'true');
    expect(toggle).toHaveAccessibleDescription(HeaderI18nKey.ToggleSidebarUnavailable);
    await user.click(toggle);
    expect(appContextMock.toggleSidebar).not.toHaveBeenCalled();
  });
});
