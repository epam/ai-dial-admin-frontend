import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { AssetSdkOps, SdkApplicationTypeSchema, SdkCatalogSchema, SdkTranslator } from './models';

/**
 * Resource types whose `AssetApi` calls go through the SDK. A type without a row still uses the hand-written URL
 * in `assets-core.ts`; each migration adds its row and deletes that type's URL entries.
 *
 * Every closure receives a path that is already encoded with `encodeCorePath` and sends it as given. The bucket of
 * a platform type is `PLATFORM_ROOT_FOLDER`; the prefix in `RESOURCE_TYPE_PREFIX` already names it for the URL.
 * A policy's cost-object folder is part of the path, not a second bucket.
 * Some casts remain. The request body, which `AssetApi.put` holds as a generic object (to the SDK's own type for the
 * schema and translator saves, whose operations require a field: `$id`, `out`). And the key save's query
 * (`query as never`): Core accepts `copyCounters` there, but the generated `saveKey` type declares no query. Only
 * the key row reads `query`; the other save rows ignore it.
 *
 * `ROUTER` uses `getPlatformRouter` (`/v1/routers/{bucket}/{path}`), not `getRouter`, which is the name-only
 * `/v1/routers/{router_name}`.
 */
export const ASSET_SDK_OPS: Partial<Record<ResourceType, AssetSdkOps>> = {
  [ResourceType.MODEL]: {
    getContent: (sdk, path, init) => sdk.getModelByPath(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getModelMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveModel(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deleteModel(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.ROUTER]: {
    getContent: (sdk, path, init) => sdk.getPlatformRouter(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getRouterMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.savePlatformRouter(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deletePlatformRouter(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.ROLE]: {
    getContent: (sdk, path, init) => sdk.getRole(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getRoleMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveRole(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deleteRole(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.ROUTE]: {
    getContent: (sdk, path, init) => sdk.getRoute(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getRouteMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveRoute(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deleteRoute(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.PROJECT_KEY]: {
    getContent: (sdk, path, init) => sdk.getKey(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getKeyMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    // Core accepts `copyCounters` on a key write although the generated `saveKey` type declares no query.
    save: (sdk, path, body, init, query) =>
      sdk.saveKey(PLATFORM_ROOT_FOLDER, path, {
        ...init,
        body: body as Record<string, unknown>,
        params: { query: query as never },
      }),
    delete: (sdk, path, init) => sdk.deleteKey(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.INTERCEPTOR]: {
    getContent: (sdk, path, init) => sdk.getInterceptor(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getInterceptorMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveInterceptor(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deleteInterceptor(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.TRANSLATOR]: {
    getContent: (sdk, path, init) => sdk.getTranslator(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getTranslatorMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveTranslator(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as SdkTranslator }),
    delete: (sdk, path, init) => sdk.deleteTranslator(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.PLUGIN]: {
    getContent: (sdk, path, init) => sdk.getPlugin(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getPluginMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.savePlugin(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deletePlugin(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.APP_TYPE_SCHEMA]: {
    getContent: (sdk, path, init) => sdk.getSchema(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getSchemaMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveSchema(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as SdkApplicationTypeSchema }),
    delete: (sdk, path, init) => sdk.deleteSchema(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.CATALOG_SCHEMA]: {
    getContent: (sdk, path, init) => sdk.getCatalogSchemaResource(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getCatalogSchemaMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.saveCatalogSchemaResource(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as SdkCatalogSchema }),
    delete: (sdk, path, init) => sdk.deleteCatalogSchemaResource(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.POLICY]: {
    getContent: (sdk, path, init) => sdk.getPolicy(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getPolicyMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.savePolicy(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deletePolicy(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.POLICY_ASSIGNMENT]: {
    getContent: (sdk, path, init) => sdk.getPolicyAssignment(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getPolicyAssignmentMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.savePolicyAssignment(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deletePolicyAssignment(PLATFORM_ROOT_FOLDER, path, init),
  },
};
