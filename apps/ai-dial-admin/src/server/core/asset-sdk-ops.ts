import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import {
  AssetSdkOps,
  BucketPath,
  PlatformOrBucketPath,
  SdkApplicationTypeSchema,
  SdkCatalogSchema,
  SdkConversation,
  SdkTranslator,
} from './models';

/**
 * Splits an already-encoded `bucket/folder/name` path on its first `/`: the first segment is the SDK bucket, the rest
 * is the SDK path. `/` is never encoded, so this equals splitting first and encoding each part. A path with no `/`
 * (a bare bucket) has an empty path, which the SDK sends as `.../{bucket}/`.
 */
export const splitBucketPath = (encodedPath: string, type: ResourceType): BucketPath => {
  const separator = encodedPath.indexOf('/');
  const bucket = separator === -1 ? encodedPath : encodedPath.slice(0, separator);
  if (!bucket) {
    throw new Error(`No bucket in path for resource type: ${type}`);
  }
  return { bucket, path: separator === -1 ? '' : encodedPath.slice(separator + 1) };
};

/**
 * Where a versioned application or toolset path goes: a path under `platform/` is the flat platform bucket with its own
 * SDK operation, which takes the rest as the path; any other first segment is the bucket of the custom operation.
 * This assumes `platform` is a reserved bucket (Core's platform root): a custom bucket literally named `platform`
 * would be routed to the platform operation. The first segment is compared whole, so `platformx/y` is a custom bucket.
 * A bare `platform` has an empty path, which the SDK sends as `.../platform/`; an empty path has no bucket and throws.
 */
const splitPlatformOrBucketPath = (encodedPath: string, type: ResourceType): PlatformOrBucketPath => {
  const { bucket, path } = splitBucketPath(encodedPath, type);
  return bucket === PLATFORM_ROOT_FOLDER ? { isPlatform: true, path } : { isPlatform: false, bucket, path };
};

