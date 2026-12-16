import { assetApi, filesCoreApi, projectsCoreApi, publicationsApi, skillsCoreApi } from '@/src/app/api/api';
import { PUBLICATIONS_PREFIX, RESOURCE_TYPE_PREFIX } from '@/src/constants/publications-core';
import { FileManagerI18nKey } from '@/src/constants/i18n';
import { Token } from '@/src/models/auth';
import { DialFileNodeType } from '@/src/models/dial/file';
import { DialRule } from '@/src/models/dial/rule';
import { ServerActionResponse } from '@/src/models/server-action';
import { toProjectList } from '@/src/server/core/project-metadata';
import { toSkillList } from '@/src/server/core/skill-metadata';
import { decodeCorePath, encodeCorePath, stripPrefix } from '@/src/server/publications/path';
import { CorePublicationResource, CorePublicationRule } from '@/src/server/publications/models';
import { ResourceType } from '@/src/types/resource-type';
import { removeTrailingSlash, replacePathPrefix } from '@/src/utils/files/path';
import { addTrailingSlash } from '@/src/utils/url';
import { FolderNode, mergeFolderTrees, toFolderTree, withRootOf } from './folder-tree';
import { ComplexFolderOps } from './models';
import { fetchAllPages, gatherResourceUrls, isItemNode, WalkableNode } from './resource-walk';

/**
 * Cross-type folder orchestration, ported from the backend's `FolderService` — which makes
 * zero direct Core calls itself and instead fans out to the five per-type resource services
 * (now the five per-type Core clients built by the prior migrations) or to `PublicationService`.
 * See `migrate-folders-to-core`'s design.md for the full BE-to-Core operation map.
 */

const ALL_TYPES: ResourceType[] = [
  ResourceType.APPLICATION,
  ResourceType.TOOLSET,
  ResourceType.CONVERSATION,
  ResourceType.PROMPT,
  ResourceType.FILE,
];

/**
 * Skills and Projects list through their own v2 endpoints, so they sit beside `ALL_TYPES` rather than in
 * it — that list also drives delete and move, which these types do not take part in. Only their
 * folders reach the tree (`toFolderTree` drops item rows). The extra calls go away once Core syncs
 * folders across resource types.
 */
const COMPLEX_FOLDER_READERS: {
  type: ResourceType;
  read: (token: Token, path: string, nextToken?: string) => Promise<WalkableNode | null | undefined>;
}[] = [
  {
    type: ResourceType.SKILL,
    read: (token, path, nextToken) => skillsCoreApi.listSkillMetadata(token, path, { nextToken }),
  },
  {
    type: ResourceType.PROJECT,
    read: (token, path, nextToken) => projectsCoreApi.listProjectMetadata(token, path, { nextToken }),
  },
];

const DEFAULT_ETAG = '*';

/**
 * Reads one page of a resource type's recursive metadata for `path`. Used only where a true
 * deep walk is needed — gathering every descendant resource for folder unpublish/move (the
 * backend's own `ResourceService.getResourceUrls` default method explicitly sets
 * `recursive(true)`, unlike `getFolders` below). Callers that need the full (paginated,
 * flattened) result should wrap this with `fetchAllPages`.
 */
const readRecursiveMetadata =
  (token: Token, type: ResourceType) =>
  (path: string, nextToken?: string): Promise<WalkableNode | null | undefined> => {
    if (type === ResourceType.FILE) {
      return filesCoreApi.getFileMetadata(token, path, true, nextToken);
    }
    return assetApi.getMetadata(token, type, path, { recursive: true, nextToken });
  };

/**
 * Reads one page of a resource type's **non-recursive** metadata for `path` — one level
 * only. Ported from the backend's actual `getFolders` (`PromptService.getFolders` and its
 * per-type siblings): each calls `getMetadata(request)` using whatever `recursive` flag is on
 * the *caller's* request, and the admin FE's own `FolderController`/`FolderService.getFolders`
 * request never sets it, so it defaults to `false` — confirmed by both the request DTO
 * (`ResourceMetadataRequestDto.recursive` is a primitive `boolean`, defaulting `false` when
 * absent from the JSON body) and by the admin FE's own OLD `foldersApi.getFolders(token,
 * path)`, which posted `{ path }` with no `recursive` field, and by its lazy per-segment
 * folder walk (`RuleFolderContext.tsx`'s `fetchFiles`/`processNext`, which calls `getFolders`
 * again for each path segment as the user navigates, rather than expecting one deep response).
 * `getFoldersCore` must reproduce this exact call, not the recursive one above, to match the
 * old BE-backed `foldersApi.getFolders`'s result.
 */
