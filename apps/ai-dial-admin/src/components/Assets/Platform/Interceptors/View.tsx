'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removeInterceptor, updateInterceptor } from '@/src/app/[lang]/platform-interceptors/actions';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { useAppContext } from '@/src/context/AppContext';
import { useInterceptorsFolder } from '@/src/context/assets/InterceptorsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { DialInterceptorResource } from '@/src/models/dial/resource';
import type { CatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';
import { ENTITY_VIEW_CLASS_NAME, DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import TabsContent from './TabsContent';
import { useInterceptorInterfaceValidation } from './use-interceptor-interface-validation';

interface Props {
  etag: string;
  originalInterceptor: DialInterceptorResource;
  catalogSchemas?: CatalogSchemaOptions;
  plugins?: PluginOptions;
  translators?: ResourceInfo[];
  /** True when `originalInterceptor` came from Core's config-file population (`config-file-entity-views`), not the admin backend. */
  isConfigFileSource?: boolean;
}

const InterceptorAssetView: FC<Props> = ({
  etag,
  originalInterceptor,
  catalogSchemas,
  plugins,
  translators,
  isConfigFileSource,
}) => {
  const t = useI18n();
  const tabs = getTabsForAsset(t, ApplicationRoute.PlatformInterceptors);
  const router = useRouter();
  const { fetchFiles } = useInterceptorsFolder();
  const { showNotification } = useNotification();
  const getReqRef = useRef(useProtectedRequest());
  const { setEntityReadOnly } = useAppContext();

  // Config-file entities have no write endpoint and no admin-backend "compare with Core" projection
  // of their own (they already *are* Core's view) — see `config-file-entity-views`.
  useEffect(() => {
    setEntityReadOnly(!!isConfigFileSource);
    return () => setEntityReadOnly(false);
  }, [isConfigFileSource, setEntityReadOnly]);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedInterceptor, setSelectedInterceptor] = useState(structuredClone(originalInterceptor));
  const { hasInvalidTranslatorUrl, hasPluginOverrideConflict } = useInterceptorInterfaceValidation(selectedInterceptor);
  const [isChanged, setIsChanged] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
      // A config-file-sourced entity has no admin-backend "compare with Core" projection of its own —
      // it already is Core's own view — so the ADMIN|CORE format selector has nothing to switch to.
      onHideFormatSelector: () => !!isConfigFileSource,
    }),
    [isEditorEnabled, isConfigFileSource],
  );

  useEffect(() => {
    setSelectedInterceptor(structuredClone(originalInterceptor));
  }, [originalInterceptor]);

  useEffect(() => {
    if (Object.keys(selectedInterceptor).length && originalInterceptor) {
      setIsChanged(!isEqualSkippingUndefined(originalInterceptor, selectedInterceptor));
    }
  }, [selectedInterceptor, originalInterceptor]);

  const onDiscard = useCallback(() => {
    setSelectedInterceptor(structuredClone(originalInterceptor));
    setDiscardKey((prev) => prev + 1);
  }, [originalInterceptor]);

  const onSave = useCallback(() => {
    if (hasInvalidTranslatorUrl || hasPluginOverrideConflict) return;
    getReqRef.current(updateInterceptor, selectedInterceptor, etag).then((res) => {
      if (res.success) {
        showNotification(
          getSuccessNotification(
            getUpdateNotificationTitle(ApplicationRoute.PlatformInterceptors, t),
            getUpdateNotificationDescription(ApplicationRoute.PlatformInterceptors, selectedInterceptor.name, t),
          ),
        );
        fetchFiles(selectedInterceptor._metadata?.folderId ?? '');
        router.refresh();
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [
    selectedInterceptor,
    etag,
    showNotification,
    t,
    router,
    fetchFiles,
    hasInvalidTranslatorUrl,
    hasPluginOverrideConflict,
  ]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ApplicationRoute.PlatformInterceptors}
        entity={selectedInterceptor}
        etag={etag}
        isChanged={isChanged}
        isSaveDisabled={hasInvalidTranslatorUrl || hasPluginOverrideConflict}
        onDiscard={onDiscard}
        onSave={onSave}
        tabs={tabs}
        jsonConfiguration={jsonConfiguration}
        activeTab={activeTab}
        onChangeActiveTab={setActiveTab}
        onRemove={removeInterceptor}
        getAssetContext={useInterceptorsFolder}
      />

      <div className={DETAIL_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedInterceptor}
            setSelectedEntity={setSelectedInterceptor}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent
            activeTab={activeTab}
            selectedInterceptor={selectedInterceptor}
            catalogSchemas={catalogSchemas}
            plugins={plugins}
            translators={translators}
            onChange={setSelectedInterceptor}
          />
        )}
      </div>
    </div>
  );
};

export default InterceptorAssetView;
