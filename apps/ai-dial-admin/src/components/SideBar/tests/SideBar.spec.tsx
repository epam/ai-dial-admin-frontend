import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { LOCAL_STORAGE_CENTRAL_WINDOW_KEY } from '@/src/constants/main-layout';
import { MenuI18nKey } from '@/src/constants/i18n';
import { SideBarOrientation } from '@/src/types/side-bar';
import Sidebar from '../SideBar';

const renderSidebar = (isSidebarOpen: boolean, itemComponent = <span>Menu</span>) =>
  render(<Sidebar isSidebarOpen={isSidebarOpen} side={SideBarOrientation.Left} itemComponent={itemComponent} />);

const getHandle = () => screen.getByRole('separator', { name: MenuI18nKey.ResizeNavigation });

describe('Sidebar', () => {
  test('renders its content with a resize handle when open', () => {
    renderSidebar(true);

    expect(screen.getByText('Menu')).toBeInTheDocument();
    expect(getHandle()).toBeInTheDocument();
  });

  test('restores the saved sidebar width', () => {
    localStorage.setItem(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, '340');
    renderSidebar(true);

    expect(getHandle()).toHaveAttribute('aria-valuenow', '340');
  });

  test('persists the width resized with the keyboard', async () => {
    localStorage.setItem(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, '300');
    const user = userEvent.setup();
    renderSidebar(true);

    getHandle().focus();
    await user.keyboard('{ArrowRight}');

    expect(Number(localStorage.getItem(LOCAL_STORAGE_CENTRAL_WINDOW_KEY))).toBeGreaterThan(300);
  });

  test('keeps the collapsed sidebar as a rail without a resize handle on desktop', () => {
    renderSidebar(false);

    expect(screen.getByText('Menu')).toBeInTheDocument();
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  test('preserves child state when the desktop sidebar collapses', async () => {
    const user = userEvent.setup();
    const itemComponent = <input aria-label="Sidebar input" />;
    const { rerender } = renderSidebar(true, itemComponent);

    await user.type(screen.getByRole('textbox', { name: 'Sidebar input' }), 'draft');
    rerender(<Sidebar isSidebarOpen={false} side={SideBarOrientation.Left} itemComponent={itemComponent} />);

    expect(screen.getByRole('textbox', { name: 'Sidebar input' })).toHaveValue('draft');
  });

  test('hides the collapsed sidebar on mobile', () => {
    vi.stubGlobal('innerWidth', 600);
    renderSidebar(false);

    expect(screen.queryByText('Menu')).not.toBeInTheDocument();
  });
});