const readFolderMetadata =
  (token: Token, type: ResourceType) =>
  (path: string, nextToken?: string): Promise<WalkableNode | null | undefined> => {
    if (type === ResourceType.FILE) {
      return filesCoreApi.getFileMetadata(token, path, false, nextToken);
    }
    return assetApi.getMetadata(token, type, path, { recursive: false, nextToken });
  };

const folderExists = async (token: Token, type: ResourceType, path: string): Promise<boolean> => {
  try {
    const node =
      type === ResourceType.FILE
        ? await filesCoreApi.getFileMetadata(token, path, false)
        : await assetApi.getMetadata(token, type, path, { recursive: false });
    return Boolean(node);
  } catch {
    return false;
  }
};

export async function copyFolderCore(
  token: Token,
  type: ResourceType,
  sourcePath: string,
  destinationPath: string,
): Promise<ServerActionResponse> {
  const sourceFolder = addTrailingSlash(sourcePath);
  const destinationFolder = addTrailingSlash(destinationPath);
  if (destinationFolder.startsWith(sourceFolder)) {
    return {
      success: false,
      errorMessage: FileManagerI18nKey.CopyIntoItselfUnavailable,
    };
  }

  const read =
    type === ResourceType.SKILL
      ? (path: string, nextToken?: string) =>
          skillsCoreApi.listSkillMetadata(token, path, { recursive: true, nextToken })
      : readRecursiveMetadata(token, type);
  const prefix = RESOURCE_TYPE_PREFIX[type];
  const urls: string[] = [];
  let nextToken: string | undefined;
  try {
    do {
      const node = await read(sourceFolder, nextToken);
      if (!node) {
        return { success: false, errorMessage: FileManagerI18nKey.CopyFailed };
      }
      for (const item of node.items || []) {
        if (isItemNode(item)) {
          if (!item.url?.startsWith(prefix)) {
            return { success: false, errorMessage: FileManagerI18nKey.CopyFailed };
          }
          if (type === ResourceType.SKILL && !decodeCorePath(stripPrefix(item.url, prefix)).startsWith(sourceFolder)) {
            return { success: false, errorMessage: FileManagerI18nKey.CopyFailed };
          }
          urls.push(item.url);
        }
      }
      nextToken = node.nextToken;
    } while (nextToken);

    if (!urls.length) {
      return { success: false, errorMessage: FileManagerI18nKey.CopyEmptyFolder };
    }
    const resources = urls.map((url) => {
      const decoded = decodeCorePath(stripPrefix(url, prefix));
      const source = type === ResourceType.SKILL ? removeTrailingSlash(decoded) : decoded;
      const destination = replacePathPrefix(source, sourceFolder, destinationFolder);
      return { source, destination };
    });
    for (const { source, destination } of resources) {
      const result = await assetApi.copy(token, type, source, destination, true);
      if (!result.success) {
        return result;
      }
    }
    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: FileManagerI18nKey.CopyFailed,
    };
  }
}

const stripPublicationsPrefix = (url: string): string => stripPrefix(url, PUBLICATIONS_PREFIX);

/**
 * Creates a publication and immediately approves it, returning the approve result (design D1/D2:
 * folder rules-update and unpublish both drive this two-step flow with no separate approval
 * step exposed to the caller).
 */
const createAndApprovePublication = async (
  token: Token,
  targetFolder: string,
  resources: CorePublicationResource[],
  rules?: CorePublicationRule[],
): Promise<ServerActionResponse> => {
  const createResult = await publicationsApi.createPublication(token, encodeCorePath(targetFolder), resources, rules);
  if (!createResult.success) {
    return createResult;
  }
  const createdUrl = (createResult.response as { url?: string } | undefined)?.url;
  if (!createdUrl) {
    return { success: false, errorHeader: 'Error', errorMessage: 'Publication creation did not return a url' };
  }
  return publicationsApi.approvePublication(token, stripPublicationsPrefix(createdUrl));
};

/**
 * Folder listing: merges all five resource types' **one-level** folder trees, validating
 * consistency (design D4). Non-recursive, matching the backend's real `getFolders` behavior
 * and the admin FE's own old `foldersApi.getFolders` result (see `readFolderMetadata`) —
 * callers walk deeper by calling this again with a child path, the same lazy pattern
 * `RuleFolderContext` already uses.
 */
