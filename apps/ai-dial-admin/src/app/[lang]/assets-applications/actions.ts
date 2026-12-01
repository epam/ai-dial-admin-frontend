'use server';

import { cookies, headers } from 'next/headers';

import {
  assetApi,
  configFileApi,
  adminConsentApi,
  externalServiceConsentApi,
  externalServiceOpsApi,
  toolsetOpsApi,
} from '@/src/app/api/api';
import { ROOT_FOLDER, TEMP_FOLDER } from '@/src/constants/file';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { readPluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { isFullAdminCaller } from '@/src/server/user-access';
import {
  DialApplicationResource,
  DialExternalServiceAuthSettings,
  DialPlatformApplicationResource,
  ToolsetAuthType,
} from '@/src/models/dial/resource';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { getI18n } from '@/src/locales/server';
import { Translate } from '@/src/models/error';
import { validationFailure } from '@/src/utils/validation/server-action';
import { buildApplicationsExport, importApplicationsExport } from '@/src/server/applications/exim';
import { buildApplicationsZip, extractApplicationsFromZip } from '@/src/server/applications/zip-exim';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { runAssetExportAction, runAssetImportAction } from '@/src/server/assets/import-export-action';
import { moveAssets } from '@/src/server/assets/move';
import { stripMetadata, stripPlatformAssetFields } from '@/src/server/assets/exim';
import { validateApplicationResourceFields } from '@/src/server/core/asset-validation';
import { encodeCorePath, getVersionedName } from '@/src/server/publications/path';
import { ConfigFileEntityType } from '@/src/types/config-file-entity';
import { ImportFileType } from '@/src/types/import';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { isPlatformBucketPath, PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { getAssetDestinationError } from '@/src/utils/validation/asset-version';
import { stripClientSecretHint } from '@/src/utils/toolset/toolset-auth';
import { addTrailingSlash } from '@/src/utils/url';
import { DialApplication } from '@/src/models/dial/application';
import { ApprovedResource } from '@/src/models/dial/resource-dependency';

// Besides the computed statuses, drops the read-only `client_secret_hint` and an untouched (empty) secret.
function stripExternalServiceAuthStatuses(app: DialApplicationResource): DialApplicationResource {
  if (!app.external_services) return app;
  const external_services = Object.fromEntries(
    Object.entries(app.external_services).map(([id, service]) => {
      if (!service.auth_settings) return [id, service];
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { app_level_auth_status, user_level_auth_status, global_auth_status, ...cleanSettings } =
        service.auth_settings as DialExternalServiceAuthSettings;
      return [id, { ...service, auth_settings: stripClientSecretHint(cleanSettings) }];
    }),
  );
  return { ...app, external_services };
}

function validateApp(app: DialApplicationResource) {
  return validateApplicationResourceFields({
    viewerUrl: app.viewer_url,
    editorUrl: app.editor_url,
    maxInputAttachments: app.max_input_attachments != null ? Number(app.max_input_attachments) : undefined,
  }) as Record<string, string | undefined>;
}

export async function getApplicationPluginOptions() {
  try {
    if (!(await isFullAdminCaller())) {
      return { options: [], error: EntitiesI18nKey.OptionListUnavailable };
    }
    const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
    return await readPluginOptions(token);
  } catch {
    return { options: [], error: EntitiesI18nKey.OptionListUnavailable };
  }
}

export async function getApps(path: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.list(token, ResourceType.APPLICATION, path);
}

//todo Re-check createEntity modal, to not add unused fields
export async function createApp(app: DialApplicationResource) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const t = (await getI18n()) as Translate;
  const validationErrors = validateApp(app as DialApplicationResource);
  if (Object.keys(validationErrors).length > 0) {
    return validationFailure(validationErrors, t);
  }

  // Create flows seed flat `folderId`/`version`; a fetched entity carries them in `_metadata`
  // instead (see `DialResource`'s field comments) — resolve both spellings.
  const folderId = app.folderId || app._metadata?.folderId || ROOT_FOLDER;
  const version = app.version ?? app._metadata?.version;
  const path = `${addTrailingSlash(folderId)}${getVersionedName(app.name || '', version)}`;
  const isPublicEntity = !isPlatformBucketPath(folderId) && app.name !== TEMP_FOLDER;
  const versionError = isPublicEntity
    ? getAssetDestinationError(folderId, app.name || '', version, ResourceType.APPLICATION, t)
    : null;
  if (versionError) return validationFailure({ version: versionError.text }, t);
  const asset = {
    ...stripMetadata(app),
    display_version: isPublicEntity ? version : app.display_version,
    displayVersion: undefined,
    folderId: undefined,
    source: undefined,
    version: undefined,
    // The application content DTO rejects a flat `path` outright (`FAIL_ON_UNKNOWN_PROPERTIES` —
    // see `RESOURCE_TYPES_STRIPPED_BEFORE_PUT` in `app/api/api.ts`). Only the folder-marker payload
    // carries one, which is why creating a folder 400'd while the create modal worked.
    path: undefined,
    application_type_schema_id:
      app.application_type_schema_id || (app as DialApplication)?.source?.applicationTypeSchemaId,
  };

  return assetApi.put(token, ResourceType.APPLICATION, path, asset);
}

export async function getApp(path: string, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.getMergedWithEtag<AssetApp>(token, ResourceType.APPLICATION, path, etag);
}

export async function importApps(body: FormData, fileType: ImportFileType) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return runAssetImportAction(token, body, fileType, {
    assetApi,
    extractFromZip: extractApplicationsFromZip,
    importExport: importApplicationsExport,
  });
}