/**
 * Resource types whose `AssetApi` calls go through the SDK; a type without a row throws in `AssetApi`. Every type that
 * `AssetApi` reads, writes or lists has one.
 *
 * Every closure receives a path that is already encoded with `encodeCorePath` and sends it as given. The bucket of
 * a platform type is `PLATFORM_ROOT_FOLDER`; the prefix in `RESOURCE_TYPE_PREFIX` already names it for the URL.
 * A policy's cost-object folder is part of the path, not a second bucket. A bucketed type (prompt, conversation,
 * alias) carries its bucket as the first path segment, which `splitBucketPath` separates. The versioned application and
 * toolset are dual-bucket: `splitPlatformOrBucketPath` picks the platform or the custom operation.
 * Some casts remain. The request body, which `AssetApi.put` holds as a generic object (to the SDK's own type for the
 * schema, translator and conversation saves, whose operations require a field: `$id`, `out`, or the conversation's
 * required fields). And the key save's query (`query as never`): Core accepts `copyCounters` there, but the generated
 * `saveKey` type declares no query. Only the key row reads `query`; the other save rows ignore it.
 *
 * `ROUTER` uses `getPlatformRouter` (`/v1/routers/{bucket}/{path}`), not `getRouter`, which is the name-only
 * `/v1/routers/{router_name}`; likewise `TOOLSET` never uses the name-only `getToolset`.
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
  [ResourceType.PROMPT]: {
    getContent: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROMPT);
      return sdk.getPrompt(bucket, rest, init);
    },
    getMetadata: (sdk, path, query, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROMPT);
      return sdk.getPromptMetadata(bucket, rest, { ...init, params: { query } });
    },
    save: (sdk, path, body, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROMPT);
      return sdk.savePrompt(bucket, rest, { ...init, body: body as Record<string, unknown> });
    },
    delete: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROMPT);
      return sdk.deletePrompt(bucket, rest, init);
    },
  },
  [ResourceType.CONVERSATION]: {
    getContent: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.CONVERSATION);
      return sdk.getConversation(bucket, rest, init);
    },
    getMetadata: (sdk, path, query, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.CONVERSATION);
      return sdk.getConversationMetadata(bucket, rest, { ...init, params: { query } });
    },
    save: (sdk, path, body, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.CONVERSATION);
      return sdk.saveConversation(bucket, rest, { ...init, body: body as SdkConversation });
    },
    delete: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.CONVERSATION);
      return sdk.deleteConversation(bucket, rest, init);
    },
  },
  [ResourceType.ALIAS]: {
    getContent: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.ALIAS);
      return sdk.getPublicAlias(bucket, rest, init);
    },
    getMetadata: (sdk, path, query, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.ALIAS);
      return sdk.getPublicAliasMetadata(bucket, rest, { ...init, params: { query } });
    },
    save: (sdk, path, body, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.ALIAS);
      return sdk.savePublicAlias(bucket, rest, { ...init, body: body as Record<string, unknown> });
    },
    delete: (sdk, path, init) => {
      const { bucket, path: rest } = splitBucketPath(path, ResourceType.ALIAS);
      return sdk.deletePublicAlias(bucket, rest, init);
    },
  },
  [ResourceType.PACKAGE]: {
    getContent: (sdk, path, init) => sdk.getPackage(PLATFORM_ROOT_FOLDER, path, init),
    getMetadata: (sdk, path, query, init) =>
      sdk.getPackageMetadata(PLATFORM_ROOT_FOLDER, path, { ...init, params: { query } }),
    save: (sdk, path, body, init) =>
      sdk.savePackage(PLATFORM_ROOT_FOLDER, path, { ...init, body: body as Record<string, unknown> }),
    delete: (sdk, path, init) => sdk.deletePackage(PLATFORM_ROOT_FOLDER, path, init),
  },
  [ResourceType.APPLICATION]: {
    getContent: (sdk, path, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.APPLICATION);
      return target.isPlatform
        ? sdk.getPlatformApplication(target.path, init)
        : sdk.getCustomApplication(target.bucket, target.path, init);
    },
    getMetadata: (sdk, path, query, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.APPLICATION);
      return target.isPlatform
        ? sdk.getPlatformApplicationMetadata(target.path, { ...init, params: { query } })
        : sdk.getApplicationMetadata(target.bucket, target.path, { ...init, params: { query } });
    },
    save: (sdk, path, body, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.APPLICATION);
      const content = body as Record<string, unknown>;
      return target.isPlatform
        ? sdk.savePlatformApplication(target.path, { ...init, body: content })
        : sdk.saveCustomApplication(target.bucket, target.path, { ...init, body: content });
    },
    delete: (sdk, path, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.APPLICATION);
      return target.isPlatform
        ? sdk.deletePlatformApplication(target.path, init)
        : sdk.deleteCustomApplication(target.bucket, target.path, init);
    },
  },
  [ResourceType.TOOLSET]: {
    getContent: (sdk, path, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.TOOLSET);
      return target.isPlatform
        ? sdk.getPlatformToolSet(target.path, init)
        : sdk.getCustomToolSet(target.bucket, target.path, init);
    },
    getMetadata: (sdk, path, query, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.TOOLSET);
      return target.isPlatform
        ? sdk.getPlatformToolSetMetadata(target.path, { ...init, params: { query } })
        : sdk.getToolSetMetadata(target.bucket, target.path, { ...init, params: { query } });
    },
    save: (sdk, path, body, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.TOOLSET);
      const content = body as Record<string, unknown>;
      return target.isPlatform
        ? sdk.savePlatformToolSet(target.path, { ...init, body: content })
        : sdk.saveToolSet(target.bucket, target.path, { ...init, body: content });
    },
    delete: (sdk, path, init) => {
      const target = splitPlatformOrBucketPath(path, ResourceType.TOOLSET);
      return target.isPlatform
        ? sdk.deletePlatformToolSet(target.path, init)
        : sdk.deleteToolSet(target.bucket, target.path, init);
    },
  },
};
