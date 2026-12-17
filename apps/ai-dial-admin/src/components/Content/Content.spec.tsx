import { appContextMock } from '@/test-mocks/app-context';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { getAppProcessStatus, getBeVersion, getCoreVersions } from '@/src/app/actions';
import { SidebarPosition } from '@/src/components/Common/Sidebar/models';
import { MenuI18nKey } from '@/src/constants/i18n';
import { useVersionInfo } from '@/src/context/VersionContext';
import { navigationMock } from '@/test-mocks/navigation';
import Content from './Content';

vi.mock('@/src/app/actions', () => ({
  getAppProcessStatus: vi.fn().mockResolvedValue({ response: { success: true, errors: [] } }),
  getCoreVersions: vi.fn().mockResolvedValue({ response: undefined }),
  getBeVersion: vi.fn().mockResolvedValue('1.0.0'),
  setCoreVersion: vi.fn(),
}));

const adminApiEnabled = { value: true };
const sidebarState = { value: { show: false, position: SidebarPosition.Right } };
const VersionProbe = () => {
  const versionInfo = useVersionInfo();
  return (
    <span>{`version:${versionInfo?.coreVersions?.autoDetectedVersion ?? 'none'};backend:${versionInfo?.beVersion ?? 'none'};core-only:${versionInfo?.isOnlyFE}`}</span>
  );
};
beforeEach(() => {
  appContextMock.use(() => ({
    sidebar: sidebarState.value,
    featureFlags: { adminApiEnabled: adminApiEnabled.value },
  }));
});

describe('Content', () => {
  beforeEach(() => {
    adminApiEnabled.value = true;
    sidebarState.value = { show: false, position: SidebarPosition.Right };
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('renders children', () => {
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  test('omits the separate mobile breadcrumb on a detail page', () => {
    vi.stubGlobal('innerWidth', 800);
    navigationMock.setPathname('/models/1');
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    expect(screen.queryByRole('link', { name: MenuI18nKey.Models })).toBeNull();
  });

  test('keeps mobile breadcrumbs for listings and Analytics pages without a detail header', () => {
    vi.stubGlobal('innerWidth', 800);
    navigationMock.setPathname('/models');
    const { unmount } = render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );
    expect(screen.getByText(MenuI18nKey.Models)).toBeInTheDocument();
    unmount();

    navigationMock.setPathname('/queries/1');
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );
    expect(screen.getByText(MenuI18nKey.Queries)).toBeInTheDocument();
  });

  // An Analytics table, pipeline or session page carries its trail in its own detail header.
  test('leaves the trail of an Analytics detail page to its detail header on mobile', () => {
    vi.stubGlobal('innerWidth', 800);
    navigationMock.setPathname('/pipelines/1');
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );
    expect(screen.getByText('Test Content')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: MenuI18nKey.Pipelines })).toBeNull();
  });

  test('does not render route breadcrumbs in the desktop content area', () => {
    vi.stubGlobal('innerWidth', 1200);
    navigationMock.setPathname('/models/1');
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    expect(screen.queryByRole('link', { name: MenuI18nKey.Models })).toBeNull();
  });

  test('clips the shell without making it scrollable', () => {
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    const shell = screen.getByText('Test Content').closest('.overflow-clip');
    expect(shell).toBeInTheDocument();
    expect(shell).toHaveClass('relative', 'min-h-0');
    expect(document.querySelector('.overflow-hidden')).toBeNull();
  });

  test('does not add outer padding to the page slot', () => {
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    const slot = screen.getByText('Test Content').parentElement?.parentElement;
    expect(slot).toHaveClass('h-full', 'min-w-0', 'flex-1');
    ['px-4', 'pt-4', 'pb-4', 'md:px-6', 'md:pt-6', 'md:pb-6'].forEach((className) => {
      expect(slot).not.toHaveClass(className);
    });
  });

  test('keeps the page slot unpadded while the bottom sidebar is open', () => {
    sidebarState.value = { show: true, position: SidebarPosition.Bottom };
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    const slot = screen.getByText('Test Content').parentElement?.parentElement;
    ['px-4', 'pt-4', 'pb-4', 'md:px-6', 'md:pt-6', 'md:pb-6'].forEach((className) => {
      expect(slot).not.toHaveClass(className);
    });
  });

  test('provides version data and polls status/core-version/BE-version when the admin API is enabled', async () => {
    render(
      <Content>
        <VersionProbe />
      </Content>,
    );

    expect(await screen.findByText(/backend:1\.0\.0;core-only:false/)).toBeInTheDocument();
    expect(screen.queryByText(/Admin: \[FE\]/)).toBeNull();
    await vi.waitFor(() => expect(getAppProcessStatus).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(getCoreVersions).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(getBeVersion).toHaveBeenCalledOnce());
  });

  test('provides Core-only version data without polling the admin backend', async () => {
    adminApiEnabled.value = false;
    (getCoreVersions as any).mockResolvedValue({ response: { autoDetectedVersion: '1.2.3' } });
    render(
      <Content>
        <VersionProbe />
      </Content>,
    );

    expect(await screen.findByText(/version:1\.2\.3;backend:none;core-only:true/)).toBeInTheDocument();
    expect(screen.queryByText(/Admin: \[FE\]/)).toBeNull();
    await vi.waitFor(() => expect(getCoreVersions).toHaveBeenCalledOnce());
    expect(getAppProcessStatus).not.toHaveBeenCalled();
    expect(getBeVersion).not.toHaveBeenCalled();
  });

  test('refreshes Core version on the configured interval when the admin API is disabled', async () => {
    vi.useFakeTimers();
    adminApiEnabled.value = false;
    render(
      <Content>
        <div>Test Content</div>
      </Content>,
    );

    expect(getCoreVersions).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(getCoreVersions).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });
});
