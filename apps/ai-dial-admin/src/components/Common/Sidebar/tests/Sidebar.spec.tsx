import { appContextMock } from '@/test-mocks/app-context';
import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppContextType, useAppContext } from '@/src/context/AppContext';

import Sidebar from '@/src/components/Common/Sidebar/Sidebar';
import { SidebarPosition } from '@/src/components/Common/Sidebar/models';

beforeEach(() => {
  appContextMock.use(() => {
    return { sidebar: { show: true, content: <div>content</div>, position: SidebarPosition.Right } };
  });
});

describe('Sidebar', () => {
  test('should render Sidebar component', () => {
    render(<Sidebar />);

    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  test('should not render Sidebar content', () => {
    vi.mocked(useAppContext).mockReturnValue({
      sidebar: { show: false, content: null, position: SidebarPosition.Right },
    } as AppContextType);

    render(<Sidebar />);

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  test('moves focus to the Try Out close control', () => {
    appContextMock.use(() => ({
      sidebar: {
        show: true,
        isTryOutOpen: true,
        content: (
          <span data-try-out-close>
            <button>Close Try Out</button>
          </span>
        ),
        position: SidebarPosition.Right,
      },
    }));
    render(<Sidebar />);
    expect(screen.getByRole('button', { name: 'Close Try Out' })).toHaveFocus();
  });
});
