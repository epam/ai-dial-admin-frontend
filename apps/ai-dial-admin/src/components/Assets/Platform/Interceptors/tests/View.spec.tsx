import { appContextMock } from '@/test-mocks/app-context';
import { notificationMock } from '@/test-mocks/notification';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updateInterceptor } from '@/src/app/[lang]/platform-interceptors/actions';
import { DialInterceptorResource } from '@/src/models/dial/resource';
import { DeploymentInterfaceType, InterfaceMode } from '@/src/models/dial/interfaces';
import InterceptorAssetView from '../View';

vi.mock('@/src/app/[lang]/platform-interceptors/actions', () => ({
  updateInterceptor: vi.fn().mockResolvedValue({ success: true }),
  removeInterceptor: vi.fn(),
  getInterceptors: vi.fn().mockResolvedValue([]),
}));

let capturedJsonConfiguration: any;
vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({ onSave, onDiscard, jsonConfiguration }: any) => {
    capturedJsonConfiguration = jsonConfiguration;
    return (
      <>
        <button type="button" onClick={onSave}>
          save
        </button>
        <button type="button" onClick={onDiscard}>
          discard
        </button>
      </>
    );
  },
}));

const tabsProps = vi.hoisted(() => vi.fn());
vi.mock('../TabsContent', () => ({
  default: (props: any) => {
    tabsProps(props);
    return (
      <div>
        tabs-content<span>{props.selectedInterceptor.description}</span>
        <button type="button" onClick={() => props.onChange({ ...props.selectedInterceptor, description: 'draft' })}>
          edit
        </button>
      </div>
    );
  },
}));

const setEntityReadOnly = vi.fn();
beforeEach(() => {
  appContextMock.use(() => ({ setEntityReadOnly }));
});

const interceptor = (overrides: Partial<DialInterceptorResource> = {}): DialInterceptorResource =>
  ({
    name: 'redactor',
    path: 'redactor',
    folderId: '',
    displayName: 'Redactor',
    ...overrides,
  }) as DialInterceptorResource;

const clickSave = async (entity: DialInterceptorResource) => {
  const user = userEvent.setup();
  render(<InterceptorAssetView etag="etag" originalInterceptor={entity} />);
  await user.click(screen.getByRole('button', { name: 'save' }));
};

describe('InterceptorAssetView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('Should send the interceptor to Core with its etag on save', async () => {
    await clickSave(interceptor());

    expect(updateInterceptor).toHaveBeenCalledWith(expect.objectContaining({ name: 'redactor' }), 'etag');
  });

  test('shows the Core rejection without replacing the draft', async () => {
    vi.mocked(updateInterceptor).mockResolvedValueOnce({ success: false, errorMessage: 'invalid plugin' });
    const entity = interceptor({ baseUrl: 'dial-plugin://guard', description: 'original' });
    render(<InterceptorAssetView etag="etag" originalInterceptor={entity} />);
    await userEvent.click(screen.getByRole('button', { name: 'edit' }));
    await userEvent.click(screen.getByRole('button', { name: 'save' }));

    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'invalid plugin' }),
    );
    expect(updateInterceptor).toHaveBeenCalledWith(
      expect.objectContaining({ baseUrl: 'dial-plugin://guard', description: 'draft' }),
      'etag',
    );
    expect(screen.getByText('draft')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'discard' }));
    expect(screen.getByText('original')).toBeInTheDocument();
  });

  test('blocks an inherited plugin and override path conflict even outside the Properties form', async () => {
    await clickSave(
      interceptor({
        baseUrl: 'dial-plugin://guard',
        interfaces: {
          [DeploymentInterfaceType.AnthropicMessages]: { overridePaths: { postAnthropicMessages: '/messages' } },
        },
      }),
    );

    expect(updateInterceptor).not.toHaveBeenCalled();
  });

  test('blocks an invalid inline translator even outside the Properties form', async () => {
    await clickSave(
      interceptor({
        interfaces: {
          [DeploymentInterfaceType.OpenAIResponses]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: 'invalid', out: DeploymentInterfaceType.OpenAIChatCompletions },
          },
        },
      }),
    );

    expect(updateInterceptor).not.toHaveBeenCalled();
  });

  test('does not block unrelated saves for an existing unsupported Anthropic translator', async () => {
    await clickSave(
      interceptor({
        interfaces: {
          [DeploymentInterfaceType.AnthropicMessages]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: 'invalid', out: DeploymentInterfaceType.OpenAIChatCompletions },
          },
        },
      }),
    );

    expect(updateInterceptor).toHaveBeenCalledOnce();
  });

  test('Should render the tabs content', () => {
    render(<InterceptorAssetView etag="etag" originalInterceptor={interceptor()} />);

    expect(screen.getByText('tabs-content')).toBeInTheDocument();
  });

  test('passes routing options and warnings to the tabs', () => {
    const plugins = { options: ['guard'] };
    render(<InterceptorAssetView etag="etag" originalInterceptor={interceptor()} plugins={plugins} translators={[]} />);

    expect(tabsProps).toHaveBeenCalledWith(expect.objectContaining({ plugins, translators: [] }));
  });

  test('Should mark the entity read-only and hide the format selector when config-file-sourced', () => {
    const { unmount } = render(
      <InterceptorAssetView etag="etag" originalInterceptor={interceptor()} isConfigFileSource />,
    );

    expect(setEntityReadOnly).toHaveBeenCalledWith(true);
    expect(capturedJsonConfiguration?.onHideFormatSelector?.()).toBe(true);

    unmount();

    expect(setEntityReadOnly).toHaveBeenLastCalledWith(false);
  });

  test('Should not mark the entity read-only for an admin-backed interceptor', () => {
    render(<InterceptorAssetView etag="etag" originalInterceptor={interceptor()} />);

    expect(setEntityReadOnly).toHaveBeenCalledWith(false);
  });
});