export async function updateApp(app: DialApplicationResource, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const validationErrors = validateApp(app);
  if (Object.keys(validationErrors).length > 0) {
    return validationFailure(validationErrors, (await getI18n()) as Translate);
  }

  // Same flat-vs-`_metadata` resolution as `createApp` — an update's entity is a fetched, merged
  // read whose identity grafts nest under `_metadata`.
  const folderId = app.folderId || app._metadata?.folderId || ROOT_FOLDER;
  const version = app._metadata?.version ?? app.version;
  const path = app._metadata?.path || `${addTrailingSlash(folderId)}${getVersionedName(app.name || '', version)}`;
  const cleaned = stripExternalServiceAuthStatuses(stripMetadata(app));
  const application = {
    ...cleaned,
    defaults: { ...cleaned.defaults },
    display_version: cleaned.display_version,
    displayVersion: undefined,
    path: undefined,
    folderId: undefined,
    source: undefined,
    version: undefined,
  };
  return assetApi.put(token, ResourceType.APPLICATION, path, application, { etag });
}

export async function removeApp(path: string, etag?: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.delete(token, ResourceType.APPLICATION, path, etag);
}

export async function bulkDeleteApps(paths: { path: string }[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return bulkDeleteAssets(assetApi, token, ResourceType.APPLICATION, paths);
}

/**
 * Platform-bucket applications ("World B") reuse the same Core `Application` entity as public-bucket
 * ones — only the bucket segment of the path differs, and the bucket is flat (no folders, no
 * versioning; see the `platform-applications` capability spec). `getApps`/`removeApp`/`bulkDeleteApps`
 * already take an arbitrary path and need no platform-specific logic; `createApp`/`updateApp` compute
 * a `public`-defaulted, version-suffixed path, so their platform counterparts pin `folderId` to the
 * `platform` bucket and clear `version`, letting `getVersionedName`'s existing no-op-when-absent branch
 * (see `createApp`/`updateApp`) produce the flat `platform/{name}` path without a new branch there.
 */
export async function getPlatformApplications(path: string) {
  return getApps(path);
}

// Unlike the generic `ResourceController` public-bucket writes go through, `ConfigResourceController`
// (the platform bucket's write path) deserializes the request body straight into `Application` via
// Jackson with the default `FAIL_ON_UNKNOWN_PROPERTIES` — the same reason `platform-keys/actions.ts`'s
// `toKeyPayload` strips extras for `Key.class`. See `stripPlatformAssetFields` for what it strips and
// why.
export async function createPlatformApplication(app: DialPlatformApplicationResource) {
  return createApp({
    ...stripPlatformAssetFields(app),
    folderId: `${PLATFORM_ROOT_FOLDER}/`,
    version: undefined,
  } as unknown as DialApplicationResource);
}

export async function getPlatformApplication(path: string, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.getMergedWithEtag<DialPlatformApplicationResource>(token, ResourceType.APPLICATION, path, etag);
}

export async function updatePlatformApplication(app: DialPlatformApplicationResource, etag: string) {
  return updateApp(
    {
      ...stripPlatformAssetFields(app),
      folderId: `${PLATFORM_ROOT_FOLDER}/`,
      version: undefined,
    } as unknown as DialApplicationResource,
    etag,
  );
}

export async function removePlatformApplication(path: string, etag?: string) {
  return removeApp(path, etag);
}

export async function bulkDeletePlatformApplications(paths: { path: string }[]) {
  return bulkDeleteApps(paths);
}

export async function moveApps(paths: string[], newPath: string, overwrite?: boolean, duplicateName?: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return moveAssets(assetApi, token, ResourceType.APPLICATION, paths, newPath, overwrite, duplicateName);
}

export async function exportApps(paths: string[], type?: ImportFileType) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return runAssetExportAction(token, paths, type, {
    assetApi,
    buildExport: buildApplicationsExport,
    buildZip: buildApplicationsZip,
    zipFileName: 'applications-export.zip',
  });
}