export async function getFoldersCore(token: Token, path: string): Promise<FolderNode | null> {
  const trees = await Promise.all(
    ALL_TYPES.map(async (type) => {
      const node = await fetchAllPages((nextToken) => readFolderMetadata(token, type)(path, nextToken)).catch(
        () => null,
      );
      return node ? toFolderTree(node, RESOURCE_TYPE_PREFIX[type]) : null;
    }),
  );
  const complexTrees = await Promise.all(
    COMPLEX_FOLDER_READERS.map(async ({ type, read }) => {
      const node = await fetchAllPages((nextToken) => read(token, path, nextToken)).catch(() => null);
      return node ? toFolderTree(node, RESOURCE_TYPE_PREFIX[type]) : null;
    }),
  );
  const root = trees.find(Boolean) ?? complexTrees.find(Boolean);
  const reRootedComplexTrees = complexTrees.map((tree) => (tree && root ? withRootOf(root, tree) : tree));
  return mergeFolderTrees([...trees, ...reRootedComplexTrees]);
}

/** Reads a folder's rules via the Core publications rule-list op (design D2). */
export async function getRulesCore(
  token: Token,
  path: string,
): Promise<ServerActionResponse<Record<string, DialRule[]>>> {
  const result = await publicationsApi.ruleList(token, path);
  if (!result.success) {
    return result as ServerActionResponse<Record<string, DialRule[]>>;
  }
  const rules = (result.response?.rules as Record<string, DialRule[]>) || {};
  const decodedRules = Object.fromEntries(Object.entries(rules).map(([key, value]) => [decodeCorePath(key), value]));
  return { success: true, response: decodedRules, etag: result.etag };
}

/** Writes a folder's rules via create+approve (design D1). */
export async function updateRulesCore(
  token: Token,
  targetFolder: string,
  rules: DialRule[],
): Promise<ServerActionResponse> {
  return createAndApprovePublication(token, targetFolder, [], rules as CorePublicationRule[]);
}

/**
 * Deletes a folder for a set of resource types: gathers every resource URL under it across only the
 * targeted types and deletes each one directly (`If-Match: *`), with no publication — the admin console
 * holds admin access to the public space, which Core accepts for a direct delete. Folders are implicit
 * for these types (Core rejects a folder-path delete with 400), so removing the last item removes the
 * folder. Sequential and fail-fast, like {@link removeComplexFolderCore}: the first failed delete is
 * returned and nothing already deleted is rolled back.
 */
export async function removeFolderCore(
  token: Token,
  path: string,
  resourceTypes: ResourceType[],
): Promise<ServerActionResponse> {
  for (const type of resourceTypes) {
    const urls = await gatherResourceUrls(readRecursiveMetadata(token, type), path);
    for (const url of urls) {
      const barePath = decodeCorePath(stripPrefix(url, RESOURCE_TYPE_PREFIX[type]));
      const result =
        type === ResourceType.FILE
          ? await filesCoreApi.deleteFile(token, barePath, DEFAULT_ETAG)
          : await assetApi.delete(token, type, barePath, DEFAULT_ETAG);
      if (!result.success) {
        return result;
      }
    }
  }

  return { success: true };
}

/**
 * Recursively walks a complex-resource (Skills/Projects) grouping folder, collecting every resource and
 * every nested `.dial-folder` marker found at any depth. A resource's own path resolves to an ITEM row here
 * — its internal files are never surfaced by this listing (Core's `nodeMetadata()` only ever returns marker
 * nodes), so this walk naturally treats each resource as one atomic leaf and never descends into its bundle.
 */
async function walkComplexFolder(
  ops: ComplexFolderOps,
  token: Token,
  path: string,
): Promise<{ resourcePaths: string[]; folderPaths: string[] }> {
  const resourcePaths: string[] = [];
  const folderPaths: string[] = [];

  const walkLevel = async (levelPath: string): Promise<void> => {
    let nextToken: string | undefined;
    do {
      const node = await ops.listMetadata(token, levelPath, { nextToken });
      const rows = ops.toList(node);
      for (const row of rows) {
        if (row.nodeType === DialFileNodeType.FOLDER) {
          folderPaths.push(row.path);
          await walkLevel(addTrailingSlash(row.path));
        } else {
          resourcePaths.push(row.path);
        }
      }
      nextToken = node?.nextToken;
    } while (nextToken);
  };

  await walkLevel(path);
  return { resourcePaths, folderPaths };
}

/**
 * Deletes (recursively) a complex-resource grouping folder — the counterpart to {@link removeFolderCore}
 * for Skills and Projects, kept separate rather than folded into `ALL_TYPES`: they are folder-shaped
 * resources with their own dedicated v2 endpoints, not flat resources addressable through the generic
 * per-item delete the other types use. Deletes bottom-up — every resource first
 * (order-independent, they're atomic units), then every nested `.dial-folder` marker deepest-first, then
 * the target folder itself — since Core rejects a non-empty folder marker delete with a conflict. Every
 * delete is unconditional (`If-Match: *`) rather than reading a real etag per item.
 */
