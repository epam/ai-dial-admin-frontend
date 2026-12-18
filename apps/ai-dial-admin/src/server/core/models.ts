import type { components, Conversation, DIAL_SDK, SDKRequestInit } from '@epam/ai-dial-typescript-sdk';

/**
 * How an SDK operation reads its body. `text` lets the adapter, not `openapi-fetch`, decide how to parse it (see
 * `parseSdkBody`); `stream` leaves the body unread for a download or preview to pipe through.
 */
export type CoreSdkParseAs = 'text' | 'stream';

/** Per-call init the `CoreApi` SDK adapters hand to an SDK operation. */
export type CoreSdkCallInit = Omit<SDKRequestInit, 'body' | 'params'> & {
  headers: Record<string, string>;
  parseAs: CoreSdkParseAs;
};

/** The `{ data, error, response }` triple every SDK operation resolves to, loosened for the adapters. */
export interface CoreSdkResult {
  data?: unknown;
  error?: unknown;
  response: Response;
}

export type CoreSdkCall = (init: CoreSdkCallInit) => Promise<CoreSdkResult>;

/** Query of a metadata read, in the order the hand-written client wrote it: `recursive` first and always present. */
export interface AssetMetadataQuery {
  recursive: boolean;
  token?: string;
  limit?: number;
}

/**
 * Bodies of the save operations whose SDK type has a required field (`$id` for the two schemas, `out` for a translator,
 * required fields for a conversation); taken from the SDK so a change to any of them surfaces in typecheck.
 */
export type SdkApplicationTypeSchema = components['schemas']['ApplicationTypeSchema'];
export type SdkCatalogSchema = components['schemas']['CatalogSchema'];
export type SdkTranslator = components['schemas']['Translator'];
export type SdkChatCompletionRequest = components['schemas']['ChatCompletionRequest'];
export type SdkConversation = Conversation;

/** Core's admin-consent read; `toAdminConsentStatus` maps it onto the admin model. */
export type SdkAdminConsentStatus = components['schemas']['AdminConsentStatus'];
/** Body of an admin-consent grant. */
export type SdkGrantAdminConsentRequest = components['schemas']['GrantAdminConsentRequest'];

/** One row of a skill or project `/files` listing: a folder or an item. */
export type SdkMetadataBase = components['schemas']['MetadataBase'];

/**
 * The multipart body every upload operation declares. The SDK types it as `{ file: string }` (a binary field), while
 * the runtime body is a `FormData`, which `openapi-fetch` passes through untouched; `asSdkMultipartBody` bridges it.
 */
export interface SdkMultipartBody {
  file: string;
}

/** Paging of a skill or project folder listing, in the order the hand-written client wrote it. */
export interface ComplexResourceListQuery {
  recursive: boolean;
  token?: string;
  limit: number;
}

/** Query of a files metadata read, in the order the hand-written client wrote it. */
export interface FileMetadataQuery {
  recursive: boolean;
  permissions: boolean;
  limit: number;
  token?: string;
}

/**
 * One complex-resource group's SDK operations (skills or projects), one closure per Core route. Every closure takes
 * paths already encoded with `encodeCorePath` (the SDK encodes nothing) and splits the bucket off `path` itself.
 * `...Folder` is the resource bundle (`/v2/{group}/{bucket}/{path}`), `...GroupingFolder` the folder marker
 * (trailing `/`).
 */
export interface ComplexResourceSdkOps {
  listMetadata: (
    sdk: DIAL_SDK,
    path: string,
    query: ComplexResourceListQuery | undefined,
    init: CoreSdkCallInit,
  ) => Promise<CoreSdkResult>;
  listFileMetadata: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  uploadFile: (
    sdk: DIAL_SDK,
    path: string,
    filePath: string,
    body: SdkMultipartBody,
    init: CoreSdkCallInit,
  ) => Promise<CoreSdkResult>;
  uploadFolder: (sdk: DIAL_SDK, path: string, body: SdkMultipartBody, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  createGroupingFolder: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  downloadFile: (sdk: DIAL_SDK, path: string, filePath: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  deleteFile: (sdk: DIAL_SDK, path: string, filePath: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  deleteFolder: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  deleteGroupingFolder: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
}

/** A path split into the SDK's `bucket` and the rest. */
export interface BucketPath {
  bucket: string;
  path: string;
}

/** Where a versioned application or toolset path goes: the platform bucket (its own SDK operation) or a custom one. */
export type PlatformOrBucketPath = { isPlatform: true; path: string } | ({ isPlatform: false } & BucketPath);

/**
 * One resource type's SDK operations, one typed closure per `AssetApi` verb. Each closure fixes its bucket (or, for a
 * bucketed type, splits it off the path) and calls that type's operation, so `AssetApi` never sees a bucket. `path` is
 * already encoded with `encodeCorePath`: the SDK leaves `%`, `+`, `?` and `#` raw, so a raw name would change the URL.
 */
export interface AssetSdkOps {
  getContent: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  getMetadata: (
    sdk: DIAL_SDK,
    path: string,
    query: AssetMetadataQuery,
    init: CoreSdkCallInit,
  ) => Promise<CoreSdkResult>;
  save: (
    sdk: DIAL_SDK,
    path: string,
    body: object,
    init: CoreSdkCallInit,
    query?: Record<string, string>,
  ) => Promise<CoreSdkResult>;
  delete: (sdk: DIAL_SDK, path: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
}

/** The SDK operations that read one config-file type: its listing, and one entity by an already-encoded name. */
export interface ConfigFileSdkOps {
  list: (sdk: DIAL_SDK, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
  get: (sdk: DIAL_SDK, encodedName: string, init: CoreSdkCallInit) => Promise<CoreSdkResult>;
}
