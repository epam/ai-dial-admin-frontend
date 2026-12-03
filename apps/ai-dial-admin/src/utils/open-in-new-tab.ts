import { getCompareRunsPath } from '@/src/components/Runs/Compare/utils';
import { getPolicyRecordPath } from '@/src/utils/policies/path';
import { ApplicationRoute } from '@/src/types/routes';
import { DialActivity } from '@/src/models/activity-audit';
import { DialApplicationScheme } from '@/src/models/dial/application';
import { BaseEntity } from '@/src/models/dial/base-entity';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { DialPrompt } from '@/src/models/dial/prompt';
import { Publication } from '@/src/models/dial/publications';
import { isContainerKind } from '@/src/constants/deployments/container-types';
import { ROOT_FOLDER } from '@/src/constants/file';
import { isPlatformBucketRow, isPublicPath, PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';

export const escapePercentSign = (str: string): string => {
  return str.replace(/%/g, '%25');
};

/**
 * Appends a bare query parameter to a built entity URL with the separator the URL requires — `&`
 * when it already carries a `?`, `?` otherwise. Concatenating a leading-`?` suffix blindly produced
 * a second `?` (encoded by the router as `%3F…`) on query-carrying routes (Issue #4590);
 * `Assets/Resources/utils.ts`'s `setUrl` is the same check for the toolset-auth redirect.
 */
export const appendUrlQuery = (url: string, query: string): string => `${url}${url.includes('?') ? '&' : '?'}${query}`;

export const onOpenInNewTab = (route?: ApplicationRoute, entity?: unknown, urlSuffix?: string) => {
  const urn = getUrnForEntity(route, entity);
  const url = urlSuffix ? appendUrlQuery(urn, urlSuffix) : urn;
  window.open(url, '_blank');
};

export const getUrnForEntity = (route?: ApplicationRoute, entity?: unknown) => {
  const path = getEntityPath(route, entity, false);
  const originalRoute = isContainerKind(route) ? ApplicationRoute.Containers.slice(1) : route?.split('/')?.[1];
  return `/${originalRoute}/${path}`;
};

export const getEntityPath = (
  route: ApplicationRoute | undefined,
  data: unknown,
  forRemove?: boolean,
  version?: string,
) => {
  switch (route) {
    case ApplicationRoute.ApplicationRunners:
      return encodeURIComponent(`${(data as DialApplicationScheme).$id}`);

    // Prompts and conversations are versionless — the path is the folder + plain name, with any
    // `__` in the name kept verbatim. Files, skills and projects always had this same folder+name shape.
    case ApplicationRoute.Conversations:
    case ApplicationRoute.Prompts:
    case ApplicationRoute.Files:
    case ApplicationRoute.Skills:
    case ApplicationRoute.Projects: {
      const entity = data as DialPrompt;
      // A merged detail prompt/conversation keeps its identity in `_metadata`; row shapes keep it
      // flat — hence the flat-first resolution on every read.
      const path = entity.path || entity._metadata?.path || `${entity.folderId}${entity.name || ''}`;
      const name = entity.name || entity._metadata?.name || '';

      return forRemove
        ? decodeURIComponent(escapePercentSign(path))
        : `${encodeURIComponent(name)}?path=${encodeURIComponent(path)}`;
    }

    // Applications and Toolsets are the views whose resources live in both buckets (design.md's
    // `platform-applications`/`platform-toolsets` capabilities). Both share their existing
    // `/assets-applications/[id]`/`/assets-toolsets/[id]` detail route — a platform-bucket row has no
    // version and no folder tree, so it gets the flat `PlatformModels`-style segment below (bare
    // name, no `?path=`); the query param's presence is exactly what the detail page uses to tell the
    // two buckets apart. A row with neither `path` nor `folderId` is in neither bucket — the
    // config-file list's `{name}`-only row (`config-file-entity-views`) — and resolves flat too:
    // every browser row carries a `folderId`, and the fabricated `undefined{name}__undefined` path
    // this shape used to produce 404s the detail page (Issue #4590).
    case ApplicationRoute.AssetsApplications:
    case ApplicationRoute.AssetsToolsets: {
      const entity = data as AssetWithVersion;
      // Same flat-first identity resolution as the prompt branch above: a merged detail entity
      // carries `path`/`folderId`/`name`/`version` in `_metadata`, create-flow and grid-row
      // shapes carry them flat.
      const path = entity.path || entity._metadata?.path;
      const folderId = entity.folderId || entity._metadata?.folderId;
      const name = entity.name || entity._metadata?.name || '';
      const entityVersion = entity.version || entity._metadata?.version;

      if (isPlatformBucketRow(entity.bucket, path || folderId)) {
        // `entity.bucket` is set on every grid/list row (the server row mapper — see
        // `asset-list-item.ts`) but not on a merged detail entity, which carries bucket only
        // implicitly through `_metadata`'s `folderId`/`path` — `isPlatformBucketRow` falls back to
        // that resolved `path`/`folderId` in that case.
        // `forRemove` must still resolve to the resource's storage path (`platform/{name}`) — Core
        // has no route for a bare name — unlike the URL-segment case just below, where the bucket
        // prefix is deliberately dropped for a readable URL (design.md D5).
        const resolvedPath = path || `${PLATFORM_ROOT_FOLDER}/${name}`;
        return forRemove ? decodeURIComponent(escapePercentSign(resolvedPath)) : encodeURIComponent(name);
      }

      if (path == null && folderId == null) {
        return forRemove ? decodeURIComponent(escapePercentSign(name)) : encodeURIComponent(name);
      }

      const fullPath = version ? `${folderId}${name}__${version}` : path || `${folderId}${name}__${entityVersion}`;

      return forRemove
        ? decodeURIComponent(escapePercentSign(fullPath))
        : `${encodeURIComponent(name)}?path=${encodeURIComponent(fullPath)}`;
    }

    case ApplicationRoute.PlatformAppRunners:
    case ApplicationRoute.PlatformCatalogSchemas: {
      const { name, path, $id, _metadata } = data as {
        name?: string;
        path?: string;
        $id?: string;
        _metadata?: { name?: string; path?: string };
      };
      // A deployment's schema field knows only the declared `$id`. When no bucket resource has that
      // name, the detail page reads the config-file schema by it, then looks for the bucket resource
      // declaring it and redirects there. App runners have no such fallback.
      const declaredId = route === ApplicationRoute.PlatformCatalogSchemas ? $id : undefined;
      const storagePath = _metadata?.path ?? path ?? name ?? _metadata?.name ?? declaredId ?? '';

      return forRemove ? decodeURIComponent(escapePercentSign(storagePath)) : encodeURIComponent(storagePath);
    }

    case ApplicationRoute.PlatformPolicyAssignments: {
      // One optional folder level (the cost object): the `[id]` segment carries `[costObject/]name`, encoded.
      const { name, folderId, _metadata } = data as {
        name?: string;
        folderId?: string;
        _metadata?: { name?: string; folderId?: string };
      };
      const path = getPolicyRecordPath(name || _metadata?.name || '', _metadata?.folderId ?? folderId);

      return forRemove ? decodeURIComponent(escapePercentSign(path)) : encodeURIComponent(path);
    }

    // Aliases are flat but live in both buckets, so the bucket has to be part of the identity: a platform alias
    // (or a config.json row, which has neither `path` nor `folderId`) is the bare name, and a public one carries
    // its path in `?path=` — the same marker the detail page uses for Applications and Toolsets to tell the two
    // buckets apart, which is what lets `public/search` and `platform/search` coexist.
    case ApplicationRoute.AssetsAliases: {
      const entity = data as {
        name?: string;
        path?: string;
        folderId?: string;
        bucket?: string;
        _metadata?: { name?: string; path?: string; folderId?: string };
      };
      const path = entity.path || entity._metadata?.path;
      const folderId = entity.folderId || entity._metadata?.folderId;
      const name = entity.name || entity._metadata?.name || '';
      const isPublicRow = isPublicPath(path || folderId) || (!path && !folderId && entity.bucket === 'public');

      if (isPublicRow) {
        const resolvedPath = path || `${ROOT_FOLDER}/${name}`;
        return forRemove
          ? decodeURIComponent(escapePercentSign(resolvedPath))
          : `${encodeURIComponent(name)}?path=${encodeURIComponent(resolvedPath)}`;
      }

      const resolvedPath = path || `${PLATFORM_ROOT_FOLDER}/${name}`;
      return forRemove ? decodeURIComponent(escapePercentSign(resolvedPath)) : encodeURIComponent(name);
    }

    case ApplicationRoute.PlatformModels:
    case ApplicationRoute.PlatformInterceptors:
    case ApplicationRoute.PlatformTranslators:
    case ApplicationRoute.PlatformPlugins:
    case ApplicationRoute.PlatformRouters:
    case ApplicationRoute.PlatformRoutes:
    case ApplicationRoute.PlatformRoles:
    case ApplicationRoute.PlatformKeys:
    case ApplicationRoute.PlatformInferencePackages: {
      // Flat platform entities: `parseEncodedFlatPath` always yields `path === name`, so the `[id]`
      // segment alone identifies the resource. No `?path=` needed.
      const { name, _metadata } = data as { name?: string; _metadata?: { name?: string } };
      const resolvedName = name || _metadata?.name || '';

      return forRemove ? decodeURIComponent(escapePercentSign(resolvedName)) : encodeURIComponent(resolvedName);
    }

    case ApplicationRoute.Publications: {
      const { requestName, path, resourceType } = data as Publication;
      return `${encodeURIComponent(requestName)}?path=${path}&type=${encodeURIComponent(resourceType ?? '')}`;
    }

    case ApplicationRoute.ActivityAudit:
      return (data as DialActivity).activityId;

    case ApplicationRoute.McpContainers:
    case ApplicationRoute.InterceptorContainers:
    case ApplicationRoute.ModelServings:
      return `${encodeURIComponent((data as { name: string }).name)}`;
    case ApplicationRoute.Images:
    case ApplicationRoute.TestSuites:
    case ApplicationRoute.TestCases:
    case ApplicationRoute.Datasets:
    case ApplicationRoute.AnalyticsQueries:
      return `${encodeURIComponent((data as { id: string }).id)}`;
    case ApplicationRoute.Runs: {
      const { id, testRunName } = data as { id: string; testRunName?: string };
      if (forRemove) {
        return `${encodeURIComponent(id)}`;
      }
      return `${encodeURIComponent(testRunName || id)}?id=${encodeURIComponent(id)}`;
    }
    case ApplicationRoute.RunsCompare: {
      const { id, compareWithId } = data as { id: string; compareWithId: string };
      return getCompareRunsPath(id, compareWithId);
    }

    default:
      return encodeURIComponent((data as BaseEntity).name || '');
  }
};

export const getEntityAuditFilterId = (
  entity?: BaseEntity | DialApplicationScheme | { id?: string; name?: string },
): string | undefined =>
  (entity as DialApplicationScheme | undefined)?.$id ||
  (entity as { id?: string } | undefined)?.id ||
  (entity as BaseEntity | undefined)?.name;
