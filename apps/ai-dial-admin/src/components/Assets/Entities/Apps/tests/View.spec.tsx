import { appContextMock } from '@/test-mocks/app-context';
import { useAppsFolder } from '@/src/context/assets/AppsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { getErrorNotification } from '@/src/utils/notification';
import { DialApplication, DialApplicationScheme } from '@/src/models/dial/application';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { DialInterceptor } from '@/src/models/dial/interceptor';
import { DialModel } from '@/src/models/dial/model';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { updateApp, moveApps } from '@/src/app/[lang]/assets-applications/actions';
import { ButtonsI18nKey, EntitiesI18nKey, GrafanaLinksI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { GrafanaTraceLinks } from '@/src/utils/grafana/models';
import { beforeEach, describe, expect, Mock, test, vi } from 'vitest';
import AppView from '@/src/components/Assets/Entities/Apps/View';

// Mock dependencies

vi.mock('@/src/context/assets/AppsFolderContext', () => ({
  useAppsFolder: vi.fn(),
  AppsFolderProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/src/app/[lang]/platform-app-runners/actions', async (importOriginal) =>
  (await import('@/test-mocks/platform-app-runners')).platformAppRunnersModule(importOriginal),
);

vi.mock('@/src/app/[lang]/assets-applications/actions', () => ({
  getApps: vi.fn(),
  moveApps: vi.fn(),
  removeApp: vi.fn(),
  updateApp: vi.fn(),
  getApp: vi.fn(),
  createApp: vi.fn(),
  importApps: vi.fn(),
  exportApps: vi.fn(),
  bulkDeleteApps: vi.fn(),
  getPlatformApplication: vi.fn(),
  createPlatformApplication: vi.fn(),
  bulkDeletePlatformApplications: vi.fn(),
  signInExternalService: vi.fn(),
  signOutExternalService: vi.fn(),
  grantExternalServiceConsent: vi.fn(),
  withdrawExternalServiceConsent: vi.fn(),
}));

vi.mock('@/src/app/[lang]/assets-toolsets/actions', () => ({
  getToolset: vi.fn(),
  createToolset: vi.fn(),
  exportToolsets: vi.fn(),
  importToolsets: vi.fn(),
  moveToolsets: vi.fn(),
  bulkDeleteToolsets: vi.fn(),
  getPlatformToolset: vi.fn(),
  createPlatformToolset: vi.fn(),
  bulkDeletePlatformToolsets: vi.fn(),
}));

describe('AppView', () => {
  const mockFetchFiles = vi.fn();
  const push = vi.fn();
  const refresh = vi.fn();

  const mockOriginalApp: AssetApp = {
    id: 'app-1',
    name: 'Test App',
    version: '1.0.0',
    folderId: '/folder/',
    path: 'public/team/assistant__stable',
    display_version: 'Spring release',
    _metadata: { name: 'Test App', path: 'public/team/assistant__stable', folderId: '/folder/', version: 'stable' },
    displayName: 'Test Application',
  } as AssetApp;

  const mockModels: DialModel[] = [];
  const mockApplications: DialApplication[] = [];
  const mockSchemes: DialApplicationScheme[] = [];
  const mockInterceptors: DialInterceptor[] = [];
  const mockEtag = 'etag-123';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue({ push, refresh } as unknown as ReturnType<typeof useRouter>);
    vi.mocked(updateApp).mockResolvedValue({ success: true });
    vi.mocked(moveApps).mockResolvedValue([{ success: true }]);

    (useAppsFolder as Mock).mockReturnValue({
      fetchFiles: mockFetchFiles,
    });
  });

  const grafanaLinks: GrafanaTraceLinks = {
    allTracesUrl: 'https://grafana.example.com/explore?all',
    errorTracesUrl: 'https://grafana.example.com/explore?errors',
  };

  const renderView = (links?: GrafanaTraceLinks | null) =>
    render(
      <AppView
        etag={mockEtag}
        originalApp={mockOriginalApp}
        models={mockModels}
        applications={mockApplications}
        schemes={mockSchemes}
        interceptors={mockInterceptors}
        grafanaLinks={links}
      />,
    );

  test('offers the Resource Dependencies tab in place of the Dependencies tab', () => {
    renderView();

    expect(screen.getByRole('tab', { name: TabsI18nKey.ResourceDependencies })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: TabsI18nKey.Dependencies })).toBeNull();
  });

  test('shows readonly path Version without sibling controls', () => {
    renderView();
    expect(screen.getByText('stable')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /version/i })).toBeNull();
  });

  describe('in unit mode', () => {
    const canWriteAt = vi.fn();
    const renderInUnit = (app: AssetApp) => {
      appContextMock.set({ isUnitMode: true, canWriteAt });
      render(
        <AppView
          etag={mockEtag}
          originalApp={app}
          models={mockModels}
          applications={mockApplications}
          schemes={mockSchemes}
          interceptors={mockInterceptors}
        />,
      );
    };

    test('marks the application read-only when the owning unit grants no write', () => {
      canWriteAt.mockReturnValue(false);
      renderInUnit({ ...mockOriginalApp, folderId: 'public/Acme/' });

      expect(canWriteAt).toHaveBeenCalledWith('applications', 'public/Acme/');
      expect(appContextMock.setEntityReadOnly).toHaveBeenCalledWith(true);
    });

    test('leaves the application editable when the owning unit grants write', () => {
      canWriteAt.mockReturnValue(true);
      renderInUnit({ ...mockOriginalApp, folderId: 'public/Acme/' });

      expect(appContextMock.setEntityReadOnly).toHaveBeenLastCalledWith(false);
    });

    test('resolves the folder from _metadata when the entity carries none of its own', () => {
      canWriteAt.mockReturnValue(true);
      renderInUnit({
        ...mockOriginalApp,
        folderId: undefined,
        _metadata: { ...mockOriginalApp._metadata, folderId: 'public/Acme/' },
      } as unknown as AssetApp);

      expect(canWriteAt).toHaveBeenCalledWith('applications', 'public/Acme/');
    });
  });

  test('shows the client Core registered once the page is refreshed after a save', async () => {
    const user = userEvent.setup();
    const { rerender } = renderView();
    const refreshedApp = {
      ...mockOriginalApp,
      external_services: {
        crm: {
          auth_settings: { authentication_type: 'OAUTH', dynamically_registered: true, client_id: 'registered-id' },
        },
      },
    } as unknown as AssetApp;

    rerender(
      <AppView
        etag="etag-456"
        originalApp={refreshedApp}
        models={mockModels}
        applications={mockApplications}
        schemes={mockSchemes}
        interceptors={mockInterceptors}
      />,
    );
    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));

    expect(((await screen.findByRole('textbox', { name: 'JSON editor' })) as HTMLTextAreaElement).value).toContain(
      'registered-id',
    );
  });

  test("shows Core's message and stays on the page when registering an external service fails", async () => {
    const user = userEvent.setup();
    vi.mocked(updateApp).mockResolvedValue({
      success: false,
      errorHeader: 'Request error',
      errorMessage: "External service 'crm': Cannot connect to https://mcp.example.com/mcp",
    });
    renderView();
    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'JSON editor' }), {
      target: {
        value: JSON.stringify({
          ...mockOriginalApp,
          external_services: {
            crm: { auth_settings: { authentication_type: 'OAUTH', discovery_url: 'https://mcp.example.com/mcp' } },
          },
        }),
      },
    });

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

    await vi.waitFor(() =>
      expect(useNotification().showNotification).toHaveBeenCalledWith(
        getErrorNotification(
          'Request error',
          "External service 'crm': Cannot connect to https://mcp.example.com/mcp",
          undefined,
        ),
      ),
    );
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  test('freezes JSON identity while preserving independent display version on save', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));
    const editor = await screen.findByRole('textbox', { name: 'JSON editor' });
    fireEvent.change(editor, {
      target: {
        value: JSON.stringify({
          ...mockOriginalApp,
          version: 'forged',
          path: 'public/forged__forged',
          display_version: '',
          _metadata: { ...mockOriginalApp._metadata, version: 'forged', path: 'public/forged__forged' },
        }),
      },
    });
    expect(screen.queryByText('stable')).toBeNull();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.SaveAsNewVersion })).toBeNull();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    await vi.waitFor(() =>
      expect(updateApp).toHaveBeenCalledWith(
        expect.objectContaining({
          path: mockOriginalApp.path,
          version: mockOriginalApp.version,
          _metadata: mockOriginalApp._metadata,
          display_version: '',
        }),
        mockEtag,
      ),
    );
  });

  test('moves only the opened resource and preserves its suffix', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'JSON editor' }), {
      target: { value: JSON.stringify({ ...mockOriginalApp, folderId: 'public/new/' }) },
    });
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    await vi.waitFor(() =>
      expect(moveApps).toHaveBeenCalledExactlyOnceWith(['public/team/assistant__stable'], 'public/new'),
    );
  });

  test('shows one Grafana traces control beside Delete when links are provided', () => {
    renderView(grafanaLinks);

    const trigger = screen.getByRole('button', { name: GrafanaLinksI18nKey.Traces });
    const deleteButtons = screen.getAllByRole('button', { name: ButtonsI18nKey.Delete });

    expect(deleteButtons.some((button) => button.parentElement?.contains(trigger))).toBe(true);
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('shows no Grafana trace links when none are provided', () => {
    renderView(null);

    expect(screen.queryByRole('button', { name: GrafanaLinksI18nKey.Traces })).toBeNull();
  });

  test('hides the Grafana trace links while the JSON editor is open', async () => {
    const user = userEvent.setup();
    renderView(grafanaLinks);

    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));

    expect(await screen.findByRole('textbox', { name: 'JSON editor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: GrafanaLinksI18nKey.Traces })).toBeNull();
  });

  test('shows the Try out button after the Grafana traces control', () => {
    renderView(grafanaLinks);

    const traces = screen.getByRole('button', { name: GrafanaLinksI18nKey.Traces });
    const tryOut = screen.getByRole('button', { name: ButtonsI18nKey.TryOut });

    expect(traces.compareDocumentPosition(tryOut) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('shows the Try out button when Grafana is not configured', () => {
    renderView(null);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.TryOut })).toBeInTheDocument();
  });

  test('hides the Try out button while the JSON editor is open', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));

    expect(await screen.findByRole('textbox', { name: 'JSON editor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.TryOut })).toBeNull();
  });
});
