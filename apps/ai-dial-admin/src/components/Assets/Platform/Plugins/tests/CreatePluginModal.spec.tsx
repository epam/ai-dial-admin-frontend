import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import * as pluginActions from '@/src/app/[lang]/platform-plugins/actions';
import CreatePluginModal from '@/src/components/Assets/Platform/Plugins/CreatePluginModal';
import { ButtonsI18nKey, EntityFieldsI18nKey, PluginI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';

const providers = [
  { id: 'alpha', targets: ['model'], description: 'Alpha' },
  { id: 'beta', targets: ['router'], description: 'Beta' },
];

describe('CreatePluginModal', () => {
  beforeEach(() => {
    vi.spyOn(pluginActions, 'getPluginProviders').mockResolvedValue({ success: true, response: providers });
  });

  const renderWizard = (onCreate = vi.fn().mockResolvedValue({ success: true }), names: string[] = []) => {
    const onClose = vi.fn();
    render(<CreatePluginModal isOpen names={names} onClose={onClose} onCreate={onCreate} />);
    return { onCreate, onClose };
  };

  const typeName = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeEnabled(),
    );
    const input = screen.getByRole('textbox', { name: /id/i });
    await user.click(input);
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard(name);
    expect(input).toHaveValue(name);
  };

  const fillProperties = async (user: ReturnType<typeof userEvent.setup>, name = 'instance') => {
    await typeName(user, name);
    await user.click(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) }));
    await user.click(within(screen.getByRole('listbox')).getByText('alpha'));
  };

  test('blocks progression until a valid name and available provider are selected', async () => {
    const user = userEvent.setup();
    const { onCreate } = renderWizard();
    const next = screen.getByRole('button', { name: ButtonsI18nKey.Next });
    expect(next).toBeDisabled();
    await typeName(user, 'instance');
    expect(next).toBeDisabled();
    await user.click(await screen.findByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) }));
    await user.click(within(screen.getByRole('listbox')).getByText('alpha'));
    expect(next).toBeEnabled();
    expect(onCreate).not.toHaveBeenCalled();
  });

  test.each(['taken', 'bad/name'])('blocks an invalid or duplicate name: %s', async (name) => {
    const user = userEvent.setup();
    renderWizard(undefined, ['taken']);
    await fillProperties(user, name);
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();
  });

  test('creates with default settings and navigates on success', async () => {
    const user = userEvent.setup();
    const { onCreate, onClose } = renderWizard();
    await fillProperties(user);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
    expect(screen.getByRole('heading', { name: TabsI18nKey.Settings }).parentElement).toHaveClass('h-[540px]');
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{}');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledOnce());
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'instance', pluginId: 'alpha', settings: {} }),
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(notificationMock.showNotification).toHaveBeenCalled();
  });

  test('keeps settings when navigating back and changing providers', async () => {
    const user = userEvent.setup();
    const { onCreate } = renderWizard();
    await fillProperties(user);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('{"unknown":true}');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, beta/ })).toHaveAccessibleDescription('Beta');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"unknown":true}');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
    await vi.waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ pluginId: 'beta', settings: { unknown: true } })),
    );
  });

  test.each(['{', '[]'])('blocks creation and back navigation for invalid object settings: %s', async (value) => {
    const user = userEvent.setup();
    const { onCreate } = renderWizard();
    await fillProperties(user);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste(value);
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));
    expect(editor).toHaveValue(value);
    expect(onCreate).not.toHaveBeenCalled();
  });

  test('keeps settings and shows the Core rejection', async () => {
    const user = userEvent.setup();
    const onCreate = vi
      .fn()
      .mockResolvedValue({ success: false, errorHeader: 'Invalid', errorMessage: 'Core rejected settings' });
    renderWizard(onCreate);
    await fillProperties(user);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('{"unknown":true}');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Core rejected settings' }),
      ),
    );
    expect(editor).toHaveValue('{"unknown":true}');
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });
});