export async function removeComplexFolderCore(
  ops: ComplexFolderOps,
  token: Token,
  path: string,
): Promise<ServerActionResponse> {
  const { resourcePaths, folderPaths } = await walkComplexFolder(ops, token, path);

  for (const resourcePath of resourcePaths) {
    const result = await ops.deleteResource(token, resourcePath, DEFAULT_ETAG);
    if (!result.success) {
      return result;
    }
  }

  const deepestFirstFolders = [...folderPaths].sort((a, b) => b.split('/').length - a.split('/').length);
  for (const folderPath of [...deepestFirstFolders, removeTrailingSlash(path)]) {
    const result = await ops.deleteFolder(token, folderPath, DEFAULT_ETAG);
    if (!result.success) {
      return result;
    }
  }

  return { success: true };
}

const SKILL_FOLDER_OPS: ComplexFolderOps = {
  listMetadata: (token, path, options) => skillsCoreApi.listSkillMetadata(token, path, options),
  toList: toSkillList,
  deleteResource: (token, path, etag) => skillsCoreApi.deleteSkill(token, path, etag),
  deleteFolder: (token, path, etag) => skillsCoreApi.deleteSkillFolder(token, path, etag),
};

/** Deletes (recursively) a Skill grouping folder. */
export async function removeSkillFolderCore(token: Token, path: string): Promise<ServerActionResponse> {
  return removeComplexFolderCore(SKILL_FOLDER_OPS, token, path);
}

const PROJECT_FOLDER_OPS: ComplexFolderOps = {
  listMetadata: (token, path, options) => projectsCoreApi.listProjectMetadata(token, path, options),
  toList: toProjectList,
  deleteResource: (token, path, etag) => projectsCoreApi.deleteProject(token, path, etag),
  deleteFolder: (token, path, etag) => projectsCoreApi.deleteProjectFolder(token, path, etag),
};

/** Deletes (recursively) a Project grouping folder. */
export async function removeProjectFolderCore(token: Token, path: string): Promise<ServerActionResponse> {
  return removeComplexFolderCore(PROJECT_FOLDER_OPS, token, path);
}

/**
 * Moves a folder for a set of resource types: validates existence in every targeted type
 * before mutating anything, copies rules to the destination, then moves each type's resources
 * sequentially, fail-fast, with no rollback of types already moved (design D5 — a real BE
 * limitation, ported as-is, not hardened).
 */
export async function changeFolderCore(
  token: Token,
  oldPath: string,
  newPath: string,
  resourceTypes: ResourceType[],
  overwrite = false,
): Promise<ServerActionResponse> {
  // The ui-kit's DialCopiedItem.destinationUrl is built as `${destinationFolder}/${name}`
  // with no trailing slash, while sourceUrl (from DialFile.path) carries one. Core's
  // create-publication endpoint validates targetFolder with isFolder() (must end with /),
  // so normalize both before any Core call — addTrailingSlash is idempotent for paths
  // that already end with /.
  const normalizedOldPath = addTrailingSlash(oldPath);
  const normalizedNewPath = addTrailingSlash(newPath);

  for (const type of resourceTypes) {
    if (!(await folderExists(token, type, normalizedOldPath))) {
      return {
        success: false,
        errorHeader: 'Not Found',
        errorMessage: `Folder "${normalizedOldPath}" does not exist for resource type ${type}`,
      };
    }
  }

  const rulesResult = await getRulesCore(token, normalizedOldPath);
  if (rulesResult.success && rulesResult.response) {
    const flatRules = Object.values(rulesResult.response).flat();
    if (flatRules.length > 0) {
      const copyResult = await updateRulesCore(token, normalizedNewPath, flatRules);
      if (!copyResult.success) {
        return copyResult;
      }
    }
  }

  for (const type of resourceTypes) {
    const prefix = RESOURCE_TYPE_PREFIX[type];
    const urls = await gatherResourceUrls(readRecursiveMetadata(token, type), normalizedOldPath);
    for (const url of urls) {
      const barePath = decodeCorePath(stripPrefix(url, prefix));
      let destinationPath: string;
      try {
        destinationPath = replacePathPrefix(barePath, normalizedOldPath, normalizedNewPath);
      } catch (error) {
        return {
          success: false,
          errorHeader: 'Error',
          errorMessage: error instanceof Error ? error.message : `Cannot move "${barePath}"`,
        };
      }
      const moveResult = await assetApi.move(token, type, barePath, destinationPath, overwrite);
      if (!moveResult.success) {
        return moveResult;
      }
    }
  }

  return { success: true };
}
