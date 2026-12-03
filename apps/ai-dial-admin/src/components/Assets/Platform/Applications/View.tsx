'use client';

import { useRouter } from 'next/navigation';
import { Dispatch, FC, SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { cloneDeep } from 'lodash';

import { removePlatformApplication, updatePlatformApplication } from '@/src/app/[lang]/assets-applications/actions';
import { getAppRunner } from '@/src/components/Applications/ParametersTab/utils';
import TabsContent from '@/src/components/Applications/View/TabsContent';
import { resolveAppRunnerScheme } from '@/src/components/SourceField/Application/resolve-app-runner';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import { getAssetApplicationDeploymentId } from '@/src/components/TryOut/Deployment/utils/get-asset-deployment-id';
import DeploymentTryOutButton from '@/src/components/TryOut/Deployment/DeploymentTryOutButton';
import ApplicationGrafanaLinks from '@/src/components/Assets/ApplicationGrafanaLinks/ApplicationGrafanaLinks';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { useIframeSaveFeedback } from '@/src/components/EntityView/hooks/use-iframe-save-feedback';
import { useParametersTabGuard } from '@/src/components/EntityView/hooks/use-parameters-tab-guard';
import EntityViewModals from '@/src/components/EntityView/Modals/EntityViewModals';
import { isAssetUnavailable } from '@/src/components/EntityView/Roles/utils';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { useAppsFolder } from '@/src/context/assets/AppsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { DialApplication, DialApplicationScheme } from '@/src/models/dial/application';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { DialInterceptor } from '@/src/models/dial/interceptor';
import { DialModel } from '@/src/models/dial/model';
import { DialPlatformApplicationResource } from '@/src/models/dial/resource';
import { LinkTargetOptions } from '@/src/models/dial/resource-dependency';
import { DialRole } from '@/src/models/dial/role';
import type { CatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { useEntityReadOnlyAt } from '@/src/hooks/use-entity-read-only-at';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { GrafanaTraceLinks } from '@/src/utils/grafana/models';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import {
  EntityViewTab,
  getTabsForAsset,
  rolesTab,
  toolsTab,
  withResourceDependenciesTab,
} from '@/src/utils/tabs/utils';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';

interface Props {
  etag: string;
  originalApp: AssetApp;
  models: DialModel[];
  applications: DialApplication[];
  schemes: DialApplicationScheme[];
  roles: DialRole[];
  interceptors: DialInterceptor[];
  globalInterceptors?: string[];
  translators?: ResourceInfo[];
  plugins?: PluginOptions;
  /** Names the Resource Dependencies tab offers as delegated link targets; absent on a read-only config-file view. */
  linkTargets?: LinkTargetOptions;
  catalogSchemas?: CatalogSchemaOptions;
  /** i18n keys for non-fatal problems from the server-side option reads, resolved here. */
  optionWarnings?: EntitiesI18nKey[];
  /** True when `originalApp` came from Core's config-file population (`config-file-entity-views`), not the admin backend. */
  isConfigFileSource?: boolean;
  grafanaLinks?: GrafanaTraceLinks | null;
}

/**
 * The platform bucket is the only `AssetsApplications` bucket with a Roles tab (Issue #4406) —
 * `getTabsForAsset`'s shared `AssetsApplications` branch stays untouched so the public bucket
 * (`AppView.tsx`) is unaffected. Inserted immediately before `Interceptors`, matching
 * `PlatformModels`' `[Properties, Features, Roles, Interceptors]` ordering, and computed alongside
 * the existing MCP-conditional `toolsTab` splice so both conditional insertions stay visible at one
 * call site.
 */
const withPlatformApplicationTabs = (
  t: (key: string) => string,
  baseTabs: ReturnType<typeof getTabsForAsset>,
  rolesWarning?: boolean,
) => {
  const interceptorsIndex = baseTabs.findIndex((tab) => tab.id === EntityViewTab.Interceptors);
  return baseTabs.toSpliced(interceptorsIndex, 0, rolesTab(t, rolesWarning));
};

/**
 * Platform-bucket application detail view. Core gives platform-bucket applications full field/tab
 * parity with public-bucket ones (MCP, Parameters, Features, external services, schema-rich apps —
 * everything except `function`/code-runtime apps, which Core rejects for this bucket, and
 * versioning/folders, which this bucket structurally lacks — see design.md's Context). So this reuses
 * the exact same `TabsContent`/tab components the public Apps view uses, passing
 * `view={ApplicationRoute.AssetsApplications}` through them: that value selects the *asset-shaped*
 * `DialApplicationResource` branch those components already have (as opposed to the admin-BE
 * config-entity shape), which is equally true for a platform-bucket resource — only the header chrome
 * (no version selector, no publish, no move) and which server actions get called differ here.
 */
const PlatformApplicationView: FC<Props> = ({
  etag: initialEtag,
  originalApp,
  models,
  applications,
  schemes,
  roles,
  interceptors,
  globalInterceptors,
  translators,
  plugins,
  linkTargets,
  catalogSchemas,
  optionWarnings,
  isConfigFileSource,
  grafanaLinks,
}) => {
  const t = useI18n();
  const router = useRouter();
  const { fetchFiles } = useAppsFolder();
  const { showNotification } = useNotification();
  const getReqRef = useRef(useProtectedRequest());
  const { visualizerConnector, featureFlags } = useAppContext();

  // Config-file entities have no write endpoint and no admin-backend "compare with Core" projection
  // of their own (they already *are* Core's view) — see `config-file-entity-views`. In unit mode the
  // owning unit's `write` decides too.
  useEntityReadOnlyAt(ApplicationRoute.AssetsApplications, originalApp.folderId, !!isConfigFileSource);

  const [etag, setEtag] = useState(initialEtag);
  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedApp, setSelectedApp] = useState(cloneDeep(originalApp));
  const [isChanged, setIsChanged] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);

  const selectedAppUserRoles = (selectedApp as unknown as DialPlatformApplicationResource).user_roles;

  const [appRunner, setAppRunner] = useState<DialApplicationScheme | undefined>(undefined);
  const schemaId = (selectedApp as unknown as DialPlatformApplicationResource).application_type_schema_id;

  useEffect(() => {
    let isCancelled = false;
    const foundRunner = getAppRunner(selectedApp, schemes);

    resolveAppRunnerScheme(foundRunner ?? { $id: schemaId }).then(({ runner, scheme }) => {
      if (!isCancelled) {
        setAppRunner(scheme ?? runner);
      }
    });

    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemaId]);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      isHideJsonSelector: () =>
        activeTab === EntityViewTab.Parameters &&
        (appRunner?.['dial:applicationTypeEditorUrl'] ||
          selectedApp.editorUrl ||
          (selectedApp as unknown as DialPlatformApplicationResource).editor_url),
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [activeTab, isEditorEnabled, appRunner, selectedApp],
  );

  // MCP-configured applications get a Tools tab the same way the public Apps view does — MCP is fully
  // supported for platform-bucket applications, unlike `function`/code-runtime apps. Only
  // `evaluationEnabled` is passed into `getTabsForAsset` so Audit (`analyticsUsageEnabled`) stays off.
  const tabs = useMemo(() => {
    const baseTabs = withResourceDependenciesTab(
      withPlatformApplicationTabs(
        t,
        getTabsForAsset(t, ApplicationRoute.AssetsApplications, {
          evaluationEnabled: featureFlags.evaluationEnabled,
        }),
        isAssetUnavailable(selectedAppUserRoles),
      ),
      t,
    );
    if (originalApp.mcp?.endpoint || appRunner?.['dial:applicationTypeMcp']) {
      return baseTabs.toSpliced(1, 0, toolsTab(t));
    }
    return baseTabs;
  }, [t, originalApp.mcp?.endpoint, appRunner, selectedAppUserRoles, featureFlags.evaluationEnabled]);

  useEffect(() => {
    setSelectedApp(cloneDeep(originalApp));
  }, [originalApp]);

  // Resyncs after a `router.refresh()` (a successful save re-fetches the page). A failed save updates
  // `etag` itself from the response below, without waiting for a refresh — Core returns its current
  // etag on every response, success or not, and a save rejected for an unrelated reason (e.g. a
  // validation error) still leaves the retry needing that fresher value or it fails precondition.
  useEffect(() => {
    setEtag(initialEtag);
  }, [initialEtag]);

  // An option list read from only one of Core's two populations is shown rather than withheld, so the
  // user has to be told the list is incomplete — otherwise a missing interceptor reads as deleted.
  useEffect(() => {
    optionWarnings?.forEach((warning) => {
      showNotification(getErrorNotification(t(EntitiesI18nKey.IncompleteOptionList), t(warning)));
    });
  }, [optionWarnings, showNotification, t]);

  useEffect(() => {
    if (Object.keys(selectedApp).length && originalApp) {
      setIsChanged(!isEqualSkippingUndefined(originalApp, selectedApp));
    }
  }, [selectedApp, originalApp]);

  const onDiscard = useCallback(() => {
    setDiscardKey((prev) => prev + 1);
    setSelectedApp(cloneDeep(originalApp));
  }, [originalApp]);

  const onSave = useCallback(() => {
    getReqRef
      .current(updatePlatformApplication, selectedApp as unknown as DialPlatformApplicationResource, etag)
      .then((res) => {
        if (res.etag) {
          setEtag(res.etag);
        }
        if (res.success) {
          showNotification(
            getSuccessNotification(
              getUpdateNotificationTitle(ApplicationRoute.AssetsApplications, t),
              getUpdateNotificationDescription(ApplicationRoute.AssetsApplications, selectedApp.name, t),
            ),
          );
          fetchFiles(selectedApp.folderId || selectedApp._metadata?.folderId || '');
          router.refresh();
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
  }, [selectedApp, etag, showNotification, t, router, fetchFiles]);

  const onIframeSaved = useCallback(() => {
    fetchFiles(selectedApp.folderId || selectedApp._metadata?.folderId || '');
  }, [fetchFiles, selectedApp.folderId, selectedApp._metadata?.folderId]);

  const { onIframeSaveSuccess, onIframeSaveError } = useIframeSaveFeedback({
    view: ApplicationRoute.AssetsApplications,
    entityName: selectedApp.name,
    onSaved: onIframeSaved,
  });

  const {
    frameRef,
    isIframeDirty,
    isIframeSaving,
    isIframeValid,
    onFrameDirtyChange,
    onFrameValidityChange,
    onFrameSaveSuccess,
    onFrameSaveError,
    onSaveIframe,
    onDiscardIframe,
    isModalOpen,
    modalType,
    onModalClose,
    onModalCancel,
    onModalConfirm,
    onChangeActiveTab,
  } = useParametersTabGuard({
    activeTab,
    isChanged,
    visualizerConnector,
    onSaveEntity: onSave,
    onDiscardEntity: onDiscard,
    onSetActiveTab: setActiveTab,
    onIframeSaveSuccess,
    onIframeSaveError,
  });

  const frameCallbacks = useMemo(
    () => ({
      onDirtyChange: onFrameDirtyChange,
      onValidityChange: onFrameValidityChange,
      onSaveSuccess: onFrameSaveSuccess,
      onSaveError: onFrameSaveError,
    }),
    [onFrameDirtyChange, onFrameValidityChange, onFrameSaveSuccess, onFrameSaveError],
  );

  const onSaveChanges = useCallback(() => {
    if (isIframeDirty) {
      onSaveIframe();
    } else {
      onSave();
    }
  }, [isIframeDirty, onSave, onSaveIframe]);

  const onDiscardChanges = useCallback(() => {
    if (isIframeDirty) {
      onDiscardIframe();
    } else {
      onDiscard();
    }
  }, [isIframeDirty, onDiscard, onDiscardIframe]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ApplicationRoute.AssetsApplications}
        entity={selectedApp}
        etag={etag}
        isChanged={isChanged || isIframeDirty}
        isSaving={isIframeSaving}
        isSaveDisabled={!isIframeValid}
        onDiscard={onDiscardChanges}
        onSave={onSaveChanges}
        tabs={tabs}
        jsonConfiguration={jsonConfiguration}
        activeTab={activeTab}
        onChangeActiveTab={onChangeActiveTab}
        onRemove={removePlatformApplication}
        getAssetContext={useAppsFolder}
      >
        <ApplicationGrafanaLinks links={grafanaLinks} />
        <DeploymentTryOutButton deployment={getAssetApplicationDeploymentId(originalApp)} />
      </SimpleEntityHeader>

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled && activeTab !== EntityViewTab.Parameters ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedApp}
            setSelectedEntity={setSelectedApp}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent
            activeTab={activeTab}
            names={[]}
            models={models}
            applications={applications}
            applicationSchemes={schemes}
            roles={roles}
            interceptors={interceptors}
            globalInterceptors={globalInterceptors}
            translators={translators}
            plugins={plugins}
            isPlatformApplication
            linkTargets={linkTargets}
            catalogSchemas={catalogSchemas}
            view={ApplicationRoute.AssetsApplications}
            selectedApplication={selectedApp}
            originalApplication={originalApp}
            isEditorEnabled={isEditorEnabled}
            isSkipRefresh
            discardKey={discardKey}
            isChanged={isChanged}
            frameRef={frameRef}
            frameCallbacks={frameCallbacks}
            onSave={onSaveChanges}
            onChangeApplication={setSelectedApp as (application: DialApplication) => void}
            setIsChanged={setIsChanged}
            setSelectedApplication={setSelectedApp as Dispatch<SetStateAction<DialApplication>>}
          />
        )}
      </div>

      <EntityViewModals
        isModalOpen={isModalOpen}
        modalType={modalType}
        handleConfirm={onModalConfirm}
        handleClose={onModalClose}
        handleCancel={onModalCancel}
      />
    </div>
  );
};

export default PlatformApplicationView;
