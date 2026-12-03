import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import PluginCreateProperties from '@/src/components/Assets/Platform/Plugins/CreateProperties';
import { PluginProvidersState } from '@/src/components/Assets/Platform/Plugins/models';
import { BasicI18nKey, EntityFieldsI18nKey, PluginI18nKey } from '@/src/constants/i18n';
import { saveValidationMock } from '@/test-mocks/save-validation';

const providerState: PluginProvidersState = {
  providers: [
    { id: 'alpha', targets: ['model'], description: 'Alpha provider' },
    { id: 'beta', targets: ['router'] },
  ],
  isLoading: false,
  hasError: false,
};

const renderProperties = (state = providerState, pluginId = '', onChangeEntity = vi.fn()) =>
  render(
    <PluginCreateProperties
      entity={{ name: 'instance', pluginId, settings: { retained: true } }}
      names={[]}
      providerState={state}
      onChangeEntity={onChangeEntity}
      isModal
    />,
  );

describe('PluginCreateProperties', () => {
  test('shows PluginId and Targets before the provided read-only description', () => {
    renderProperties(providerState, 'alpha');
    const pluginId = screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) });
    const targets = screen.getByRole('textbox', { name: PluginI18nKey.Targets });
    const description = screen.getByRole('textbox', { name: EntityFieldsI18nKey.description });
    expect(targets).toHaveValue('model');
    expect(description).toHaveValue('Alpha provider');
    expect(description).toBeDisabled();
    expect(pluginId.compareDocumentPosition(targets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(targets.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('omits description when the selected provider has none', () => {
    renderProperties(providerState, 'beta');
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.description })).toBeNull();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue('router');
  });

  test('omits blank descriptions and retains the targets fallback', () => {
    renderProperties(
      { providers: [{ id: 'empty', targets: [], description: '  ' }], isLoading: false, hasError: false },
      'empty',
    );
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.description })).toBeNull();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue(PluginI18nKey.NoMetadata);
  });

  test('shows a loader instead of the selector while providers load', () => {
    renderProperties({ providers: [], isLoading: true, hasError: false });

    expect(screen.getByRole('status', { name: BasicI18nKey.Loading })).toBeInTheDocument();
    expect(screen.getByText(PluginI18nKey.PluginId)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue(PluginI18nKey.NoMetadata);
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.description })).toBeNull();
    expect(screen.queryByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeNull();
  });

  test('shows only the selector when provider discovery is empty or fails', () => {
    const { rerender } = renderProperties({ providers: [], isLoading: false, hasError: false });
    expect(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeDisabled();
    expect(screen.queryByRole('status')).toBeNull();

    rerender(
      <PluginCreateProperties
        entity={{}}
        names={[]}
        providerState={{ providers: [], isLoading: false, hasError: true }}
        onChangeEntity={vi.fn()}
      />,
    );
    expect(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeDisabled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('retains a stale provider ID without changing it', () => {
    const onChangeEntity = vi.fn();
    renderProperties(providerState, 'retired', onChangeEntity);
    expect(screen.getByText('retired')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
    expect(onChangeEntity).not.toHaveBeenCalled();
  });

  test('marks the ID invalid for a duplicate or a slash', async () => {
    const user = userEvent.setup();
    render(
      <PluginCreateProperties
        entity={{ name: '' }}
        names={['taken']}
        providerState={providerState}
        onChangeEntity={vi.fn()}
        isModal
      />,
    );
    const id = screen.getByRole('textbox', { name: new RegExp(EntityFieldsI18nKey.id, 'i') });
    await user.type(id, 'taken');
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ field: 'name', isValid: false }),
    );
    await user.clear(id);
    await user.type(id, 'a/b');
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ field: 'name', isValid: false }),
    );
  });

  test('selects a provider without changing settings', async () => {
    const onChangeEntity = vi.fn();
    const user = userEvent.setup();
    renderProperties(providerState, 'alpha', onChangeEntity);
    await user.click(screen.getByText('alpha'));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    expect(onChangeEntity).toHaveBeenCalledWith(
      expect.objectContaining({ pluginId: 'beta', settings: { retained: true } }),
    );
  });
});
