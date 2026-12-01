import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import TabsContent from '@/src/components/Assets/Platform/Plugins/TabsContent';
import { PluginProvidersState, PluginSettingsDraft } from '@/src/components/Assets/Platform/Plugins/models';
import { CompareI18nKey, EntitiesI18nKey, PluginI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { DialPluginResource } from '@/src/models/dial/resource';
import { EntityViewTab } from '@/src/utils/tabs/utils';

const plugin: DialPluginResource = { name: 'my-plugin', pluginId: 'alpha', settings: { retained: true } };
const providerState: PluginProvidersState = {
  providers: [{ id: 'alpha', targets: ['model'] }],
  isLoading: false,
  hasError: false,
};
const settingsDraft: PluginSettingsDraft = {
  text: '{"retained":true}',
  isValid: true,
  hasInvalidDraft: false,
  onChangeText: vi.fn(),
  onChangeValue: vi.fn(),
  reset: vi.fn(),
};
const renderTab = (activeTab: EntityViewTab) =>
  render(
    <TabsContent
      activeTab={activeTab}
      selectedPlugin={plugin}
      providerState={providerState}
      settingsDraft={settingsDraft}
      onChange={vi.fn()}
    />,
  );

describe('TabsContent', () => {
  test('shows Properties and provider metadata on the Properties tab', () => {
    renderTab(EntityViewTab.Properties);
    expect(screen.queryByRole('region', { name: TabsI18nKey.Schema })).toBeNull();
    expect(screen.getByRole('textbox', { name: PluginI18nKey.Targets })).toHaveValue('model');
    expect(screen.queryByRole('combobox', { name: new RegExp(CompareI18nKey.View) })).toBeNull();
  });

  test('shows settings in JSON mode and disables Form when there is no schema', async () => {
    const user = userEvent.setup();
    renderTab(EntityViewTab.Settings);
    const selector = screen.getByRole('combobox', {
      name: new RegExp(`${CompareI18nKey.View}.*${PluginI18nKey.JSONEditor}`),
    });
    expect(selector).toBeInTheDocument();
    expect(screen.getByText(PluginI18nKey.NoSchema)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"retained":true}');
    await user.click(selector);
    expect(screen.getByRole('option', { name: EntitiesI18nKey.Form })).toHaveAttribute('aria-disabled', 'true');
  });

  test('does not render Properties or Settings for the Roles tab', () => {
    renderTab(EntityViewTab.Roles);
    expect(screen.queryByRole('region', { name: TabsI18nKey.Schema })).toBeNull();
    expect(screen.queryByRole('combobox', { name: new RegExp(CompareI18nKey.View) })).toBeNull();
  });
});
