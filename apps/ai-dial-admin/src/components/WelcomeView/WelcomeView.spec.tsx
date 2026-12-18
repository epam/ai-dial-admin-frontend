import { appContextMock } from '@/test-mocks/app-context';
import { MenuI18nKey, ReadOnlyI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { WelcomeViewI18nKey } from './i18n';
import WelcomeView from './WelcomeView';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { navigationMock } from '@/test-mocks/navigation';
import { UnitNamespace } from '@/src/models/user-access';

const sources = { adminApiEnabled: true, deploymentsEnabled: false, analyticsEnabled: false };
const fullAdmin = { value: true };
beforeEach(() => {
  appContextMock.use(() => ({
    featureFlags: { ...sources },
    isFullAdmin: fullAdmin.value,
  }));
});

describe('WelcomeView', () => {
  beforeEach(() => {
    vi.stubGlobal('open', vi.fn());
    appContextMock.set({ isReadOnlyAdmin: false });
    sources.adminApiEnabled = true;
    sources.deploymentsEnabled = false;
    sources.analyticsEnabled = false;
    fullAdmin.value = true;
  });

  test('renders read-only banner for read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    fullAdmin.value = false;
    render(<WelcomeView disableMenuItems={[]} dialLink="link" docLink="link" />);

    expect(screen.getByText(ReadOnlyI18nKey.BannerTitle)).toBeInTheDocument();
    expect(screen.getByText(ReadOnlyI18nKey.Description)).toBeInTheDocument();
  });

  test('omits disabled destinations and feature-gated groups', () => {
    render(<WelcomeView disableMenuItems={['platformmodels']} />);

    const destinations = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(destinations).not.toContain(ApplicationRoute.PlatformModels);
    expect(destinations).not.toContain(ApplicationRoute.AnalyticsQueries);
    expect(destinations).toContain(ApplicationRoute.AssetsApplications);
  });

  test('shows only readable unit-mode destinations', () => {
    appContextMock.set({
      isUnitMode: true,
      canReadNamespace: (namespace) => namespace === UnitNamespace.APPLICATIONS,
    });
    render(<WelcomeView disableMenuItems={[]} />);

    const destinations = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(destinations.length).toBeGreaterThan(0);
    expect(destinations.every((destination) => destination === ApplicationRoute.AssetsApplications)).toBe(true);
    expect(screen.queryByText(MenuI18nKey.Artifacts)).not.toBeInTheDocument();
  });

  test('renders the launchpad and links shortcuts to available routes', () => {
    render(<WelcomeView disableMenuItems={[]} />);

    expect(screen.getByRole('heading', { name: WelcomeViewI18nKey.Title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: WelcomeViewI18nKey.AdminTools })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: WelcomeViewI18nKey.Shortcuts })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: WelcomeViewI18nKey.SiteMap })).toBeInTheDocument();
    expect(
      screen.getAllByRole('link').some((link) => link.getAttribute('href') === ApplicationRoute.PlatformModels),
    ).toBe(true);
  });

  test('uses descriptive copy for deployments and analytics groups', () => {
    sources.deploymentsEnabled = true;
    sources.analyticsEnabled = true;
    render(<WelcomeView disableMenuItems={[]} />);

    expect(screen.getByText(MenuI18nKey.DeploymentsDescription)).toBeInTheDocument();
    expect(screen.getByText(MenuI18nKey.AnalyticsDescription)).toBeInTheDocument();
  });

  test('uses shadows instead of borders for homepage surfaces', () => {
    render(<WelcomeView disableMenuItems={[]} />);
    const header = screen.getByRole('heading', { name: WelcomeViewI18nKey.Title }).closest('section');
    const shortcuts = screen.getByRole('heading', { name: WelcomeViewI18nKey.Shortcuts }).closest('section');
    const tools = screen.getByRole('heading', { name: WelcomeViewI18nKey.AdminTools }).closest('section');
    const group = screen.getByRole('heading', { name: MenuI18nKey.AiGateway }).parentElement?.parentElement;
    expect(header).not.toBeNull();
    expect(shortcuts).not.toBeNull();
    expect(tools).not.toBeNull();
    expect(group).toBeTruthy();
    [
      header!,
      within(shortcuts!).getAllByRole('link')[0],
      within(tools!).getByRole('button', { name: MenuI18nKey.SystemProperties }),
      group!,
    ].forEach((surface) => {
      expect(surface).toHaveClass('shadow-md');
      expect(surface).not.toHaveClass('border');
    });
  });

  test('filters groups by translated name, description, and destination without removing links', () => {
    render(<WelcomeView disableMenuItems={[]} />);
    const search = screen.getByRole('searchbox', { name: WelcomeViewI18nKey.Search });

    fireEvent.change(search, { target: { value: `  ${MenuI18nKey.Artifacts.toUpperCase()}  ` } });
    expect(screen.getByRole('heading', { name: MenuI18nKey.Artifacts })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: MenuI18nKey.AiGateway })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: MenuI18nKey.ArtifactsDescription } });
    expect(screen.getByRole('heading', { name: MenuI18nKey.Artifacts })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: MenuI18nKey.Files } });
    expect(screen.getByRole('heading', { name: MenuI18nKey.Artifacts })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MenuI18nKey.Prompts })).toHaveAttribute('href', ApplicationRoute.Prompts);
    expect(
      screen.getAllByRole('link').some((link) => link.getAttribute('href') === ApplicationRoute.PlatformModels),
    ).toBe(true);

    fireEvent.change(search, { target: { value: 'not a destination' } });
    expect(screen.getByRole('status')).toHaveTextContent(WelcomeViewI18nKey.NoResults);

    fireEvent.change(search, { target: { value: '' } });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: MenuI18nKey.AiGateway })).toBeInTheDocument();
  });

  test('does not restore disabled destinations through search', () => {
    render(<WelcomeView disableMenuItems={['files']} />);

    fireEvent.change(screen.getByRole('searchbox', { name: WelcomeViewI18nKey.Search }), {
      target: { value: MenuI18nKey.Files },
    });
    expect(screen.getByRole('status')).toHaveTextContent(WelcomeViewI18nKey.NoResults);
    expect(screen.queryByRole('link', { name: MenuI18nKey.Files })).not.toBeInTheDocument();
  });

  test('omits shortcuts and shows an empty state when no unit destinations are readable', () => {
    appContextMock.set({ isUnitMode: true, canReadNamespace: () => false });
    render(<WelcomeView disableMenuItems={[]} />);

    expect(screen.queryByRole('heading', { name: WelcomeViewI18nKey.Shortcuts })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(WelcomeViewI18nKey.NoResults);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  test('hides Import, Export and System properties quick actions for a non-full admin', () => {
    fullAdmin.value = false;
    render(<WelcomeView disableMenuItems={[]} dialLink="link" docLink="link" />);

    expect(screen.queryByText(MenuI18nKey.ImportConfig)).not.toBeInTheDocument();
    expect(screen.queryByText(MenuI18nKey.ExportConfig)).not.toBeInTheDocument();
    expect(screen.queryByText(MenuI18nKey.SystemProperties)).not.toBeInTheDocument();
  });

  test('hides Import/Export quick actions when the admin API is disabled', () => {
    sources.adminApiEnabled = false;
    render(<WelcomeView disableMenuItems={[]} dialLink="link" docLink="link" />);

    expect(screen.queryByText(MenuI18nKey.ImportConfig)).not.toBeInTheDocument();
    expect(screen.queryByText(MenuI18nKey.ExportConfig)).not.toBeInTheDocument();
    expect(screen.getByText(MenuI18nKey.SystemProperties)).toBeInTheDocument();
  });

  test.each([
    [false, false, false, false],
    [true, false, false, true],
    [false, true, false, true],
    [false, false, true, true],
    [true, true, false, true],
    [true, false, true, true],
    [false, true, true, true],
    [true, true, true, true],
  ])(
    'gates transfer tools by enabled sources (%s, %s, %s)',
    (adminApiEnabled, deploymentsEnabled, analyticsEnabled, visible) => {
      sources.adminApiEnabled = adminApiEnabled;
      sources.deploymentsEnabled = deploymentsEnabled;
      sources.analyticsEnabled = analyticsEnabled;
      render(<WelcomeView disableMenuItems={[]} />);

      expect(screen.queryByRole('button', { name: MenuI18nKey.ImportConfig }) != null).toBe(visible);
      expect(screen.queryByRole('button', { name: MenuI18nKey.ExportConfig }) != null).toBe(visible);
      expect(screen.getByRole('button', { name: MenuI18nKey.SystemProperties })).toBeInTheDocument();
    },
  );

  test('hides administrator tools in unit mode even for a full administrator', () => {
    appContextMock.set({ isUnitMode: true });
    render(<WelcomeView disableMenuItems={[]} />);

    expect(screen.queryByRole('heading', { name: WelcomeViewI18nKey.AdminTools })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MenuI18nKey.ImportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MenuI18nKey.ExportConfig })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MenuI18nKey.SystemProperties })).not.toBeInTheDocument();
  });

  test('only displays configured external links and preserves the custom Chat label', () => {
    const { rerender } = render(<WelcomeView disableMenuItems={[]} />);
    expect(screen.queryByRole('button', { name: WelcomeViewI18nKey.ViewDocumentation })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WelcomeViewI18nKey.OpenDial })).not.toBeInTheDocument();

    rerender(<WelcomeView disableMenuItems={[]} docLink="docs" dialLink="chat" dialButtonName="My Chat" />);
    fireEvent.click(screen.getByRole('button', { name: WelcomeViewI18nKey.ViewDocumentation }));
    const header = screen.getByRole('heading', { name: WelcomeViewI18nKey.Title }).closest('section');
    expect(header).not.toBeNull();
    expect(within(header!).getByRole('button', { name: WelcomeViewI18nKey.ViewDocumentation })).toBeInTheDocument();
    fireEvent.click(within(header!).getByRole('button', { name: 'My Chat' }));
    expect(window.open).toHaveBeenNthCalledWith(1, 'docs', '_blank');
    expect(window.open).toHaveBeenNthCalledWith(2, 'chat', '_blank');
  });

  test('keeps the configured Chat action available without administrator actions', () => {
    fullAdmin.value = false;
    render(<WelcomeView disableMenuItems={[]} dialLink="chat" />);

    const header = screen.getByRole('heading', { name: WelcomeViewI18nKey.Title }).closest('section');
    expect(header).not.toBeNull();
    expect(within(header!).getByRole('button', { name: WelcomeViewI18nKey.OpenDial })).toBeInTheDocument();
    expect(within(header!).queryByRole('button', { name: MenuI18nKey.SystemProperties })).not.toBeInTheDocument();
  });

  test('keeps configured Chat in the header and administrator controls in Admin tools', () => {
    render(<WelcomeView disableMenuItems={[]} dialLink="chat" />);

    const header = screen.getByRole('heading', { name: WelcomeViewI18nKey.Title }).closest('section');
    const adminTools = screen.getByRole('heading', { name: WelcomeViewI18nKey.AdminTools }).closest('section');
    expect(header).not.toBeNull();
    expect(adminTools).not.toBeNull();
    expect(within(adminTools!).getByText(WelcomeViewI18nKey.AdminToolsDescription)).toBeInTheDocument();
    expect(within(adminTools!).getByText(WelcomeViewI18nKey.SystemPropertiesDescription)).toBeInTheDocument();
    expect(within(header!).getByRole('button', { name: WelcomeViewI18nKey.OpenDial })).toBeInTheDocument();
    expect(within(header!).queryByRole('button', { name: MenuI18nKey.SystemProperties })).not.toBeInTheDocument();
    expect(within(adminTools!).getByRole('button', { name: MenuI18nKey.SystemProperties })).toBeInTheDocument();
    expect(within(adminTools!).getByRole('button', { name: MenuI18nKey.ImportConfig })).toBeInTheDocument();
  });

  test('retains a destination when searched', () => {
    render(<WelcomeView disableMenuItems={[]} />);

    expect(screen.getByRole('link', { name: MenuI18nKey.PlatformCatalogSchemas })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: WelcomeViewI18nKey.Search }), {
      target: { value: MenuI18nKey.PlatformCatalogSchemas },
    });
    expect(screen.getByRole('link', { name: MenuI18nKey.PlatformCatalogSchemas })).toHaveAttribute(
      'href',
      ApplicationRoute.PlatformCatalogSchemas,
    );
  });

  test('renders and triggers actions without test ids', () => {
    render(<WelcomeView disableMenuItems={[]} dialLink="link" docLink="link" />);

    const documentationBtn = screen.getByText(WelcomeViewI18nKey.ViewDocumentation);
    const dialBtn = screen.getByText(WelcomeViewI18nKey.OpenDial);
    const importBtn = screen.getByText(MenuI18nKey.ImportConfig);
    const exportBtn = screen.getByText(MenuI18nKey.ExportConfig);
    const propertiesBtn = screen.getByText(MenuI18nKey.SystemProperties);

    fireEvent.click(documentationBtn);
    fireEvent.click(dialBtn);
    fireEvent.click(importBtn);
    fireEvent.click(exportBtn);
    fireEvent.click(propertiesBtn);

    expect(window.open).toHaveBeenCalledWith('link', '_blank');
    expect(navigationMock.router.push).toHaveBeenNthCalledWith(1, ApplicationRoute.ImportConfig);
    expect(navigationMock.router.push).toHaveBeenNthCalledWith(2, ApplicationRoute.ExportConfig);
    expect(navigationMock.router.push).toHaveBeenNthCalledWith(3, ApplicationRoute.SystemProperties);
    expect(screen.queryByRole('heading', { name: 'Home.QuickActions' })).not.toBeInTheDocument();
  });
});
