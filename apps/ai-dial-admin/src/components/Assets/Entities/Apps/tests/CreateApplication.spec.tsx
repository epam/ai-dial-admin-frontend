import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { checkIsUniqueDeploymentName } from '@/src/app/actions';
import { ASSET_APPLICATION_CREATE_SOURCE_ITEMS } from '@/src/components/SourceField/constants';
import {
  AnalyticsSecuredI18nKey,
  ButtonsI18nKey,
  EntitiesI18nKey,
  EntityFieldsI18nKey,
  TabsI18nKey,
} from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { NotificationType } from '@/src/models/notification';
import { ApplicationRoute } from '@/src/types/routes';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { getErrorNotification } from '@/src/utils/notification';
import { CODE_APP_SOURCE_TYPE } from '@/src/utils/entities/application-source';
import { saveValidationMock } from '@/test-mocks/save-validation';
import CreateApplication from '../CreateApplication';

const mockSourceField = vi.fn();

vi.mock('@/src/app/actions', () => ({ checkIsUniqueDeploymentName: vi.fn().mockResolvedValue(true) }));
vi.mock('@/src/components/BaseControls/Id/Id', () => ({
  default: ({
    entity,
    onChangeEntity,
  }: {
    entity: { name?: string; interfaces?: Record<string, unknown> };
    onChangeEntity: (entity: { name: string; interfaces?: Record<string, unknown> }) => void;
  }) => createElement('button', { onClick: () => onChangeEntity({ ...entity, name: 'app' }) }, 'set id'),
}));
vi.mock('@/src/components/BaseControls/DisplayName', () => ({
  default: ({ onChange }: { onChange: (value: string) => void }) =>
    createElement('button', { onClick: () => onChange('Application') }, 'set display name'),
}));
vi.mock('@/src/components/BaseControls/Version', () => ({
  default: () => createElement('div', null, EntityFieldsI18nKey.version),
}));
vi.mock('@/src/components/BaseControls/Description', () => ({
  default: () => createElement('div', null, EntityFieldsI18nKey.description),
}));
vi.mock('@/src/components/Assets/Resources/ResourceSourceField', () => ({
  default: (props: {
    entity: { interfaces?: Record<string, unknown>; mcp?: { endpoint: string } };
    onChange: (entity: { interfaces?: Record<string, unknown>; mcp?: { endpoint: string } }) => void;
    onSourceChange: (source: string) => void;
  }) => {
    mockSourceField(props);
    return createElement(
      'div',
      null,
      'resource-source-field',
      createElement(
        'button',
        {
          onClick: () =>
            props.onChange({
              ...props.entity,
              interfaces: { 'test-interface': { base_url: 'https://example.com' } },
            }),
        },
        'configure interfaces',
      ),
      createElement('button', { onClick: () => props.onSourceChange(CODE_APP_SOURCE_TYPE) }, 'select code app'),
      createElement('button', { onClick: () => props.onSourceChange('interfaces') }, 'select interfaces'),
      createElement('button', { onClick: () => props.onSourceChange('endpoints') }, 'select endpoints'),
      createElement(
        'button',
        { onClick: () => props.onChange({ ...props.entity, mcp: { endpoint: 'https://example.com/mcp' } }) },
        'configure MCP',
      ),
    );
  },
}));

interface RenderOptions {
  filePath?: string;
  plugins?: PluginOptions;
  onCreate?: ReturnType<typeof vi.fn>;
  onClose?: ReturnType<typeof vi.fn>;
  isPlatform?: boolean;
}

const renderCreateApplication = ({
  filePath = 'public/',
  plugins,
  onCreate = vi.fn(),
  onClose = vi.fn(),
  isPlatform,
}: RenderOptions = {}) => {
  render(
    createElement(CreateApplication, {
      isOpen: true,
      names: [],
      plugins,
      isPlatform,
      getContext: () => ({ filePath, fetchFiles: vi.fn() }) as never,
      onClose: onClose as never,
      onCreate: onCreate as never,
    }),
  );

  return { onCreate, onClose };
};

