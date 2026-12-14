import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from '../SideBar';
import { SideBarOrientation } from '@/src/types/side-bar';
import { ReactNode, Ref, useImperativeHandle } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { LOCAL_STORAGE_CENTRAL_WINDOW_KEY } from '@/src/constants/main-layout';

vi.mock('re-resizable', () => ({
  Resizable: ({
    children,
    size,
    ref,
    onResizeStop,
    enable,
  }: {
    children: ReactNode;
    size: { width: number };
    ref: Ref<{ resizable: { getClientRects: () => { width: number }[] } }>;
    onResizeStop: () => void;
    enable: { left: boolean; right: boolean };
  }) => {
    useImperativeHandle(ref, () => ({ resizable: { getClientRects: () => [{ width: 360 }] } }));
    return (
      <div style={{ width: size.width }}>
        {children}
        {(enable.left || enable.right) && <button onClick={onResizeStop}>Resize sidebar</button>}
      </div>
    );
  },
}));

describe('Sidebar', () => {
  test('renders left sidebar with content when open', () => {
    render(
      <Sidebar isSidebarOpen={true} side={SideBarOrientation.Left} itemComponent={<span>Sidebar Content</span>} />,
    );
    expect(screen.getByText('Sidebar Content')).toBeInTheDocument();
    expect(screen.getByText('Sidebar Content').parentElement?.parentElement).toHaveClass('lg:shadow-none');
  });

  test('renders right sidebar with content when open', () => {
    render(<Sidebar isSidebarOpen={true} side={SideBarOrientation.Right} itemComponent={<span>Right Content</span>} />);
    expect(screen.getByText('Right Content')).toBeInTheDocument();
    expect(screen.getByText('Right Content').parentElement?.parentElement).not.toHaveClass('lg:shadow-none');
  });

  test('restores the saved sidebar width', () => {
    localStorage.setItem(LOCAL_STORAGE_CENTRAL_WINDOW_KEY, '340');
    render(<Sidebar isSidebarOpen={true} side={SideBarOrientation.Left} itemComponent={<span>Menu</span>} />);

    expect(screen.getByText('Menu').parentElement?.parentElement?.parentElement).toHaveStyle({ width: '340px' });
  });

  test('persists the width when resizing stops', async () => {
    const user = userEvent.setup();
    render(<Sidebar isSidebarOpen={true} side={SideBarOrientation.Left} itemComponent={<span>Menu</span>} />);

    await user.click(screen.getByRole('button', { name: 'Resize sidebar' }));
    expect(localStorage.getItem(LOCAL_STORAGE_CENTRAL_WINDOW_KEY)).toBe('360');
  });

  test('keeps the collapsed sidebar visible on desktop', () => {
    render(<Sidebar isSidebarOpen={false} side={SideBarOrientation.Left} itemComponent={<span>Menu</span>} />);

    expect(screen.getByText('Menu').parentElement?.parentElement?.parentElement).toHaveStyle({ width: '64px' });
    expect(screen.queryByRole('button', { name: 'Resize sidebar' })).toBeNull();
  });

  test('preserves child state when the desktop sidebar collapses', async () => {
    const user = userEvent.setup();
    const itemComponent = <input aria-label="Sidebar input" />;
    const { rerender } = render(
      <Sidebar isSidebarOpen={true} side={SideBarOrientation.Left} itemComponent={itemComponent} />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Sidebar input' }), 'draft');
    rerender(<Sidebar isSidebarOpen={false} side={SideBarOrientation.Left} itemComponent={itemComponent} />);
    expect(screen.getByRole('textbox', { name: 'Sidebar input' })).toHaveValue('draft');
  });

  test('hides the collapsed sidebar on mobile', () => {
    vi.stubGlobal('innerWidth', 600);
    render(<Sidebar isSidebarOpen={false} side={SideBarOrientation.Left} itemComponent={<span>Menu</span>} />);

    expect(screen.queryByText('Menu')).toBeNull();
  });
});
