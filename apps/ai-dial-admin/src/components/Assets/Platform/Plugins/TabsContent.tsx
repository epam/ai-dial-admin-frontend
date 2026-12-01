'use client';

import { FC } from 'react';

import { PluginProvidersState, PluginSettingsDraft } from '@/src/components/Assets/Platform/Plugins/models';
import PluginSettings from '@/src/components/Assets/Platform/Plugins/Settings';
import { DialPluginResource } from '@/src/models/dial/resource';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import PluginAssetProperties from './Properties';

interface Props {
  activeTab: EntityViewTab;
  selectedPlugin: DialPluginResource;
  providerState: PluginProvidersState;
  settingsDraft: PluginSettingsDraft;
  isReadOnly?: boolean;
  onChange: (plugin: DialPluginResource) => void;
}

const TabsContent: FC<Props> = ({ activeTab, selectedPlugin, providerState, settingsDraft, isReadOnly, onChange }) => {
  const provider = providerState.providers.find((item) => item.id === selectedPlugin.pluginId);

  return (
    <>
      {activeTab === EntityViewTab.Properties && (
        <PluginAssetProperties asset={selectedPlugin} providerState={providerState} onChange={onChange} />
      )}
      {activeTab === EntityViewTab.Settings && (
        <PluginSettings
          value={selectedPlugin.settings ?? {}}
          schema={provider?.settingsSchema}
          jsonText={settingsDraft.text}
          isJsonValid={settingsDraft.isValid}
          readonly={isReadOnly}
          onChangeText={settingsDraft.onChangeText}
          onChangeValue={settingsDraft.onChangeValue}
        />
      )}
    </>
  );
};

export default TabsContent;