export async function getAssetTools(name: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return toolsetOpsApi.discoveredTools(token, name, ResourceType.APPLICATION);
}

export async function getAssetAllowedTools(path: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return toolsetOpsApi.allowedApplicationTools(token, path, true);
}

export async function signInExternalService(
  appPath: string,
  serviceId: string,
  level: string,
  authType: string,
  redirectUri?: string,
  apiKey?: string,
  code?: string,
) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const body: Record<string, unknown> = {
    url: `applications/${encodeCorePath(appPath)}/external_services/${serviceId}`,
    credentialsLevel: level,
    authenticationType: authType,
    offline_usage_consent: true,
  };
  if (authType === ToolsetAuthType.OAUTH) {
    body.code = code;
    body.redirectUri = redirectUri;
  } else {
    body.apiKey = apiKey;
  }
  return externalServiceOpsApi.signIn(token, body);
}

export async function grantExternalServiceConsent(appPath: string, serviceId: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return externalServiceConsentApi.grant(token, appPath, serviceId);
}

export async function withdrawExternalServiceConsent(appPath: string, serviceId: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return externalServiceConsentApi.withdraw(token, appPath, serviceId);
}

export async function getAdminConsentStatus(appPath: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return adminConsentApi.getStatus(token, appPath);
}

export async function grantAdminConsent(appPath: string, resources: ApprovedResource[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return adminConsentApi.grant(token, appPath, resources);
}

export async function withdrawAdminConsent(appPath: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return adminConsentApi.withdraw(token, appPath);
}

export async function signOutExternalService(appPath: string, serviceId: string, level: string, authType: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return externalServiceOpsApi.signOut(token, {
    url: `applications/${encodeCorePath(appPath)}/external_services/${serviceId}`,
    credentialsLevel: level,
    authenticationType: authType,
  });
}

/** `config-file-entity-views`: the application names Core's config file declares. */
export async function getConfigFileApplications() {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return configFileApi.listNames(token, ConfigFileEntityType.Applications);
}

/** `config-file-entity-views`: reads an application by name from Core's config-file population directly. */
export async function getConfigFileApplication(name: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return configFileApi.getEntity<DialApplication>(token, ConfigFileEntityType.Applications, name);
}
