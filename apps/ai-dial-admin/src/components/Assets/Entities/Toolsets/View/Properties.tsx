import { FC, useId, useMemo } from 'react';

import { Input, Switch } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import FoldersStorageLabel from '@/src/components/Assets/Header/FolderStorage';
import { TOOLSET_AUTH_REDIRECT_URL } from '@/src/components/Assets/Resources/Auth/ResourceAuthButtons';
import ResourceAuthentication from '@/src/components/Assets/Resources/Auth/ResourceAuthentication';
import ResourceAuthHeader from '@/src/components/Assets/Resources/Auth/ResourceAuthHeader';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import DescriptionControl from '@/src/components/BaseControls/Description';
import DisplayNameControl from '@/src/components/BaseControls/DisplayName';
import VendorWebsiteControl from '@/src/components/BaseControls/Endpoint/VendorWebsite';
import IconControl from '@/src/components/BaseControls/Icon';
import IdControl from '@/src/components/BaseControls/Id/Id';
import IntroControl from '@/src/components/BaseControls/Intro';
import MaxRetryAttempts from '@/src/components/BaseControls/MaxRetryAttempts';
import TopicsControl from '@/src/components/BaseControls/Topics';
import AssetVersion from '@/src/components/BaseControls/AssetVersion';
import { ResourceType } from '@/src/types/resource-type';
import CatalogSchemaField from '@/src/components/CatalogProperties/CatalogSchemaField';
import FilePath from '@/src/components/Common/FilePath/FilePath';
import LabelledText from '@/src/components/Common/LabelledText/LabelledText';
import { getAssetCreateFolderHandler } from '@/src/components/EntityListView/utils';
import AnalyticsSecuredField from '@/src/components/EntityMainProperties/AnalyticsSecured/AnalyticsSecuredField';
import ToolsetEndpoint from '@/src/components/SourceField/Endpoints/ToolsetEndpoint';
import { CATALOG_SCHEMA_PICKER_ENTITY_TYPE } from '@/src/constants/catalog-schemas';
import {
  AnalyticsSecuredI18nKey,
  BasicI18nKey,
  EntitiesI18nKey,
  EntityFieldsI18nKey,
  EntityPlaceholdersI18nKey,
} from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useToolsetFolder } from '@/src/context/assets/ToolsetsFolderContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { CoreResourceEntityMetadata, DialToolsetResource, ToolsetAuthType } from '@/src/models/dial/resource';
import { Toolset } from '@/src/models/dial/toolset';
import type { CatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import { ApplicationRoute } from '@/src/types/routes';
import { isPlatformBucketPath } from '@/src/utils/files/root-folder';

interface Props {
  selectedToolset: DialToolsetResource;
  catalogSchemas?: CatalogSchemaOptions;
  onChange: (asset: DialToolsetResource) => void;
  isPublication?: boolean;
  publicationFolderId?: string;
}

const ToolsetAssetProperties: FC<Props> = ({
  selectedToolset,
  catalogSchemas,
  onChange,
  isPublication,
  publicationFolderId,
}) => {
  const t = useI18n();
  const displayVersionId = useId();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  // A merged read carries folder and name only in `_metadata`; the create flow seeds them flat.
  const folderId = selectedToolset.folderId ?? selectedToolset._metadata?.folderId ?? '';
  const resourceName = selectedToolset.name || selectedToolset._metadata?.name || '';

  const version = selectedToolset._metadata?.version ?? selectedToolset.version ?? '';
  const headerPrefix =
    !isPlatformBucketPath(folderId) && version ? (
      <LabelledText label={t(EntityFieldsI18nKey.version)} text={version} />
    ) : undefined;

  const headerPostfix = useMemo(() => {
    return (
      <>
        <ResourceAuthHeader toolset={selectedToolset} />
        <FoldersStorageLabel asset={{ folderId }} />
      </>
    );
  }, [selectedToolset, folderId]);

  return (
    <div className="flex flex-col">
      {!isPublication && <ResourceInfoHeader entity={selectedToolset} prefix={headerPrefix} postfix={headerPostfix} />}
      <div className={classNames('flex flex-col gap-y-8', !isPublication && 'mt-8')}>
        {isPublication && (
          <IdControl entity={selectedToolset} onChangeEntity={onChange} checkEmptySymbols={false} isFullWidth={false} />
        )}
        <DisplayNameControl
          displayName={selectedToolset.display_name}
          required
          isFullWidth={false}
          onChange={(display_name) => onChange({ ...selectedToolset, display_name })}
        />
        {!isPublication && !isPlatformBucketPath(folderId) && (
          <Input
            id={displayVersionId}
            containerClassName={STANDARD_CONTROL_WIDTH}
            labelProps={{ label: t(EntityFieldsI18nKey.displayVersion) }}
            value={selectedToolset.display_version ?? ''}
            onChange={(display_version) => onChange({ ...selectedToolset, display_version: display_version ?? '' })}
            disabled={isReadOnlyAdmin}
          />
        )}
        {isPublication && (
          <AssetVersion
            name={resourceName}
            folderId={publicationFolderId ?? folderId}
            resourceType={ResourceType.TOOLSET}
            containerClassName="w-[175px]"
            version={selectedToolset._metadata?.version}
            onChange={(version?: string) =>
              onChange?.({
                ...selectedToolset,
                display_version: version || '',
                _metadata: {
                  ...selectedToolset._metadata,
                  version: version || '',
                } as CoreResourceEntityMetadata,
              })
            }
          />
        )}
        <DescriptionControl entity={selectedToolset} onChangeEntity={onChange} isFullWidth={false} />
        <IntroControl entity={selectedToolset} onChangeEntity={onChange} isFullWidth={false} />

        <Input
          containerClassName={STANDARD_CONTROL_WIDTH}
          id="provider"
          labelProps={{ label: t(EntityFieldsI18nKey.provider) }}
          placeholder={t(EntityPlaceholdersI18nKey.Provider)}
          value={selectedToolset.provider}
          onChange={(provider?: string) => onChange({ ...selectedToolset, provider })}
          disabled={isReadOnlyAdmin}
        />

        <VendorWebsiteControl
          endpoint={selectedToolset.vendor_website}
          onChange={(vendor_website) => onChange({ ...selectedToolset, vendor_website })}
          isFullWidth={false}
        />

        <IconControl
          iconUrl={selectedToolset.icon_url}
          onChange={(icon_url) => onChange({ ...selectedToolset, icon_url })}
        />
        <TopicsControl entity={selectedToolset} onChange={onChange} view={ApplicationRoute.AssetsToolsets} />

        {/* The platform bucket is flat — no folder tree to move into (design.md's `platform-toolsets`
            capability) — so this control is meaningless there and is hidden rather than shown-but-inert. */}
        {!isPublication && !isPlatformBucketPath(folderId) && (
          <FilePath
            value={folderId}
            label={t(EntitiesI18nKey.FolderStorage)}
            modalTitle={t(BasicI18nKey.MoveToFolder)}
            placeholder={t(EntityPlaceholdersI18nKey.Path)}
            onChange={(folderId) => onChange?.({ ...selectedToolset, folderId })}
            context={useToolsetFolder}
            disabled={isReadOnlyAdmin}
            onCreateFolder={getAssetCreateFolderHandler(ApplicationRoute.AssetsToolsets)}
            view={ApplicationRoute.AssetsToolsets}
          />
        )}
        <ToolsetEndpoint
          entity={selectedToolset}
          onChange={onChange as (entity: Toolset | DialToolsetResource) => void}
          isAsset
        />
        <ResourceAuthentication
          name={resourceName}
          authSettings={selectedToolset.auth_settings}
          redirectUrl={TOOLSET_AUTH_REDIRECT_URL}
          onChange={(auth_settings, forward_per_request_key) =>
            onChange({
              ...selectedToolset,
              auth_settings,
              forward_per_request_key: forward_per_request_key ?? selectedToolset.forward_per_request_key,
            })
          }
        />
        <Switch
          isOn={selectedToolset.forward_per_request_key}
          labelProps={{ label: t(EntityFieldsI18nKey.forwardPerRequestKey) }}
          id="forwardPerRequestKey"
          disabled={selectedToolset.auth_settings?.authentication_type === ToolsetAuthType.API_KEY || isReadOnlyAdmin}
          onChange={(value: boolean) => {
            onChange({ ...selectedToolset, forward_per_request_key: value });
          }}
        />
        {!isPublication && (
          <AnalyticsSecuredField
            isOn={selectedToolset.analytics_secured}
            hintKey={AnalyticsSecuredI18nKey.HintToolset}
            onChange={(isOn) => onChange({ ...selectedToolset, analytics_secured: isOn ? true : undefined })}
          />
        )}
        <MaxRetryAttempts entity={selectedToolset} onChangeEntity={onChange} isAsset />
        {!isPublication && (
          <CatalogSchemaField
            schemaId={selectedToolset.catalog_schema_id}
            options={catalogSchemas?.options}
            optionsError={catalogSchemas?.error}
            entityType={CATALOG_SCHEMA_PICKER_ENTITY_TYPE.toolsets}
            onChange={(catalog_schema_id) =>
              onChange({ ...selectedToolset, catalog_schema_id, catalog_properties: void 0 })
            }
          />
        )}
      </div>
    </div>
  );
};

export default ToolsetAssetProperties;
