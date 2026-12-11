import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getCatalogSchemaById } from '@/src/app/[lang]/platform-catalog-schemas/actions';
import { getResolvedRunnerSchema } from '@/src/app/[lang]/platform-app-runners/actions';
import { ButtonsI18nKey, EntityFieldsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { UpstreamAuthType } from '@/src/models/dial/model';
import { PlatformAsset, ToolsetAuthType } from '@/src/models/dial/resource';
import { ApplicationRoute } from '@/src/types/routes';
import { saveValidationMock } from '@/test-mocks/save-validation';
import DuplicatePlatformAsset from '../DuplicatePlatformAsset';

vi.mock('@/src/app/[lang]/platform-catalog-schemas/actions', () => ({
  getCatalogSchemaById: vi.fn(),
}));

vi.mock('@/src/app/[lang]/platform-app-runners/actions', () => ({
  getResolvedRunnerSchema: vi.fn(),
}));

const model = { name: 'gpt-4', displayName: 'GPT-4', endpoint: 'http://model/chat' } as PlatformAsset;
const runner = {
  name: 'runner',
  $id: 'http://runner/schema',
  'dial:applicationTypeDisplayName': 'Runner',
} as unknown as PlatformAsset;
const catalogSchema = {
  name: 'catalog-schema',
  $id: 'https://dial.epam.com/catalog_schemas/agent',
  'dial:catalogDisplayName': 'Agent',
  'dial:catalogEntityType': 'agent',
  properties: { temperature: { type: 'number' } },
} as unknown as PlatformAsset;

const renderModal = (
  view: ApplicationRoute,
  entity: PlatformAsset,
  onDuplicate = vi.fn(),
  onClose = vi.fn(),
  names: string[] = [],
) => {
  render(
    <DuplicatePlatformAsset
      view={view}
      isModalOpen
      names={names}
      entity={entity}
      onClose={onClose}
      onDuplicate={onDuplicate}
    />,
  );

  return { onDuplicate, onClose };
};

describe('DuplicatePlatformAsset', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getResolvedRunnerSchema).mockResolvedValue({ success: false });
    vi.mocked(getCatalogSchemaById).mockResolvedValue({ success: false });
  });

  test('Should offer only an id and a display name, these assets having no version or folder', () => {
    renderModal(ApplicationRoute.PlatformModels, model);

    expect(screen.getAllByRole('textbox')).toHaveLength(2);
  });

  test('Should suffix the model id without brackets, which Core rejects in a resource name', () => {
    renderModal(ApplicationRoute.PlatformModels, model);

    expect(screen.getAllByRole('textbox')[0]).toHaveValue('gpt-4-copy');
  });

  test('Should duplicate a model under the edited name', async () => {
    const user = userEvent.setup();
    const { onDuplicate } = renderModal(ApplicationRoute.PlatformModels, model);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    expect(onDuplicate).toHaveBeenCalledWith({ ...model, name: 'gpt-4-copy' });
    expect(getResolvedRunnerSchema).not.toHaveBeenCalled();
  });

  test('duplicates an app runner under an edited storage name and ID', async () => {
    const user = userEvent.setup();
    const { onDuplicate } = renderModal(ApplicationRoute.PlatformAppRunners, runner);
    const idInput = screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.id}(required)` });

    expect(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.name}(required)` })).toHaveValue('runner-copy');
    expect(idInput).toHaveValue('http://runner/schema-copy');

    fireEvent.change(idInput, { target: { value: 'http://runner/other' } });
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    await vi.waitFor(() =>
      expect(onDuplicate).toHaveBeenCalledWith({ ...runner, name: 'runner-copy', $id: 'http://runner/other' }),
    );
    expect(getResolvedRunnerSchema).toHaveBeenCalledWith('http://runner/other');
  });

  test('duplicates a Catalog Schema with copied identities and retained schema content', async () => {
    const user = userEvent.setup();
    const { onDuplicate } = renderModal(ApplicationRoute.PlatformCatalogSchemas, catalogSchema);

    expect(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.name}(required)` })).toHaveValue(
      'catalog-schema-copy',
    );
    expect(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.id}(required)` })).toHaveValue(
      'https://dial.epam.com/catalog_schemas/agent-copy',
    );
    expect(screen.getAllByRole('textbox')[2]).toHaveValue('Agent');

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    await vi.waitFor(() =>
      expect(onDuplicate).toHaveBeenCalledWith({
        ...catalogSchema,
        name: 'catalog-schema-copy',
        $id: 'https://dial.epam.com/catalog_schemas/agent-copy',
      }),
    );
    expect(getCatalogSchemaById).toHaveBeenCalledWith('https://dial.epam.com/catalog_schemas/agent-copy');
  });

  test('blocks a Catalog Schema duplicate when Core resolves its declared ID and clears the error after editing', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    vi.mocked(getCatalogSchemaById).mockResolvedValue({ success: true, response: {} });
    renderModal(ApplicationRoute.PlatformCatalogSchemas, catalogSchema, onDuplicate);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    expect(await screen.findByText(ErrorI18nKey.NameExists)).toBeInTheDocument();
    expect(onDuplicate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.id}(required)` }), {
      target: { value: 'https://dial.epam.com/catalog_schemas/available' },
    });

    expect(screen.queryByText(ErrorI18nKey.NameExists)).toBeNull();
  });

  test('uses the normal duplicate callback when Catalog Schema resolution fails', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    vi.mocked(getCatalogSchemaById).mockRejectedValue(new Error('Core is unavailable'));
    renderModal(ApplicationRoute.PlatformCatalogSchemas, catalogSchema, onDuplicate);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    await vi.waitFor(() => expect(onDuplicate).toHaveBeenCalled());
  });

  test('Should close without duplicating on cancel', async () => {
    const user = userEvent.setup();
    const { onDuplicate, onClose } = renderModal(ApplicationRoute.PlatformModels, model);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalled();
    expect(onDuplicate).not.toHaveBeenCalled();
  });

  test('renders storage name, ID, and display name fields for an app runner', () => {
    renderModal(ApplicationRoute.PlatformAppRunners, runner);

    expect(screen.getAllByRole('textbox')).toHaveLength(3);
    expect(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.name}(required)` })).toHaveValue('runner-copy');
  });

  test('renders an inline error when an app runner storage name exists', () => {
    renderModal(ApplicationRoute.PlatformAppRunners, runner, vi.fn(), vi.fn(), ['taken-name']);

    fireEvent.change(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.name}(required)` }), {
      target: { value: 'taken-name' },
    });

    expect(screen.getByText(ErrorI18nKey.LabelExists)).toBeInTheDocument();
  });

  test('blocks an app runner duplicate when Core resolves its declared ID and clears the error after editing', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    vi.mocked(getResolvedRunnerSchema).mockResolvedValue({ success: true, response: {} });
    renderModal(ApplicationRoute.PlatformAppRunners, runner, onDuplicate);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    expect(await screen.findByText(ErrorI18nKey.NameExists)).toBeInTheDocument();
    expect(onDuplicate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.id}(required)` }), {
      target: { value: 'http://runner/available' },
    });

    expect(screen.queryByText(ErrorI18nKey.NameExists)).toBeNull();
  });

  test('Should render only a name field for a route, which has no displayName', () => {
    const route = { name: 'my-route' } as PlatformAsset;
    renderModal(ApplicationRoute.PlatformRoutes, route);

    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  test('Should render only a name field for a role, which has no displayName', () => {
    const role = { name: 'admin-role' } as PlatformAsset;
    renderModal(ApplicationRoute.PlatformRoles, role);

    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  describe.each(['public', 'platform'])('an alias in the %s bucket', (bucket) => {
    const alias = {
      name: 'assistant',
      displayName: 'Original display name',
      folderId: `${bucket}/`,
      target: { path: 'models/gpt' },
      descriptionKeywords: ['hidden'],
    } as unknown as PlatformAsset;

    test('duplicates the original display name when it is unchanged', async () => {
      const user = userEvent.setup();
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsAliases, alias);

      expect(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.displayName}(required)` })).toHaveValue(
        'Original display name',
      );
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({ ...alias, name: 'assistant-copy' });
    });

    test('duplicates with the edited display name and retains the alias definition', async () => {
      const user = userEvent.setup();
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsAliases, alias);
      const displayName = screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.displayName}(required)` });

      fireEvent.change(displayName, { target: { value: 'New display name' } });
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({ ...alias, name: 'assistant-copy', displayName: 'New display name' });
    });
  });

  test('blocks duplicating an alias with an empty display name', async () => {
    saveValidationMock.useRealContext();
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    const alias = { name: 'assistant', displayName: 'Assistant' } as unknown as PlatformAsset;
    render(
      <SaveValidationContextProvider>
        <DuplicatePlatformAsset
          view={ApplicationRoute.AssetsAliases}
          isModalOpen
          names={[]}
          entity={alias}
          onClose={vi.fn()}
          onDuplicate={onDuplicate}
        />
      </SaveValidationContextProvider>,
    );

    await user.clear(screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.displayName}(required)` }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate })).toBeDisabled();
    expect(onDuplicate).not.toHaveBeenCalled();
  });

  // Regression: platform-bucket applications/toolsets duplicate the flat, unversioned way every
  // other platform entity does (design.md's `platform-applications`/`platform-toolsets`
  // capabilities) — but their display name is `display_name` (snake_case), not `displayName`.
  describe.each([
    { view: ApplicationRoute.AssetsApplications, label: 'application' },
    { view: ApplicationRoute.AssetsToolsets, label: 'toolset' },
  ])('a platform-bucket $label', ({ view }) => {
    const platformEntity = { name: 'pl_Ts', display_name: 'Platform Thing', folderId: 'platform/' } as PlatformAsset;

    test('offers only an id and a display name, this asset having no version or folder', () => {
      renderModal(view, platformEntity);

      expect(screen.getAllByRole('textbox')).toHaveLength(2);
    });

    test('suffixes the name without brackets and duplicates under the edited name and display_name', async () => {
      const user = userEvent.setup();
      const { onDuplicate } = renderModal(view, platformEntity);

      expect(screen.getAllByRole('textbox')[0]).toHaveValue('pl_Ts-copy');

      const displayName = screen.getByRole('textbox', { name: `${EntityFieldsI18nKey.displayName}(required)` });
      fireEvent.change(displayName, { target: { value: 'Edited display name' } });
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({
        ...platformEntity,
        name: 'pl_Ts-copy',
        display_name: 'Edited display name',
      });
    });
  });

  // Regression: Core never returns a real client_secret on read, so an OAuth toolset or external
  // service copied verbatim onto the clone fails Core's write-time validation.
  describe('a platform-bucket toolset with OAuth auth settings', () => {
    const toolset = {
      name: 'pl_Ts',
      display_name: 'Platform Toolset',
      auth_settings: { authentication_type: ToolsetAuthType.OAUTH, client_id: 'id' },
    } as unknown as PlatformAsset;

    test('resets auth_settings to NONE on duplicate', async () => {
      const user = userEvent.setup();
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsToolsets, toolset);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({
        ...toolset,
        name: 'pl_Ts-copy',
        auth_settings: { authentication_type: ToolsetAuthType.NONE },
      });
    });
  });

  test('leaves a platform-bucket toolset with non-OAuth auth settings unchanged on duplicate', async () => {
    const user = userEvent.setup();
    const toolset = {
      name: 'pl_Ts',
      display_name: 'Platform Toolset',
      auth_settings: { authentication_type: ToolsetAuthType.API_KEY, api_key_header: 'X-Key' },
    } as unknown as PlatformAsset;
    const { onDuplicate } = renderModal(ApplicationRoute.AssetsToolsets, toolset);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

    expect(onDuplicate).toHaveBeenCalledWith({ ...toolset, name: 'pl_Ts-copy' });
  });

  describe('a platform-bucket application with external services', () => {
    test('resets an OAuth external service to NONE on duplicate', async () => {
      const user = userEvent.setup();
      const application = {
        name: 'pl_App',
        display_name: 'Platform Application',
        external_services: { svc: { auth_settings: { authentication_type: ToolsetAuthType.OAUTH, client_id: 'id' } } },
      } as unknown as PlatformAsset;
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsApplications, application);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({
        ...application,
        name: 'pl_App-copy',
        external_services: { svc: { auth_settings: { authentication_type: ToolsetAuthType.NONE } } },
      });
    });

    test('resets only OAuth entries in a mixed set of external services', async () => {
      const user = userEvent.setup();
      const application = {
        name: 'pl_App',
        display_name: 'Platform Application',
        external_services: {
          oauthSvc: { auth_settings: { authentication_type: ToolsetAuthType.OAUTH } },
          apiKeySvc: { auth_settings: { authentication_type: ToolsetAuthType.API_KEY } },
        },
      } as unknown as PlatformAsset;
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsApplications, application);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({
        ...application,
        name: 'pl_App-copy',
        external_services: {
          oauthSvc: { auth_settings: { authentication_type: ToolsetAuthType.NONE } },
          apiKeySvc: { auth_settings: { authentication_type: ToolsetAuthType.API_KEY } },
        },
      });
    });

    test('is unaffected when the application has no external services', async () => {
      const user = userEvent.setup();
      const application = { name: 'pl_App', display_name: 'Platform Application' } as unknown as PlatformAsset;
      const { onDuplicate } = renderModal(ApplicationRoute.AssetsApplications, application);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Duplicate }));

      expect(onDuplicate).toHaveBeenCalledWith({ ...application, name: 'pl_App-copy' });
    });
  });

  test('collects replacement keys for Bearer route upstreams before duplicating', async () => {
    const user = userEvent.setup();
    const route = {
      name: 'bearer-route',
      upstreams: [{ endpoint: 'https://example.test', authType: { type: UpstreamAuthType.BEARER } }],
    } as PlatformAsset;
    const { onDuplicate } = renderModal(ApplicationRoute.PlatformRoutes, route);

    const duplicateButton = screen.getByRole('button', { name: ButtonsI18nKey.Duplicate });
    expect(duplicateButton).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('EntityPlaceholders.UpstreamKey'), {
      target: { value: 'replacement-key' },
    });
    await waitFor(() => expect(duplicateButton).toBeEnabled());
    await user.click(duplicateButton);

    expect(onDuplicate).toHaveBeenCalledWith({
      ...route,
      name: 'bearer-route-copy',
      upstreams: [
        { endpoint: 'https://example.test', authType: { type: UpstreamAuthType.BEARER }, key: 'replacement-key' },
      ],
    });
  });

  test('collects replacement keys for Custom Header route upstreams before duplicating', async () => {
    const user = userEvent.setup();
    const authType = { type: UpstreamAuthType.CUSTOM_HEADER, headerName: 'X-Key' };
    const route = {
      name: 'header-route',
      upstreams: [{ endpoint: 'https://example.test', authType }],
    } as PlatformAsset;
    const { onDuplicate } = renderModal(ApplicationRoute.PlatformRoutes, route);

    const duplicateButton = screen.getByRole('button', { name: ButtonsI18nKey.Duplicate });
    expect(duplicateButton).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('EntityPlaceholders.UpstreamKey'), {
      target: { value: 'replacement-key' },
    });
    await waitFor(() => expect(duplicateButton).toBeEnabled());
    await user.click(duplicateButton);

    expect(onDuplicate).toHaveBeenCalledWith({
      ...route,
      name: 'header-route-copy',
      upstreams: [{ endpoint: 'https://example.test', authType, key: 'replacement-key' }],
    });
  });
});
