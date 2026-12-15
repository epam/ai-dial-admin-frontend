import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactNode, useEffect } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey, MenuI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import UsageLog from './UsageLog';

const purgeInfiniteCache = vi.fn();

vi.mock('@/src/app/[lang]/dashboards/actions', () => ({
  getDashboardData: vi.fn(() => Promise.resolve({ success: true, response: { headers: [], data: [] } })),
}));

// Stand-in for the real List — fires onGridReady synchronously so UsageLog's
// gridApiRef is populated and Refresh's purgeInfiniteCache call is observable
// (jsdom does not actually run ag-Grid).
vi.mock('@/src/components/UsageLog/List/List', () => ({
  default: (props: {
    listLabel?: string;
    isListingPage?: boolean;
    pageTitle?: string;
    pageActions?: ReactNode;
    pageTabs?: ReactNode;
    onGridReady?: (event: { api: unknown }) => void;
  }) => {
    useEffect(() => {
      props.onGridReady?.({ api: { purgeInfiniteCache } });
    }, [props]);
    if (props.isListingPage) {
      return (
        <>
          <header className="h-16 px-6">
            <h1>{props.pageTitle}</h1>
            {props.pageActions}
          </header>
          {props.pageTabs}
        </>
      );
    }
    return props.listLabel ? <h1>{props.listLabel}</h1> : null;
  },
}));

describe('UsageLog', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    purgeInfiniteCache.mockClear();
  });

  test('renders the Refresh button', () => {
    render(<UsageLog route={ApplicationRoute.UsageLog} />);
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Refresh })).toBeInTheDocument();
  });

  test('shows one page header before the source tabs', () => {
    render(<UsageLog route={ApplicationRoute.UsageLog} />);

    expect(screen.getAllByRole('heading', { level: 1, name: MenuI18nKey.UsageLog })).toHaveLength(1);
    const header = screen.getByRole('banner');
    expect(header).toHaveClass('h-16', 'px-6');
    expect(header).toContainElement(screen.getByRole('button', { name: ButtonsI18nKey.Refresh }));
    expect(header.nextElementSibling).toHaveClass('h-10');
    expect(header.nextElementSibling).toContainElement(screen.getByRole('tablist'));
  });

  test('clicking Refresh purges the infinite cache', async () => {
    render(<UsageLog route={ApplicationRoute.UsageLog} />);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Refresh }));
    expect(purgeInfiniteCache).toHaveBeenCalled();
  });

  test('renders UsageLog with a predefined entity', async () => {
    render(<UsageLog route={ApplicationRoute.Models} entityView={EntityViewTab.Traces} />);

    expect(await screen.findByRole('heading', { name: TabsI18nKey.Traces })).toBeInTheDocument();
    expect(screen.queryByRole('tab')).toBeFalsy();
  });

  test('renders TimeFilter component', async () => {
    render(<UsageLog route={ApplicationRoute.UsageLog} />);

    const menu = screen.getByText(/Last 2d/i);
    expect(menu).toBeInTheDocument();
    await user.click(menu);

    const menuItem = screen.getByText(/Last 1h/i);
    expect(menuItem).toBeInTheDocument();
    await user.click(menuItem);

    expect(screen.getByText(/Last 1h/i)).toBeInTheDocument();
  });
});
