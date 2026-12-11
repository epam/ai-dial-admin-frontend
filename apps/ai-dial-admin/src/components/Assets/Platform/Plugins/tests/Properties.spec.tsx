import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import PluginAssetProperties from '@/src/components/Assets/Platform/Plugins/Properties';
import { PluginProvidersState } from '@/src/components/Assets/Platform/Plugins/models';
import { BasicI18nKey, EntityFieldsI18nKey, PluginI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { DialPluginResource } from '@/src/models/dial/resource';
import { appContextMock } from '@/test-mocks/app-context';

const asset: DialPluginResource = {
  name: 'my-plugin',
  pluginId: 'alpha',
  settings: { deployment: 'gpt-4' },
};
const providerState: PluginProvidersState = {
  providers: [{ id: 'alpha', targets: ['model'], description: 'Alpha provider' }],
  isLoading: false,
  hasError: false,
};

describe('PluginAssetProperties', () => {
  test('shows available provider metadata but omits an unavailable schema', () => {
    render(<PluginAssetProperties asset={asset} providerState={providerState} onChange={vi.fn()} />);
    expect(screen.getByText('alpha')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ })).toHaveAccessibleDescription(
      'Alpha provider',
    );
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.description })).toBeNull();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue('model');
    expect(screen.queryByRole('region', { name: TabsI18nKey.Schema })).toBeNull();
    expect(screen.queryByText(EntityFieldsI18nKey.displayName)).toBeNull();
  });

  test('shows a schema section for an empty schema object', () => {
    render(
      <PluginAssetProperties
        asset={asset}
        providerState={{
          providers: [{ id: 'alpha', targets: [], settingsSchema: {} }],
          isLoading: false,
          hasError: false,
        }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('region', { name: TabsI18nKey.Schema })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: EntityFieldsI18nKey.description })).toBeNull();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue(PluginI18nKey.NoMetadata);
  });

  test('renders the selected provider schema read-only and switches metadata and schema with the provider', async () => {
    const user = userEvent.setup();
    const state: PluginProvidersState = {
      providers: [
        {
          id: 'alpha',
          targets: ['model'],
          description: 'Alpha provider',
          settingsSchema: { type: 'object', properties: { alphaField: { type: 'string', pattern: '^hello' } } },
        },
        {
          id: 'beta',
          targets: ['router'],
          description: 'Beta provider',
          settingsSchema: { type: 'object', properties: { betaField: { type: 'string' } } },
        },
        { id: 'gamma', targets: ['application'] },
      ],
      isLoading: false,
      hasError: false,
    };
    const onChange = vi.fn();
    const ControlledProperties = () => {
      const [current, setCurrent] = useState(asset);
      return (
        <PluginAssetProperties
          asset={current}
          providerState={state}
          onChange={(next) => {
            onChange(next);
            setCurrent(next);
          }}
        />
      );
    };
    render(<ControlledProperties />);
    const schema = screen.getByRole('region', { name: TabsI18nKey.Schema });
    const pluginId = screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ });
    expect(pluginId).toHaveAccessibleDescription('Alpha provider');
    const targets = screen.getByRole('textbox', { name: PluginI18nKey.Targets });
    expect(pluginId.compareDocumentPosition(targets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(targets.compareDocumentPosition(schema) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(await within(schema).findByText('alphaField')).toBeInTheDocument();
    expect(within(schema).queryByRole('button', { name: BasicI18nKey.AddField })).toBeNull();
    expect(within(schema).queryByRole('textbox')).toBeNull();
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, alpha/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('beta'));
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, beta/ })).toHaveAccessibleDescription(
      'Beta provider',
    );
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue('router');
    expect(await within(schema).findByText('betaField')).toBeInTheDocument();
    expect(within(schema).queryByText('alphaField')).toBeNull();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ pluginId: 'beta', settings: asset.settings }));
    await user.click(screen.getByRole('combobox', { name: /Plugin.PluginId, beta/ }));
    await user.click(within(screen.getByRole('listbox')).getByText('gamma'));
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue('application');
    expect(screen.getByRole('combobox', { name: /Plugin.PluginId, gamma/ })).toHaveAccessibleDescription('');
    expect(screen.queryByRole('region', { name: TabsI18nKey.Schema })).toBeNull();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ pluginId: 'gamma', settings: asset.settings }));
  });

  test('preserves an unavailable ID when provider discovery fails', () => {
    const onChange = vi.fn();
    render(
      <PluginAssetProperties
        asset={asset}
        providerState={{ providers: [], isLoading: false, hasError: true }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('alpha')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('disables provider selection for a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    render(<PluginAssetProperties asset={asset} providerState={providerState} onChange={vi.fn()} />);
    expect(screen.getByRole('combobox', { name: new RegExp(PluginI18nKey.PluginId) })).toBeDisabled();
  });
});
