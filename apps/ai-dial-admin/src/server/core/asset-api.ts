import {
  CORE_RESOURCE_METADATA_URL,
  CORE_RESOURCE_MOVE_URL,
  CORE_RESOURCE_URL,
  DEFAULT_LIST_LIMIT,
  DEFAULT_LIST_PATH,
  DEFAULT_LIST_PATH_TYPES,
  FOLDER_NESTED_VERSIONLESS_TYPES,
  PLATFORM_BUCKET_RESOURCE_TYPES,
  RESOURCE_CONTROLLER_TYPES,
} from '@/src/constants/assets-core';
import { RESOURCE_TYPE_PREFIX } from '@/src/constants/publications-core';
import { Token } from '@/src/models/auth';
import { ServerActionResponse } from '@/src/models/server-action';
import {
  encodeCorePath,
  parseOptionalFolderPath,
  parsePath,
  parseVersionedPath,
  stripPrefix,
  VersionedPathParts,
} from '@/src/server/publications/path';
import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { CoreApi } from './core-api';
import { createHeadersForCreate, createIfMatchHeaders, createIfNoneMatchHeaders } from './asset-headers';
import { ASSET_SDK_OPS } from './asset-sdk-ops';
import {
  ASSET_MERGERS,
  CoreResourceMetadataNode,
  isOptionalFolderType,
  isVersioned,
  ResourceInfo,
  toResourceInfoList,
} from './asset-metadata';
import { AssetMetadataQuery } from './models';
import { fetchAllPages } from './pagination';

/**
 * The hand-written URL for a type with no SDK row yet. A type with neither throws here, naming it, instead of
 * requesting `undefinedfoo`.
 */
const resourceUrl = (urls: Partial<Record<ResourceType, string>>, type: ResourceType): string => {
  const url = urls[type];
  if (url === undefined) {
    throw new Error(`No Core URL or SDK operation for resource type: ${type}`);
  }
  return url;
};

export interface GetMetadataOptions {
  recursive?: boolean;
  nextToken?: string;
  limit?: number;
}

/**
 * Resource types whose Core content schema requires an `id` field (equal to the resource's
 * own prefixed path) on every write. Confirmed against the backend's `PromptClientMapper` —
 * only prompts have this requirement; toolset/application resource DTOs carry no `id` field.
 */
const RESOURCE_TYPES_REQUIRING_CONTENT_ID: ReadonlySet<ResourceType> = new Set([ResourceType.PROMPT]);

/**
 * Generic direct-to-Core client for every asset type with an `ASSET_SDK_OPS` row or a URL-map entry: the versioned
 * application and toolset, the versionless folder-nested prompt, conversation, alias and policy records, and the flat
 * platform types. File has its own client (`FilesCoreApi`) — it has no version suffix and a different metadata shape
 * (see design D1's "not five classes, and File is the outlier" decision).
 */
