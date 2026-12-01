import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import * as pluginActions from '@/src/app/[lang]/platform-plugins/actions';
import PluginAssetView from '@/src/components/Assets/Platform/Plugins/View';
import { ButtonsI18nKey, EntitiesI18nKey, PluginI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { DialPluginResource } from '@/src/models/dial/resource';
import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { saveValidationMock } from '@/test-mocks/save-validation';

const plugin: DialPluginResource = {
  name: 'my-plugin',
  pluginId: 'alpha',
  settings: { retained: true },
  _metadata: { name: 'my-plugin', path: 'my-plugin', folderId: '' },
};

const renderView = (isConfigFileSource = false) =>
  render(
    <SaveValidationContextProvider>
      <PluginAssetView etag="etag" originalPlugin={plugin} isConfigFileSource={isConfigFileSource} />
    </SaveValidationContextProvider>,
  );

describe('PluginAssetView', () => {
  beforeEach(() => {
    saveValidationMock.useRealContext();
    vi.spyOn(pluginActions, 'getPluginProviders').mockResolvedValue({
      success: true,
      response: [
        { id: 'alpha', targets: ['model'] },
        { id: 'beta', targets: ['router'] },
      ],
    });
    vi.spyOn(pluginActions, 'updatePlugin').mockResolvedValue({ success: true });
  });

  test('saves an edited provider with the fetched ETag and refreshes', async () => {
    const user = userEvent.setup();
    renderView();
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ })).toBeEnabled());
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(pluginActions.updatePlugin).toHaveBeenCalledWith(
      expect.objectContaining({ pluginId: 'beta', settings: { retained: true } }),
      'etag',
    );
    expect(notificationMock.showNotification).toHaveBeenCalled();
  });

  test('discards a provider edit', async () => {
    const user = userEvent.setup();
    renderView();
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ })).toBeEnabled());
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Discard }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: ButtonsI18nKey.Discard }));
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ })).toBeInTheDocument();
  });

  test('shows a Core rejection and retains the edited provider', async () => {
    vi.mocked(pluginActions.updatePlugin).mockResolvedValue({
      success: false,
      status: 422,
      errorHeader: 'Invalid',
      errorMessage: 'Core rejected settings',
    });
    const user = userEvent.setup();
    renderView();
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ })).toBeEnabled());
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Core rejected settings' }),
      ),
    );
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, beta/ })).toBeInTheDocument();
    expect(navigationMock.router.refresh).not.toHaveBeenCalled();
  });

  test('shows Properties and Settings but no Roles tab', async () => {
    renderView();
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeEnabled(),
    );
    expect(screen.getByRole('tab', { name: TabsI18nKey.Properties })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: TabsI18nKey.Settings })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: TabsI18nKey.Roles })).toBeNull();
  });

  test('retains an invalid settings draft and blocks save and tab navigation', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Settings }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('[]');
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Properties }));
    expect(editor).toHaveValue('[]');
    expect(pluginActions.updatePlugin).not.toHaveBeenCalled();
  });

  test('opens whole-entry JSON with the provider and settings', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('switch', { name: EntitiesI18nKey.JSONEditor }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    expect((editor as HTMLTextAreaElement).value).toContain('"pluginId": "alpha"');
    expect((editor as HTMLTextAreaElement).value).toContain('"retained": true');
  });

  test('keeps a valid settings object after Core rejects it', async () => {
    vi.mocked(pluginActions.updatePlugin).mockResolvedValue({
      success: false,
      status: 422,
      errorMessage: 'Invalid settings',
    });
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Settings }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('{"retained":false,"unknown":123}');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Invalid settings' }),
      ),
    );
    expect(editor).toHaveValue('{"retained":false,"unknown":123}');
    expect(pluginActions.updatePlugin).toHaveBeenCalledWith(
      expect.objectContaining({ settings: { retained: false, unknown: 123 } }),
      'etag',
    );
  });

  test('marks a config-file source read-only', async () => {
    const user = userEvent.setup();
    renderView(true);
    expect(appContextMock.setEntityReadOnly).toHaveBeenCalledWith(true);
    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Settings }));
    expect(screen.queryByRole('textbox', { name: 'JSON editor' })).toBeNull();
    expect(screen.getByText(/"retained": true/)).toBeInTheDocument();
  });
});
