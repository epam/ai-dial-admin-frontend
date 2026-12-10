'use client';

import { FC, Ref } from 'react';

import RouterAssetProperties from '@/src/components/Assets/Platform/Routers/Properties';
import RouterResourceDependencies from '@/src/components/Assets/Platform/Routers/ResourceDependencies';
import ModelResourceFeatures from '@/src/components/Assets/Platform/Models/Features';
import ParametersTab from '@/src/components/Applications/ParametersTab/ParametersTab';
import CatalogPropertiesEditor from '@/src/components/CatalogProperties/CatalogPropertiesEditor';
import { useCatalogProperties } from '@/src/components/CatalogProperties/use-catalog-properties';
import AssetRoles from '@/src/components/EntityView/Roles/AssetRoles';
import { FrameCallbacks, FrameRendererHandle } from '@/src/components/FrameRenderer/models';
import { DialApplication, DialApplicationScheme } from '@/src/models/dial/application';
import { DialModelResource, DialRouterResource } from '@/src/models/dial/resource';
import { LinkTargetOptions } from '@/src/models/dial/resource-dependency';
import { DialRole } from '@/src/models/dial/role';
import type { CatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';

interface Props {
  activeTab: EntityViewTab;
  selectedRouter: DialRouterResource;
  roles: DialRole[];
  translators?: ResourceInfo[];
  plugins?: PluginOptions;
  catalogSchemas?: CatalogSchemaOptions;
  schemes?: DialApplicationScheme[];
  linkTargets?: LinkTargetOptions;
  isEditorEnabled?: boolean;
  isChanged?: boolean;
  discardKey?: number;
  frameRef?: Ref<FrameRendererHandle>;
  frameCallbacks?: FrameCallbacks;
  onSave?: () => void;
  onChange: (router: DialRouterResource) => void;
}

const TabsContent: FC<Props> = ({
  activeTab,
  selectedRouter,
  roles,
  translators,
  plugins,
  catalogSchemas,
  schemes,
  linkTargets,
  isEditorEnabled,
  isChanged,
  discardKey,
  frameRef,
  frameCallbacks,
  onSave,
  onChange,
}) => {
  const catalogProperties = useCatalogProperties(selectedRouter.catalogSchemaId, selectedRouter.catalogProperties);

  return (
    <>
      {activeTab === EntityViewTab.Properties && (
        <RouterAssetProperties
          asset={selectedRouter}
          translators={translators}
          plugins={plugins}
          catalogSchemas={catalogSchemas}
          schemes={schemes}
          onChange={onChange}
        />
      )}

      {activeTab === EntityViewTab.Features && (
        // A router's `features` are the model feature set (Core builds them with the same `createDeploymentFeatures`).
        <ModelResourceFeatures
          entity={selectedRouter as unknown as DialModelResource}
          onChangeEntity={(entity) => onChange(entity as unknown as DialRouterResource)}
        />
      )}

      {activeTab === EntityViewTab.Parameters && (
        <ParametersTab
          application={selectedRouter as unknown as DialApplication}
          applicationSchemes={schemes}
          isEditorEnabled={isEditorEnabled}
          isUiViewForced={!selectedRouter.applicationTypeSchemaId}
          view={ApplicationRoute.PlatformRouters}
          isChanged={isChanged}
          discardKey={discardKey}
          frameRef={frameRef}
          frameCallbacks={frameCallbacks}
          onSave={onSave}
          onChange={(router) => onChange(router as unknown as DialRouterResource)}
        />
      )}

      {activeTab === EntityViewTab.ResourceDependencies && (
        <RouterResourceDependencies router={selectedRouter} linkTargets={linkTargets} onChange={onChange} />
      )}

      {activeTab === EntityViewTab.Catalog && (
        <CatalogPropertiesEditor
          {...catalogProperties}
          schemaId={selectedRouter.catalogSchemaId}
          values={selectedRouter.catalogProperties}
          onChange={(catalogProperties) => onChange({ ...selectedRouter, catalogProperties })}
        />
      )}

      {activeTab === EntityViewTab.Roles && (
        <AssetRoles view={ApplicationRoute.PlatformRouters} asset={selectedRouter} roles={roles} onChange={onChange} />
      )}
    </>
  );
};

export default TabsContent;
