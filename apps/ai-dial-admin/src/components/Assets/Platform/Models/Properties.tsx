import { Input, Switch } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import CatalogSchemaField from '@/src/components/CatalogProperties/CatalogSchemaField';
import DescriptionControl from '@/src/components/BaseControls/Description';
import BaseUrlControl from '@/src/components/BaseControls/BaseUrlControl/BaseUrlControl';
import DisplayNameControl from '@/src/components/BaseControls/DisplayName';
import EndpointControl from '@/src/components/BaseControls/Endpoint/Endpoint';
import IconControl from '@/src/components/BaseControls/Icon';
import InterfacesField from '@/src/components/BaseControls/InterfacesField/InterfacesField';
import IntroControl from '@/src/components/BaseControls/Intro';
import MaxRetryAttempts from '@/src/components/BaseControls/MaxRetryAttempts';
import ModelTypeControl from '@/src/components/BaseControls/ModelType';
import OverrideNameControl from '@/src/components/BaseControls/OverrideName';
import TokenizerModelControl from '@/src/components/BaseControls/TokenizerModel';
import TopicsControl from '@/src/components/BaseControls/Topics';
import VersionControl from '@/src/components/BaseControls/Version';
import KeyValueGrid from '@/src/components/Common/KeyValueGrid/KeyValueGrid';
import LabelledText from '@/src/components/Common/LabelledText/LabelledText';
import Defaults from '@/src/components/Defaults/Defaults';
import EntityAttachments from '@/src/components/EntityMainProperties/EntityAttachments/EntityAttachments';
import AnalyticsSecuredField from '@/src/components/EntityMainProperties/AnalyticsSecured/AnalyticsSecuredField';
import ForwardAuthTokenField from '@/src/components/EntityMainProperties/ForwardAuthToken/ForwardAuthTokenField';
import Limits from '@/src/components/ModelView/Limits/Limits';
import EmbeddingDimensions from '@/src/components/ModelView/ModelProperties/EmbeddingDimensions';
import Pricing from '@/src/components/ModelView/Pricing/Pricing';
import UpstreamEndpoints from '@/src/components/UpstreamEndpoints/UpstreamEndpoints';
import { CATALOG_SCHEMA_PICKER_ENTITY_TYPE } from '@/src/constants/catalog-schemas';
import { MODEL_INTERFACE_TYPES } from '@/src/constants/deployment-interfaces';
import { AnalyticsSecuredI18nKey, EntityFieldsI18nKey, EntityPlaceholdersI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DialModelResource, DialModelResourceType } from '@/src/models/dial/resource';
import { PluginTarget } from '@/src/models/dial/plugin-provider';
import type { CatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import { ApplicationRoute } from '@/src/types/routes';
import { getModelDeploymentId } from '@/src/utils/models/deployment-id';
import { supportsResponsesInterface } from '@/src/utils/models/responses-interface';
import LifecycleDateField from './LifecycleDateField';

interface Props {
  asset: DialModelResource;
  translators?: ResourceInfo[];
  plugins?: PluginOptions;
  catalogSchemas?: CatalogSchemaOptions;
  onChange: (asset: DialModelResource) => void;
}

const ModelAssetProperties: FC<Props> = ({ asset, translators, plugins, catalogSchemas, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const showResponsesDefaults = supportsResponsesInterface(asset);

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader
        entity={asset}
        postfix={
          <LabelledText
            label={t(EntityFieldsI18nKey.deploymentId)}
            text={getModelDeploymentId(asset.name)}
            tooltip={t(EntityFieldsI18nKey.deploymentIdTooltip)}
            copyable
          />
        }
      />
      <div className="detail-body flex flex-col gap-y-8 mt-8">
        <DisplayNameControl
          displayName={asset.displayName}
          required
          isFullWidth={false}
          onChange={(displayName) => onChange({ ...asset, displayName })}
        />
        {/*
         * Always optional and never checked for uniqueness: DIAL Core identifies a model resource by its
         * resource name, so two resources may carry the same display name and version. The entity
         * surfaces enforce a unique display-name/version pair because that is the admin BE's deployment
         * identity — a rule Core does not have, and one this surface must not invent.
         */}
        <VersionControl
          title={t(EntityFieldsI18nKey.displayVersion)}
          version={asset.displayVersion}
          optional
          isFullWidth={false}
          enableSemanticValidation={false}
          onChange={(displayVersion) => onChange({ ...asset, displayVersion })}
        />
        <DescriptionControl entity={asset} onChangeEntity={onChange} isFullWidth={false} />
        <IntroControl entity={asset} onChangeEntity={onChange} isFullWidth={false} />
        <Input
          containerClassName={STANDARD_CONTROL_WIDTH}
          id="provider"
          labelProps={{ label: t(EntityFieldsI18nKey.provider) }}
          placeholder={t(EntityPlaceholdersI18nKey.Provider)}
          value={asset.provider}
          onChange={(provider?: string) => onChange({ ...asset, provider: provider || undefined })}
          disabled={isReadOnlyAdmin}
        />
        <div className="flex flex-wrap gap-x-6 gap-y-8">
          <LifecycleDateField
            id="deprecationDate"
            label={t(EntityFieldsI18nKey.deprecationDate)}
            value={asset.deprecationDate}
            onChange={(deprecationDate) => onChange({ ...asset, deprecationDate })}
          />
          <LifecycleDateField
            id="endOfService"
            label={t(EntityFieldsI18nKey.endOfService)}
            value={asset.endOfService}
            onChange={(endOfService) => onChange({ ...asset, endOfService })}
          />
        </div>

        <ModelTypeControl
          entity={asset}
          onChangeEntity={(type) => onChange({ ...asset, type: type as DialModelResourceType })}
          isAsset
        />
        <OverrideNameControl entity={asset} onChangeEntity={onChange} />

        <BaseUrlControl
          containerClassName={STANDARD_CONTROL_WIDTH}
          id="base_url"
          label={t(EntityFieldsI18nKey.baseUrl)}
          placeholder={t(EntityPlaceholdersI18nKey.Endpoint)}
          value={asset.baseUrl}
          onChange={(baseUrl) => onChange({ ...asset, baseUrl })}
          pluginOptions={plugins}
          pluginTarget={PluginTarget.Model}
          optionsError={plugins?.error}
        />

        <InterfacesField
          interfaces={asset.interfaces}
          onChangeInterfaces={(interfaces) => onChange({ ...asset, interfaces })}
          allowedTypes={MODEL_INTERFACE_TYPES}
          translators={translators}
          plugins={plugins}
          pluginTarget={PluginTarget.Model}
          isPluginEnabled
          entityBaseUrl={asset.baseUrl}
          view={ApplicationRoute.PlatformModels}
          isAsset
        />
        <EndpointControl
          id="endpoint"
          label={t(EntityFieldsI18nKey.endpoint)}
          placeholder={t(EntityPlaceholdersI18nKey.Endpoint)}
          caption={t(EntityFieldsI18nKey.endpointLegacyCaption)}
          endpoint={asset.endpoint}
          onChange={(endpoint) => onChange({ ...asset, endpoint })}
        />
        <EndpointControl
          id="responsesEndpoint"
          label={t(EntityFieldsI18nKey.responsesEndpoint)}
          placeholder={t(EntityPlaceholdersI18nKey.ResponsesEndpoint)}
          endpoint={asset.responsesEndpoint}
          onChange={(responsesEndpoint) => onChange({ ...asset, responsesEndpoint })}
        />
        <Switch
          id="webSearchAffinity"
          isOn={Boolean(asset.webSearchAffinity)}
          labelProps={{
            label: t(EntityFieldsI18nKey.webSearchAffinity),
            caption: t(EntityFieldsI18nKey.webSearchAffinityHint),
          }}
          disabled={isReadOnlyAdmin}
          onChange={(webSearchAffinity) => onChange({ ...asset, webSearchAffinity })}
        />
        <UpstreamEndpoints
          entity={asset}
          onChangeEntity={onChange}
          isKeyOptional
          view={ApplicationRoute.PlatformModels}
          withResponses={showResponsesDefaults}
          requireUpstreamIds={asset.webSearchAffinity === true}
        />
        {asset.type === DialModelResourceType.Chat && (
          <>
            <IconControl iconUrl={asset.iconUrl} onChange={(iconUrl) => onChange({ ...asset, iconUrl })} />
            <TopicsControl entity={asset} onChange={onChange} view={ApplicationRoute.PlatformModels} />
            <EntityAttachments entity={asset} onChangeEntity={onChange} />
          </>
        )}

        <Defaults
          values={asset.defaults}
          onChangeValues={(defaults) => onChange({ ...asset, defaults })}
          title={t(EntityFieldsI18nKey.completionDefaults)}
        />
        {showResponsesDefaults && (
          <Defaults
            values={asset.responsesDefaults}
            onChangeValues={(responsesDefaults) => onChange({ ...asset, responsesDefaults })}
            title={t(EntityFieldsI18nKey.responsesDefaults)}
            validationKey="responsesDefaultKeys"
          />
        )}

        <KeyValueGrid
          label={t(EntityFieldsI18nKey.defaultHeaders)}
          value={asset.defaultHeaders}
          onChange={(defaultHeaders) => onChange({ ...asset, defaultHeaders })}
        />

        <TokenizerModelControl entity={asset} onChangeEntity={onChange} />
        <ForwardAuthTokenField view={ApplicationRoute.PlatformModels} entity={asset} onChangeEntity={onChange} />
        <AnalyticsSecuredField
          isOn={asset.analyticsSecured}
          hintKey={AnalyticsSecuredI18nKey.HintModel}
          onChange={(isOn) => onChange({ ...asset, analyticsSecured: isOn })}
        />

        <MaxRetryAttempts entity={asset} onChangeEntity={onChange} />
        <Limits model={asset} onChangeModel={onChange} />
        {asset.type === DialModelResourceType.Embedding && (
          <EmbeddingDimensions model={asset} onChangeModel={onChange} />
        )}
        <Pricing model={asset} onChangeModel={onChange} />
        <CatalogSchemaField
          schemaId={asset.catalogSchemaId}
          options={catalogSchemas?.options}
          optionsError={catalogSchemas?.error}
          entityType={CATALOG_SCHEMA_PICKER_ENTITY_TYPE.models}
          onChange={(catalogSchemaId) => onChange({ ...asset, catalogSchemaId, catalogProperties: void 0 })}
        />
      </div>
    </div>
  );
};

export default ModelAssetProperties;
