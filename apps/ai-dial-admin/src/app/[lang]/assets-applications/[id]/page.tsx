import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { getModelsList } from '@/src/app/[lang]/models/actions';
import { getAllRunners } from '@/src/app/[lang]/platform-app-runners/actions';
import { getTranslators } from '@/src/app/[lang]/platform-translators/actions';
import { applicationRunnersApi, applicationsApi } from '@/src/app/api/api';
import AppView from '@/src/components/Assets/Entities/Apps/View';
import PlatformApplicationView from '@/src/components/Assets/Platform/Applications/View';
import { buildAppRunnerOptions } from '@/src/components/SourceField/Application/utils';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { DialApplication, DialApplicationScheme } from '@/src/models/dial/application';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { DialInterceptor } from '@/src/models/dial/interceptor';
import { DialModel } from '@/src/models/dial/model';
import { LinkTargetOptions } from '@/src/models/dial/resource-dependency';
import { DialRole } from '@/src/models/dial/role';
import { CatalogSchemaOptions, readCatalogSchemaOptions } from '@/src/server/catalog-schemas/read-options';
import { ResourceInfo } from '@/src/server/core/asset-metadata';
import { readCallerOptions } from '@/src/server/config-entities/read-caller-options';
import { readLinkTargetOptions } from '@/src/server/config-entities/read-link-target-options';
import { readConfigEntities, readGlobalInterceptors } from '@/src/server/config-entities/read-page-options';
import { readPluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { errorObjLog } from '@/src/server/logger';
import { ConfigFileEntityType } from '@/src/types/config-file-entity';
import { isFullAdminCaller } from '@/src/server/user-access';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { buildApplicationTracesUrls } from '@/src/utils/grafana/build-application-traces-urls';
import { getGrafanaConfig } from '@/src/utils/grafana/get-grafana-config';
import { PLATFORM_ROOT_FOLDER, isPlatformBucketDetailRoute } from '@/src/utils/files/root-folder';
import { getApp, getConfigFileApplication, getPlatformApplication } from '@/src/app/[lang]/assets-applications/actions';

export const dynamic = 'force-dynamic';

export default async function Page(params: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ path?: string; configFile?: string }>;
}) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  // Admin-only reads (config file, platform runners/translators, roles, interceptors) are made only for a
  // full admin; everyone else gets the caller-scoped lists. Not `mode === UNIT`: a failed access read
  // resolves to DENIED, which must not fall back to admin reads.
  const isFullAdmin = await isFullAdminCaller();

  let etag = DEFAULT_ETAG;

  let app: AssetApp | null = null;

  let models: DialModel[] | null = [];
  let applications: DialApplication[] | null = [];

  let applicationSchemes: DialApplicationScheme[] | null = [];
  let assetRunners: ResourceInfo[] = [];
  let roles: DialRole[] = [];
  let interceptors: DialInterceptor[] = [];
  let globalInterceptors: string[] = [];
  let translators: ResourceInfo[] = [];
  const optionWarnings: EntitiesI18nKey[] = [];

  // See `isPlatformBucketDetailRoute` for the `?path=` URL contract this reads.
  const searchParams = await params.searchParams;
  const rawPath = searchParams.path;
  const isConfigFileMode = searchParams.configFile === 'true';
  const isPlatformBucket = isPlatformBucketDetailRoute(rawPath);
  const name = decodeURIComponent((await params.params).id);

  try {
    if (isPlatformBucket) {
      if (isConfigFileMode) {
        const result = await getConfigFileApplication(name);
        app = result.success ? (result.data as unknown as AssetApp) : null;
      } else {
        const path = `${PLATFORM_ROOT_FOLDER}/${name}`;

        app = await getPlatformApplication(path, etag).then((res) => {
          etag = res?.etag || DEFAULT_ETAG;
          return (res?.response as unknown as AssetApp) || null;
        });
      }
    } else {
      const path = decodeURIComponent(rawPath as string);

      app = await getApp(path, etag).then((res) => {
        etag = res?.etag || DEFAULT_ETAG;
        return res?.response as AssetApp | null;
      });
    }

    if (isFullAdmin) {
      assetRunners = await getAllRunners();
      translators = (await getTranslators('')) || [];
    }

    // Admin-backend enrichment only: without DIAL_ADMIN_API_URL there is no host to call, so
    // `applications`/`applicationSchemes` stay empty and the page renders on Core-direct data alone.
    if (!isFullAdmin) {
      ({ models, applications, schemes: applicationSchemes } = await readCallerOptions(token, optionWarnings));
    } else if (process.env.DIAL_ADMIN_API_URL) {
      models = await getModelsList();
      applications = await applicationsApi.getApplicationsList(token);
      applicationSchemes = await applicationRunnersApi.getApplicationSchemesList(token);
    } else {
      [models, applications, applicationSchemes] = await Promise.all([
        readConfigEntities<DialModel>(token, ConfigFileEntityType.Models, optionWarnings, true),
        readConfigEntities<DialApplication>(token, ConfigFileEntityType.Applications, optionWarnings, true),
        readConfigEntities<DialApplicationScheme>(token, ConfigFileEntityType.Schemas, optionWarnings, true),
      ]);
    }
  } catch (e) {
    errorObjLog(e, 'Failed to fetch app view data');
  }

  // Deliberately outside the resource fetch's try, and resolved together: an option-list problem must
  // not prevent the app from loading, and one list failing must not skip another. Core-direct —
  // matching Assets > Models / Assets > App Runners — rather than the admin-BE list, which cannot see
  // interceptors/roles declared in Core's configuration file, and which is a different population from
  // `Assets > Interceptors`'/`Assets > Roles`' own API-written one. Read unconditionally for both
  // buckets (not just the platform-bucket Roles tab that uses `roles`) to match the existing
  // interceptors read here, which is likewise unconditional.
  let catalogSchemas: CatalogSchemaOptions;
  [roles, interceptors, globalInterceptors, catalogSchemas] = await Promise.all([
    isFullAdmin ? readConfigEntities<DialRole>(token, ConfigFileEntityType.Roles, optionWarnings) : [],
    isFullAdmin ? readConfigEntities<DialInterceptor>(token, ConfigFileEntityType.Interceptors, optionWarnings) : [],
    isFullAdmin ? readGlobalInterceptors(token, optionWarnings) : [],
    readCatalogSchemaOptions(token),
  ]);

  let plugins;
  let linkTargets: LinkTargetOptions | undefined;
  if (isPlatformBucket) {
    plugins = isFullAdmin
      ? await readPluginOptions(token)
      : { options: [], error: EntitiesI18nKey.OptionListUnavailable };
    // Delegated links are a platform-bucket feature; a config-file application is read-only, so it needs no picker.
    linkTargets = isFullAdmin && !isConfigFileMode ? await readLinkTargetOptions(token) : undefined;
  }

  if (app == null) {
    notFound();
  }

  // No Core path (a config-file application) means no deployment to match, so no links.
  const grafanaConfig = getGrafanaConfig(process.env);
  const appPath = app._metadata?.path;
  const grafanaLinks = grafanaConfig && appPath ? buildApplicationTracesUrls(grafanaConfig, appPath) : null;

  return (
    <SaveValidationContextProvider>
      {isPlatformBucket ? (
        <PlatformApplicationView
          etag={etag}
          originalApp={app}
          models={models || []}
          applications={applications || []}
          schemes={buildAppRunnerOptions(applicationSchemes, assetRunners)}
          roles={roles}
          interceptors={interceptors}
          globalInterceptors={globalInterceptors}
          translators={translators}
          plugins={plugins}
          linkTargets={linkTargets}
          catalogSchemas={catalogSchemas}
          optionWarnings={optionWarnings}
          isConfigFileSource={isConfigFileMode}
          grafanaLinks={grafanaLinks}
        />
      ) : (
        <AppView
          etag={etag}
          originalApp={app}
          models={models || []}
          applications={applications || []}
          schemes={buildAppRunnerOptions(applicationSchemes, assetRunners)}
          interceptors={interceptors}
          globalInterceptors={globalInterceptors}
          translators={translators}
          catalogSchemas={catalogSchemas}
          optionWarnings={optionWarnings}
          grafanaLinks={grafanaLinks}
        />
      )}
    </SaveValidationContextProvider>
  );
}