const advanceToSource = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'set id' }));
  await user.click(screen.getByRole('button', { name: 'set display name' }));
  await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
  expect(await screen.findByText('resource-source-field')).toBeInTheDocument();
  return user;
};

const configureInterfaces = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'configure interfaces' }));
  await waitFor(() => expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled());
};

describe('CreateApplication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkIsUniqueDeploymentName).mockResolvedValue(true);
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn() } as never);
    vi.mocked(useSession).mockReturnValue({ update: vi.fn() } as never);
  });

  test.each([
    { filePath: 'platform/', isEnabled: true },
    { filePath: 'public/', isEnabled: false },
  ])('gates plugin options on the destination $filePath', async ({ filePath, isEnabled }) => {
    const plugins = { options: ['app'] };
    renderCreateApplication({ filePath, plugins });
    await advanceToSource();
    expect(mockSourceField).toHaveBeenLastCalledWith(
      expect.objectContaining({ isPluginEnabled: isEnabled, plugins: isEnabled ? plugins : undefined }),
    );
  });

  test('shows identity fields before source configuration', () => {
    renderCreateApplication();

    expect(screen.getByText(EntityFieldsI18nKey.version)).toBeInTheDocument();
    expect(screen.getByText(EntityFieldsI18nKey.description)).toBeInTheDocument();
    expect(screen.queryByText('resource-source-field')).toBeNull();
  });

  test('offers no analytics-secured switch, so a new application starts without the flag', () => {
    renderCreateApplication();

    expect(screen.queryByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) })).toBeNull();
  });

  test('shows the Details and Source steps with Details current', () => {
    renderCreateApplication();

    expect(screen.getByRole('button', { name: TabsI18nKey.Properties })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: EntitiesI18nKey.SourceType })).not.toHaveAttribute('aria-current');
  });

  test('keeps Source unreachable from the step indicator while details are invalid', async () => {
    const user = userEvent.setup();
    renderCreateApplication();

    await user.click(screen.getByRole('button', { name: EntitiesI18nKey.SourceType }));

    expect(screen.queryByText('resource-source-field')).toBeNull();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();
  });

  test('returns to Details from Source with Back', async () => {
    renderCreateApplication();
    const user = await advanceToSource();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));

    expect(screen.queryByText('resource-source-field')).toBeNull();
    expect(screen.getByText(EntityFieldsI18nKey.description)).toBeInTheDocument();
  });

  test('omits version for a platform destination', () => {
    renderCreateApplication({ filePath: 'platform/' });

    expect(screen.queryByText(EntityFieldsI18nKey.version)).toBeNull();
  });

  test('opens the bounded source step with Interfaces selected by default', async () => {
    renderCreateApplication();
    await advanceToSource();

    expect(mockSourceField).toHaveBeenCalledWith(
      expect.objectContaining({
        initialSource: 'interfaces',
        sourceItems: ASSET_APPLICATION_CREATE_SOURCE_ITEMS,
        view: ApplicationRoute.AssetsApplications,
      }),
    );
    expect(screen.getByText('resource-source-field').parentElement).toHaveClass('max-h-[540px]');
  });

  test('uses the popup scroll region for Code App and restores the bounded region for Interfaces', async () => {
    renderCreateApplication();
    const user = await advanceToSource();
    const sourceContainer = screen.getByText('resource-source-field').parentElement;

    expect(sourceContainer).toHaveClass('max-h-[540px]', 'overflow-auto');
    await user.click(screen.getByRole('button', { name: 'select code app' }));
    expect(sourceContainer).not.toHaveClass('max-h-[540px]');
    expect(sourceContainer).not.toHaveClass('overflow-auto');
    expect(sourceContainer?.parentElement?.parentElement).toHaveClass('overflow-auto');

    await user.click(screen.getByRole('button', { name: 'select interfaces' }));
    expect(sourceContainer).toHaveClass('max-h-[540px]', 'overflow-auto');
  });

  test('disables creation until an Interfaces source is configured', async () => {
    renderCreateApplication();
    const user = await advanceToSource();

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();

    await configureInterfaces(user);
  });

  test('shows one error and keeps the creation modal open after a failed submit', async () => {
    const onCreate = vi.fn().mockResolvedValue({
      success: false,
      status: 400,
      errorHeader: 'Request error',
      errorMessage: 'Invalid application',
      requestId: 'request-123',
    });
    const { showNotification } = useNotification();
    const { onClose } = renderCreateApplication({ onCreate });
    const user = await advanceToSource();
    await configureInterfaces(user);

    await act(async () => {
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
    });

    expect(onCreate).toHaveBeenCalledOnce();
    expect(showNotification).toHaveBeenCalledOnce();
    expect(showNotification).toHaveBeenCalledWith(
      getErrorNotification('Request error', 'Invalid application', 'request-123'),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('resource-source-field')).toBeInTheDocument();
  });

  test('does not notify about an unauthorized response when retry succeeds', async () => {
    const { showNotification } = useNotification();
    vi.mocked(useSession).mockReturnValue({ update: vi.fn().mockResolvedValue({ expires: '2099-01-01' }) } as never);
    const onCreate = vi
      .fn()
      .mockResolvedValueOnce({ success: false, status: 401 })
      .mockResolvedValueOnce({ success: true });
    const { onClose } = renderCreateApplication({ onCreate });
    const user = await advanceToSource();
    await configureInterfaces(user);

    await act(async () => {
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
    });

    expect(onCreate).toHaveBeenCalledTimes(2);
    expect(showNotification).toHaveBeenCalledOnce();
    expect(showNotification).toHaveBeenCalledWith(expect.objectContaining({ type: NotificationType.success }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('submits an MCP-only endpoint without a chat endpoint', async () => {
    const onCreate = vi.fn().mockResolvedValue({ success: true });
    renderCreateApplication({ onCreate });
    const user = await advanceToSource();

    await user.click(screen.getByRole('button', { name: 'select endpoints' }));
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'configure MCP' }));
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    await vi.waitFor(() => expect(onCreate).toHaveBeenCalledOnce());
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ mcp: { endpoint: 'https://example.com/mcp' }, name: 'app' }),
    );
    expect(onCreate).toHaveBeenCalledWith(expect.not.objectContaining({ endpoint: expect.anything() }));
  });

  test('keeps Create disabled when shared field validation fails despite a valid MCP endpoint', async () => {
    renderCreateApplication();
    const user = await advanceToSource();
    await user.click(screen.getByRole('button', { name: 'select endpoints' }));
    saveValidationMock.set({ isValid: false });
    await user.click(screen.getByRole('button', { name: 'configure MCP' }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
  });

  describe('CreateApplication — default star', () => {
    const STAR = {
      kind: 'dial.resourceLink',
      link_id: 'all',
      target: { url: '*' },
      access: ['READ', 'WRITE'],
      required: false,
    };

    test.each([
      ['public', { filePath: 'public/' }],
      ['platform', { isPlatform: true }],
    ])('a %s application is created with the star, Required off', async (_, options) => {
      const onCreate = vi.fn().mockResolvedValue({ success: true });
      renderCreateApplication({ onCreate, ...options });
      const user = await advanceToSource();
      await configureInterfaces(user);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      await vi.waitFor(() => expect(onCreate).toHaveBeenCalledOnce());
      expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ resource_dependencies: [STAR] }));
    });

    test('mentions neither dependencies nor the star on either step', async () => {
      renderCreateApplication();
      expect(screen.queryByText(/dependenc|star/i)).toBeNull();

      await advanceToSource();

      expect(screen.queryByText(/dependenc|star/i)).toBeNull();
    });
  });

  test('submits the Interfaces draft without a source discriminator', async () => {
    const onCreate = vi.fn().mockResolvedValue({ success: true });
    const onClose = vi.fn();
    renderCreateApplication({ onCreate, onClose });
    const user = await advanceToSource();
    await configureInterfaces(user);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    await vi.waitFor(() => expect(onCreate).toHaveBeenCalledOnce());
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        folderId: 'public/',
        interfaces: { 'test-interface': { base_url: 'https://example.com' } },
        name: 'app',
      }),
    );
    expect(onCreate).toHaveBeenCalledWith(expect.not.objectContaining({ source: expect.anything() }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
