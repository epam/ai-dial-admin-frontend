'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removePlugin, updatePlugin } from '@/src/app/[lang]/platform-plugins/actions';
import { usePluginProviders } from '@/src/components/Assets/Platform/Plugins/use-plugin-providers';
import { usePluginSettings } from '@/src/components/Assets/Platform/Plugins/use-plugin-settings';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { usePluginsFolder } from '@/src/context/assets/PluginsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { DialPluginResource } from '@/src/models/dial/resource';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';
import TabsContent from './TabsContent';

interface Props {
  etag: string;
  originalPlugin: DialPluginResource;
  isConfigFileSource?: boolean;
}

const isSettingsObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const PluginAssetView: FC<Props> = ({ etag, originalPlugin, isConfigFileSource }) => {
  const t = useI18n();
  const tabs = getTabsForAsset(t, ApplicationRoute.PlatformPlugins);
  const router = useRouter();
  const { fetchFiles } = usePluginsFolder();
  const { showNotification } = useNotification();
  const { setEntityReadOnly } = useAppContext();
  const getReqRef = useRef(useProtectedRequest());
  const providerState = usePluginProviders();

  useEffect(() => {
    setEntityReadOnly(!!isConfigFileSource);
    return () => setEntityReadOnly(false);
  }, [isConfigFileSource, setEntityReadOnly]);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedPlugin, setSelectedPlugin] = useState(structuredClone(originalPlugin));
  const [isChanged, setIsChanged] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);
  const onChangeSettings = useCallback((settings: Record<string, unknown>) => {
    setSelectedPlugin((current) => ({ ...current, settings }));
  }, []);
  const settingsDraft = usePluginSettings(selectedPlugin.settings, onChangeSettings);
  const { reset: resetSettings } = settingsDraft;

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => {
        if (settingsDraft.isValid) setIsEditorEnabled((prev) => !prev);
      },
      onHideFormatSelector: () => !!isConfigFileSource,
    }),
    [isEditorEnabled, isConfigFileSource, settingsDraft.isValid],
  );

  useEffect(() => {
    setSelectedPlugin(structuredClone(originalPlugin));
  }, [originalPlugin]);

  useEffect(() => {
    if (Object.keys(selectedPlugin).length && originalPlugin) {
      setIsChanged(settingsDraft.hasInvalidDraft || !isEqualSkippingUndefined(originalPlugin, selectedPlugin));
    }
  }, [selectedPlugin, originalPlugin, settingsDraft.hasInvalidDraft]);

  const onDiscard = useCallback(() => {
    setSelectedPlugin(structuredClone(originalPlugin));
    resetSettings(originalPlugin.settings);
    setDiscardKey((prev) => prev + 1);
  }, [originalPlugin, resetSettings]);

  const onSave = useCallback(async () => {
    if (
      !settingsDraft.isValid ||
      typeof selectedPlugin.pluginId !== 'string' ||
      !selectedPlugin.pluginId.trim() ||
      (selectedPlugin.settings !== undefined && !isSettingsObject(selectedPlugin.settings))
    )
      return;
    const res = await getReqRef.current(updatePlugin, selectedPlugin, etag);
    if (res.success) {
      showNotification(
        getSuccessNotification(
          getUpdateNotificationTitle(ApplicationRoute.PlatformPlugins, t),
          getUpdateNotificationDescription(
            ApplicationRoute.PlatformPlugins,
            selectedPlugin.name ?? selectedPlugin._metadata?.name,
            t,
          ),
        ),
      );
      fetchFiles(selectedPlugin._metadata?.folderId ?? '');
      router.refresh();
    } else {
      showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
    }
  }, [selectedPlugin, etag, showNotification, t, router, fetchFiles, settingsDraft.isValid]);

  const onChangeActiveTab = useCallback(
    (tab: EntityViewTab) => {
      if (settingsDraft.isValid) setActiveTab(tab);
    },
    [settingsDraft.isValid],
  );

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ApplicationRoute.PlatformPlugins}
        entity={selectedPlugin}
        etag={etag}
        isChanged={isChanged}
        onDiscard={onDiscard}
        onSave={onSave}
        tabs={tabs}
        jsonConfiguration={jsonConfiguration}
        activeTab={activeTab}
        onChangeActiveTab={onChangeActiveTab}
        onRemove={removePlugin}
        getAssetContext={usePluginsFolder}
      />

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedPlugin}
            setSelectedEntity={setSelectedPlugin}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent
            activeTab={activeTab}
            selectedPlugin={selectedPlugin}
            providerState={providerState}
            settingsDraft={settingsDraft}
            isReadOnly={isConfigFileSource}
            onChange={setSelectedPlugin}
          />
        )}
      </div>
    </div>
  );
};

export default PluginAssetView;