export class AssetApi extends CoreApi {
  /** Reads a resource's metadata node (`GET /v1/metadata/{type}/{path}`), optionally recursive/paginated. */
  getMetadata(
    token: Token,
    type: ResourceType,
    path: string,
    options: GetMetadataOptions = {},
  ): Promise<CoreResourceMetadataNode | null | undefined> {
    const resolvedPath = encodeCorePath(this.resolveListPath(type, path));
    // Core reads the continuation marker from the `token` query param but returns it as
    // `nextToken` in the response body — sending it back as `nextToken` is ignored and Core
    // re-serves the first page forever.
    const query: AssetMetadataQuery = {
      recursive: options.recursive ?? false,
      ...(options.nextToken ? { token: options.nextToken } : {}),
    };
    const limit = options.limit ?? (DEFAULT_LIST_PATH_TYPES.has(type) ? DEFAULT_LIST_LIMIT : undefined);
    if (limit !== undefined) {
      query.limit = limit;
    }

    const ops = ASSET_SDK_OPS[type];
    if (ops) {
      return this.sdkGet<CoreResourceMetadataNode>(token, (init) =>
        ops.getMetadata(this.sdk, resolvedPath, query, init),
      );
    }

    // An unset key must not reach the URL as the string "undefined", so only defined values are sent.
    const params = new URLSearchParams(
      Object.entries(query)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, String(value)]),
    );
    return this.get<CoreResourceMetadataNode>(
      `${resourceUrl(CORE_RESOURCE_METADATA_URL, type)}${resolvedPath}?${params.toString()}`,
      token,
    );
  }

  /** Lists the items directly under a folder as lightweight rows (metadata only, no content fetch). */
  list(token: Token, type: ResourceType, path: string): Promise<ResourceInfo[]> {
    return fetchAllPages(
      (nextToken) => this.getMetadata(token, type, path, { recursive: false, nextToken }),
      (node) => toResourceInfoList(node, type),
    );
  }

  /**
   * Same listing as `list`, but a page that fails to load fails the whole call with `null` instead of reading
   * as no rows — for callers that count, where a short list would be a wrong answer rather than an empty state.
   */
  async listStrict(token: Token, type: ResourceType, path: string): Promise<ResourceInfo[] | null> {
    const rows: ResourceInfo[] = [];
    let nextToken: string | undefined;
    do {
      const node = await this.getMetadata(token, type, path, { recursive: false, nextToken });
      if (node == null) {
        return null;
      }
      rows.push(...toResourceInfoList(node, type));
      nextToken = node.nextToken;
    } while (nextToken);
    return rows;
  }

  /**
   * Reads a resource's content DTO (`GET /v1/{type}/{path}`), conditionally on `etag`.
   * `undefined` is a `403`, `null` any other failure: `get` and `sdkGet` both resolve a `403` to `undefined` and only
   * type it `T | null`, so the signature of this and `getMetadata` says what they return.
   */
  getContent<T extends object>(
    token: Token,
    type: ResourceType,
    path: string,
    etag?: string,
  ): Promise<T | null | undefined> {
    const encodedPath = encodeCorePath(path);
    const ops = ASSET_SDK_OPS[type];
    if (ops) {
      return this.sdkGet<T>(
        token,
        (init) => ops.getContent(this.sdk, encodedPath, init),
        createIfNoneMatchHeaders(etag),
      );
    }
    return this.get<T>(`${resourceUrl(CORE_RESOURCE_URL, type)}${encodedPath}`, token, createIfNoneMatchHeaders(etag));
  }

  /**
   * Fetches and merges a resource's content + metadata into the frontend model shape
   * (backend `*ClientMapper` equivalent). Sequential, not parallel, so mock/test ordering
   * and any future rate-limiting stay simple to reason about.
   */
  async getMerged<T>(token: Token, type: ResourceType, path: string, etag?: string): Promise<T | null> {
    const merge = ASSET_MERGERS[type];
    if (!merge) {
      throw new Error(`No content+metadata mapper registered for resource type: ${type}`);
    }
    const content = await this.getContent<Record<string, unknown>>(token, type, path, etag);
    if (!content) {
      return null;
    }
    const metadata = await this.getMetadata(token, type, path);
    if (!metadata) {
      return null;
    }
    return merge(content, metadata) as T;
  }

  /**
   * Fetches and merges a resource's content + metadata, returning the same
   * `ServerActionResponse<T>` shape (with the content resource's current `etag`) that
   * `BaseApi`'s `*ActionWithEtag` methods produce — the contract callers like
   * `getConversation` need when they must thread the etag back to the caller for a
   * subsequent conditional write.
   */
  async getMergedWithEtag<T extends object>(
    token: Token,
    type: ResourceType,
    path: string,
    etag?: string,
  ): Promise<ServerActionResponse<T>> {
    const merge = ASSET_MERGERS[type];
    if (!merge) {
      throw new Error(`No content+metadata mapper registered for resource type: ${type}`);
    }
    const encodedPath = encodeCorePath(path);
    const ops = ASSET_SDK_OPS[type];
    const contentResult = ops
      ? await this.sdkAction(
          token,
          (init) => ops.getContent(this.sdk, encodedPath, init),
          createIfNoneMatchHeaders(etag),
        )
      : await this.sendActionRequest(
          `${resourceUrl(CORE_RESOURCE_URL, type)}${encodedPath}`,
          'GET',
          token,
          undefined,
          createIfNoneMatchHeaders(etag),
        );
    if (!contentResult.success) {
      return contentResult as ServerActionResponse<T>;
    }
    const metadata = await this.getMetadata(token, type, path);
    if (!metadata) {
      return { success: false, errorHeader: 'Not Found', errorMessage: 'Resource metadata not found' };
    }
    const merged = merge(contentResult.response as Record<string, unknown>, metadata) as T;
    // `ResourceController`-served types (application, toolset, conversation, prompt) get an
    // `ETag` response header on the content GET; `ConfigResourceController`-served flat types
    // (e.g. MODEL) don't — their blob etag is only available on the metadata node.
    const eTag = RESOURCE_CONTROLLER_TYPES.has(type) ? contentResult.etag : (metadata.etag ?? contentResult.etag);
    return { success: true, response: merged, etag: eTag };
  }

  /**
   * Creates (rejects if already present, unless `allowOverride`) or updates a resource (`PUT /v1/{type}/{path}`).
   *
   * Core's PUT reply is a metadata node in Core format (`name`/`url`/`bucket`/…), but post-write consumers
   * (e.g. the create-asset redirect via `getEntityPath`) expect the admin-format identity split
   * (`path`/`folderId`/`name`/`version`) the BE proxy used to return. On success we derive those from the
   * written `path` — authoritative for where the resource now lives — and graft them into the response's
   * `_metadata` object, the same shape the merge readers (`getMerged*`) return, so writes and reads agree.
   * A path that cannot be parsed (see `parsePathFields`) leaves the successful response unchanged rather
   * than failing an otherwise-successful write.
   *
   * `options.query` is appended to the write URL (e.g. `copyCounters` on a key duplicate). Only a type whose SDK row
   * reads its `query` sends it through the SDK (`PROJECT_KEY` today); the hand-written path always sends it.
   */
  async put<T extends object>(
    token: Token,
    type: ResourceType,
    path: string,
    body: T,
    options: { allowOverride?: boolean; etag?: string; query?: Record<string, string> } = {},
  ): Promise<ServerActionResponse> {
    const encodedPath = encodeCorePath(path);
    const headers = createHeadersForCreate(Boolean(options.allowOverride || options.etag), options.etag);
    const content = this.withContentId(type, path, body);
    const ops = ASSET_SDK_OPS[type];
    let result: ServerActionResponse;
    if (ops) {
      result = await this.sdkAction(
        token,
        (init) => ops.save(this.sdk, encodedPath, content, init, options.query),
        headers,
      );
    } else {
      const queryString = options.query ? new URLSearchParams(options.query).toString() : '';
      const url = `${resourceUrl(CORE_RESOURCE_URL, type)}${encodedPath}${queryString ? `?${queryString}` : ''}`;
      result = await this.putAction(url, content, token, headers);
    }
    if (!result.success) {
      return result;
    }
    const pathFields = this.parsePathFields(type, path);
    if (!pathFields) {
      return result;
    }
    const base = result.response && typeof result.response === 'object' ? result.response : {};
    return { ...result, response: { ...base, _metadata: pathFields } };
  }

  /**
   * Splits the written path into the admin-format identity fields. Flat/unversioned types (e.g.
   * `MODEL`) have no `folderId`/`version` — the bare path is already the name. Folder-nested
   * versionless types (prompt, conversation) split into folder + plain name with no version.
   * Versioned types are guarded: a path with no `/` separator (e.g. an empty `folderId` falling
   * back to the bare `ROOT_FOLDER` = `'public'`) makes the parse throw — in that case `null` is
   * returned so the caller skips enrichment rather than failing an otherwise-successful write.
   */
  private parsePathFields(type: ResourceType, path: string): Partial<VersionedPathParts> | null {
    if (FOLDER_NESTED_VERSIONLESS_TYPES.has(type)) {
      try {
        const {
          path: parsedPath,
          folderId,
          name,
        } = isOptionalFolderType(type) ? parseOptionalFolderPath(path) : parsePath(path);
        return { path: parsedPath, folderId, name };
      } catch {
        return null;
      }
    }
    if (!isVersioned(type)) {
      return { path, folderId: '', name: path };
    }
    try {
      const { path: parsedPath, folderId, name, version } = parseVersionedPath(path);
      return { path: parsedPath, folderId, name, version };
    } catch {
      return null;
    }
  }

  /**
   * Core's prompt content schema requires an `id` field equal to the resource's own prefixed
   * path (mirroring the backend's `PromptClientMapper.toPromptDto`, which always computed
   * `id = "prompts/" + folderId + "/" + name` before every write) — toolsets/applications/
   * conversations have no such requirement. Always recomputed from `path`/`type` rather than
   * trusting any `id` already on `body`, since an imported entity's `id` reflects its
   * *original* path, not the destination path being written to.
   */
  private withContentId<T extends object>(type: ResourceType, path: string, body: T): T {
    if (!RESOURCE_TYPES_REQUIRING_CONTENT_ID.has(type)) {
      return body;
    }
    return { ...body, id: `${RESOURCE_TYPE_PREFIX[type]}${path}` };
  }

  /** Deletes a resource (`DELETE /v1/{type}/{path}`), conditionally on `etag` when supplied. */
  delete(token: Token, type: ResourceType, path: string, etag?: string): Promise<ServerActionResponse> {
    const encodedPath = encodeCorePath(path);
    const ops = ASSET_SDK_OPS[type];
    if (ops) {
      return this.sdkDelete(token, (init) => ops.delete(this.sdk, encodedPath, init), createIfMatchHeaders(etag));
    }
    return this.sendActionRequest(
      `${resourceUrl(CORE_RESOURCE_URL, type)}${encodedPath}`,
      'DELETE',
      token,
      undefined,
      createIfMatchHeaders(etag),
    );
  }

  /**
   * Moves a resource (`POST /v1/ops/resource/move`) — a generic Core "ops" endpoint shared
   * across every resource type (the backend's `ResourceClient.move`), not a per-type
   * `/v1/{type}/{path}` operation. `sourcePath`/`destinationPath` are bare (unprefixed) paths;
   * this method applies the type's prefix and per-segment encoding before sending.
   */
  move(
    token: Token,
    type: ResourceType,
    sourcePath: string,
    destinationPath: string,
    overwrite = false,
  ): Promise<ServerActionResponse> {
    const prefix = RESOURCE_TYPE_PREFIX[type];
    const body = {
      sourceUrl: encodeCorePath(`${prefix}${sourcePath}`),
      destinationUrl: encodeCorePath(`${prefix}${destinationPath}`),
      overwrite,
    };
    return this.postAction(CORE_RESOURCE_MOVE_URL, body, token);
  }

  /**
   * The `ConfigResourceController` prefixes already bake in the `platform` bucket (Core keys are
   * `models/platform/{name}`, `schemas/platform/{name}`), but the shared asset-folder UI passes it
   * again as a path segment (the same `{root}/` convention every other asset view uses for its own
   * bucket) — strip it here so the URL isn't built with `platform` twice. Bare item paths never
   * start with this prefix, so they pass through unchanged.
   */
  private resolveListPath(type: ResourceType, path: string): string {
    if (!path && DEFAULT_LIST_PATH_TYPES.has(type)) {
      return DEFAULT_LIST_PATH;
    }
    if (PLATFORM_BUCKET_RESOURCE_TYPES.has(type)) {
      // A platform-bucket type's root is the bucket itself, so an absent path lists the root —
      // `stripPrefix` would otherwise receive `undefined` and crash on `.startsWith`.
      return stripPrefix(path || '', `${PLATFORM_ROOT_FOLDER}/`);
    }
    return path;
  }
}
