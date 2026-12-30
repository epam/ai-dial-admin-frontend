import { JSONSchema7 } from 'json-schema';

import { DialApplicationScheme } from '@/src/models/dial/application';
import { CatalogEntityType } from '@/src/models/dial/catalog-schema';
import { LocalizedText } from '@/src/models/dial/localized';
import { BaseEntity, EntityAttachment, EntityDefaults, ModifiedEntity } from '@/src/models/dial/base-entity';
import { DeploymentInterfaceType, DialResourceInterface } from '@/src/models/dial/interfaces';
import { RouterDecision, RouterMode } from '@/src/models/dial/router';
import { DialModelEndpoint, DialModelLimit, DialModelPricing } from '@/src/models/dial/model';
import { DialPackage } from '@/src/models/dial/package';
import { DialCoreRoleLimits, DialCoreRoleShare } from '@/src/models/dial/role-limits';
import { CoreAppRunnerRoutes } from '@/src/models/dial/core-app-runner-route';
import { DialPolicy, DialPolicyAssignment } from '@/src/models/dial/policy';
import { AttachmentPaths, RouteResponse } from '@/src/models/dial/route';
import { ResourceDependency } from '@/src/models/dial/resource-dependency';
import { ToolsetTransport } from '@/src/types/toolset';

// ---------------------------------------------------------------------------------------------
// 1. Core resource envelope — the merge layer's `_metadata` graft and the bases every
//    Core-direct resource builds on
// ---------------------------------------------------------------------------------------------

export enum DialModelResourceStatus {
  Valid = 'valid',
  Invalid = 'invalid',
}

/**
 * Accompanies an `invalid` status on read. DIAL Core serves a rejected entity through a separate
 * projection that names the offending field — the only channel explaining *why* the entity was left out
 * of the served configuration. Admin callers only; absent for a valid resource.
 */
export interface CoreValidationWarning {
  field?: string;
  message?: string;
}

/**
 * The merge layer's `_metadata` graft object on a merged Core-resource detail entity (see the
 * `core-resource-entity-metadata` capability): every field the merge grafts that is not resource
 * content. Frontend-constructed and temporary — never sent to Core (every write path strips it
 * wholesale) and never persisted. `author`/`createdAt`/`updatedAt` are sourced metadata-response
 * first, falling back to the content response's own inline fields; `status`/`validationWarnings`
 * appear only where Core's content GET serves them (the `ConfigResourceController` projections on
 * invalid reads).
 */
export interface CoreResourceEntityMetadata {
  author?: string;
  /** Epoch milliseconds from the metadata node, stringified — the merge formatters' convention. */
  createdAt?: string;
  updatedAt?: string;
  name: string;
  path: string;
  folderId: string;
  /** Versioned types only (application-resource, toolset-resource) — from the `__version` URL suffix. */
  version?: string;
  nodeType?: string;
  status?: DialModelResourceStatus;
  validationWarnings?: CoreValidationWarning[];
}

export type CoreResourceValidity = Pick<CoreResourceEntityMetadata, 'status' | 'validationWarnings'>;

/** Base of every Core-direct resource read: modification timestamps plus the merge layer's graft. */
export interface CoreResource extends ModifiedEntity {
  _metadata?: CoreResourceEntityMetadata;
}

/** A `CoreResource` whose identity is a required flat `name` (the resource name inside its bucket). */
export interface NamedCoreResource extends CoreResource {
  name: string;
}

// ---------------------------------------------------------------------------------------------
// 2. Shared deployment shapes — features and the field groups several resources repeat
// ---------------------------------------------------------------------------------------------

/**
 * The feature flags shared by every DIAL resource features shape (model, application). Resource-specific
 * extensions add their own fields on top — see `DialApplicationResourceFeatures` and
 * `DialModelResourceFeatures`.
 */
export interface DialResourceFeatures {
  rate_endpoint: string;
  tokenize_endpoint: string;
  truncate_prompt_endpoint: string;
  configuration_endpoint: string;
  system_prompt_supported: boolean;
  tools_supported: boolean;
  seed_supported: boolean;
  url_attachments_supported: boolean;
  folder_attachments_supported: boolean;
  allow_resume: boolean;
  accessible_by_per_request_key: boolean;
  content_parts_supported: boolean;
  temperature_supported: boolean;
  parallel_tool_calls_supported: boolean;
  assistant_attachments_in_request_supported: boolean;
  support_comment_in_rate_response: boolean;
  max_tokens_supported: boolean;
  max_completion_tokens_supported: boolean;
  custom_temperature_supported: boolean;
  skills_supported: boolean;
  reasoning_efforts?: string[];
}

export interface DialApplicationResourceFeatures extends DialResourceFeatures {
  consent_required: boolean;
}

export interface DialModelResourceFeatures extends DialResourceFeatures {
  cache_supported: boolean;
  auto_caching_supported: boolean;
}

/**
 * Fields Core's `Deployment` base serializes in camelCase, shared by `DialModelResource` and
 * `DialRouterResource`. Each subtype adds only what it alone carries.
 */
export interface CoreDeploymentResource extends NamedCoreResource, EntityAttachment, EntityDefaults {
  overrideName?: string;
  displayName?: LocalizedText;
  displayVersion?: string;
  description?: LocalizedText;
  intro?: LocalizedText;
  reference?: string;
  iconUrl?: string;
  interfaces?: Record<string, DialResourceInterface>;
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  forwardAuthToken?: boolean;
  analyticsSecured?: boolean;
  maxRetryAttempts?: number;
  features?: DialModelResourceFeatures;
  descriptionKeywords?: string[];
  dependencies?: string[];
  author?: string;
  userRoles?: string[];
  catalogSchemaId?: string;
  catalogProperties?: Record<string, unknown>;
}

/**
 * The role and catalog fields of the snake_case (`@JsonNaming(SnakeCaseStrategy)`) entities —
 * `Application` and `ToolSet`.
 *
 * Unlike `Model`/`Route`, whose `RoleBasedEntity.userRoles` serializes as plain camelCase, Core always
 * writes `user_roles` back. `RoleBasedEntity`'s `@JsonAlias({"userRoles", "user_roles", "dial:userRoles"})`
 * only widens what a *write* accepts — it does not change what a *read* returns, so reading it as
 * `userRoles` would silently never see a value back.
 *
 * The same holds for `catalog_schema_id`/`catalog_properties`: `Deployment` declares them as
 * `catalogSchemaId`/`catalogProperties` with a `@JsonAlias` covering both spellings, but a read only
 * ever returns the snake_case names here.
 */
export interface DialSnakeCaseRoleCatalogFields {
  user_roles?: string[];
  catalog_schema_id?: string;
  catalog_properties?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------------------------
// 3. Versioned user-bucket resources — applications and toolsets (snake_case, inline timestamps)
// ---------------------------------------------------------------------------------------------

export interface DialResource extends BaseEntity {
  display_name?: string;
  display_version?: string;
  description_keywords: string[];
  dependencies: string[];
  interceptors: string[];
  /**
   * Client-only create/duplicate identity: the folder the create modal runs in and the version it
   * seeds (`DEFAULT_NEW_ENTITY_VERSION`) or a duplicate flow overrides. A merged read never sets
   * these flat — its identity lives in `_metadata` — so write paths resolve them as
   * `app.folderId ?? app._metadata?.folderId` to serve both flows.
   */
  folderId?: string;
  version?: string;
  author?: string;
  endpoint?: string;
  icon_url: string;
  reference: string;
  max_retry_attempts: number;
  forward_auth_token: boolean;
  responses_defaults?: Record<string, unknown>;
  created_at: number;
  updated_at: number;
  etag?: string;
  _metadata?: CoreResourceEntityMetadata;
}

export interface DialApplicationResource
  extends Omit<DialResource, 'display_name' | 'description' | 'intro'>, EntityDefaults, DialSnakeCaseRoleCatalogFields {
  display_name?: LocalizedText;
  description?: LocalizedText;
  intro?: LocalizedText;
  application_type_schema_id?: string;
  input_attachment_types: string[];
  max_input_attachments?: number | string;
  responses_endpoint?: string;
  editor_url?: string;
  viewer_url?: string;
  application_properties: Record<string, unknown>;
  routes?: Record<string, unknown>;
  features?: DialApplicationResourceFeatures;
  external_services?: Record<string, DialExternalService>;
  interfaces?: Record<string, DialResourceInterface>;
  // Root url every `interfaces` entry with no `base_url` of its own falls back to (Deployment.baseUrl).
  base_url?: string;
  default_headers?: Record<string, string>;
  analytics_secured?: boolean;
  resource_dependencies?: ResourceDependency[];
}

export interface DialExternalService {
  display_name?: string;
  description?: string;
  auth_settings?: DialExternalServiceAuthSettings;
}

export interface DialExternalServiceAuthSettings extends DialToolsetResourceAuthSettings {
  app_level_auth_status?: ToolsetAuthStatus;
}

export interface DialToolsetResource
  extends Omit<DialResource, 'display_name' | 'description' | 'intro'>, DialSnakeCaseRoleCatalogFields {
  name: string;
  display_name?: LocalizedText;
  description: LocalizedText;
  intro?: LocalizedText;
  defaults?: Record<string, unknown>;
  responses_defaults?: Record<string, unknown>;
  forward_per_request_key: boolean;
  analytics_secured?: boolean;
  auth_settings?: DialToolsetResourceAuthSettings;
  transport?: ToolsetTransport;
  allowed_tools: string[];
  provider?: string;
  vendor_website?: string;
}

// ---------------------------------------------------------------------------------------------
// 4. Flat `platform` bucket resources — flat, unversioned, `ModifiedEntity` timestamps
// ---------------------------------------------------------------------------------------------

export enum DialModelResourceType {
  Chat = 'CHAT',
  Completion = 'COMPLETION',
  Embedding = 'EMBEDDING',
}

export interface DialModelResource extends CoreDeploymentResource {
  type?: DialModelResourceType;
  webSearchAffinity?: boolean;
  tokenizerModel?: string;
  limits?: DialModelLimit;
  pricing?: DialModelPricing;
  upstreams?: DialModelEndpoint[];
  embeddingDimensions?: number;
  endpoint?: string;
  responsesEndpoint?: string;
  interceptors?: string[];
  provider?: string;
  /** `YYYY-MM-DD`, informational; Core neither validates nor enforces it. */
  deprecationDate?: string;
  /** `YYYY-MM-DD`, informational; Core neither validates nor enforces it. */
  endOfService?: string;
}

/**
 * A router resource (`routers/platform/{name}`) as returned by Core. Flat and unversioned like
 * `DialModelResource`; Core's `Router` extends the same `Deployment` base, so the display, feature, role
 * and catalog fields match. It deliberately has no `upstreams`, `limits`, `pricing`, `interceptors`,
 * `endpoint` or `responsesEndpoint`: Core rejects each on a router.
 */
export interface DialRouterResource extends CoreDeploymentResource {
  mode?: RouterMode;
  decision?: RouterDecision;
  applicationTypeSchemaId?: string;
  applicationProperties?: Record<string, unknown>;
  editorUrl?: string;
  /** Delegated links only: Core rejects any other entry on a router. */
  resourceDependencies?: ResourceDependency[];
}

/**
 * An interceptor resource (`interceptors/platform/{name}`) as returned by Core. Flat and unversioned
 * like `DialModelResource`, and — unlike an app runner's raw-JSON schema resource — a real
 * `Interceptor extends Deployment` entity that Core validates server-side, so this surface adds no
 * client-side meta-schema layer. Scoped to the fields the Properties/Configuration tabs use; fields
 * meaningful for a routing deployment but not for an interceptor (e.g. `maxRetryAttempts`) are left off.
 */
export interface DialInterceptorResource extends NamedCoreResource {
  displayName?: LocalizedText;
  description?: LocalizedText;
  iconUrl?: string;
  endpoint?: string | null;
  responsesEndpoint?: string;
  interfaces?: Record<string, DialResourceInterface>;
  overrideName?: string;
  forwardAuthToken?: boolean;
  analyticsSecured?: boolean;
  descriptionKeywords?: string[];
  features?: DialResourceFeatures;
  defaults?: Record<string, unknown>;
  baseUrl?: string;
  catalogSchemaId?: string;
  catalogProperties?: Record<string, unknown>;
  defaultHeaders?: Record<string, string>;
}

/**
 * A route resource (`routes/platform/{name}`) as returned by Core. Flat and unversioned like
 * `DialModelResource`/`DialInterceptorResource`, and — unlike an interceptor — `Route extends
 * RoleBasedEntity` directly rather than `Deployment`, so it has no `displayName`/`description`/
 * `iconUrl`/`endpoint`/`features`. `userRoles` (`RoleBasedEntity`'s own field — membership only, no
 * per-role limits) is the one field this surface does expose from that base class, via its Roles
 * tab (`AssetRoles`); full role-limit editing remains out of scope, same as every other Core-direct
 * asset surface.
 */
export interface DialRouteResource extends NamedCoreResource {
  userRoles?: string[];
  paths?: string[];
  methods?: string[];
  rewritePath?: boolean;
  response?: RouteResponse;
  upstreams?: DialModelEndpoint[];
  maxRetryAttempts?: number;
  order?: number;
  attachmentPaths?: AttachmentPaths;
}

/**
 * A policy resource (`policies/platform/[{costObject}/]{name}`) as returned by Core: global at the root,
 * project-scoped inside the folder of its cost object. Like `DialRouteResource` it has no
 * `displayName`/`description`, so the merge graft supplies only `name` and `_metadata`.
 */
export interface DialPolicyResource extends DialPolicy, NamedCoreResource {}

/** A policy assignment resource (`policy_assignments/platform/{costObject}/{id}`) as returned by Core. */
export interface DialPolicyAssignmentResource extends DialPolicyAssignment, NamedCoreResource {}

/** A package resource (`packages/platform/{name}`) as returned by Core. */
export interface DialPackageResource extends DialPackage, NamedCoreResource {}

/**
 * A role resource (`roles/platform/{name}`) as returned by Core. Flat and unversioned like
 * `DialModelResource`/`DialInterceptorResource`/`DialRouteResource`. `Role` is a plain class — it
 * extends neither `RoleBasedEntity` (no `userRoles`) nor `Deployment` (no `displayName`/
 * `description`) — so this model carries only `limits`/`costLimit`/`share`. `grantedKeys` is
 * deliberately absent: it has no field on Core's `Role` class at all, since the real relationship is
 * inverted (`Key.roles`/`Key.role`) — granting/revoking a key is out of scope here, deferred until
 * Keys itself has an asset surface to write through.
 *
 * `limits`/`costLimit` values stay plain numbers (`DialCoreRoleLimits`) — `mergeRoleResource` drops
 * any token too large for `Number.isSafeInteger` rather than converting it to a string; see that
 * function's doc comment for why. `share` keeps Core's own snake_case `ShareResourceLimit` shape
 * (`DialCoreRoleShare`), distinct from the admin-backend's camelCase `DialRoleShare`.
 */
export interface DialRoleResource extends NamedCoreResource {
  limits?: Record<string, DialCoreRoleLimits>;
  costLimit?: DialCoreRoleLimits;
  share?: Record<string, DialCoreRoleShare>;
}

/**
 * Core-direct representation of a `Key` resource (`ResourceTypes.PROJECT_KEY`). Stored in the flat
 * `platform` bucket. The `key` field is write-only in Core (`@JsonProperty(WRITE_ONLY)`) and is
 * never present on reads — it is only passed on create and rotation writes.
 *
 * The `roles` field lists the role names this key GRANTS to its bearer, which is the inverse of
 * the `userRoles` pattern on other entity types.
 */
/**
 * The one budget that pays a key's calls. `policy` is the path of the bound policy under `policies/platform/`
 * and `costObject` the cost object the key's calls are charged to. Core derives the key's assignment from it.
 */
export interface KeyBudget {
  policy: string;
  costObject: string;
}

export interface DialKeyResource extends CoreResource {
  /**
   * Client-only create-flow identity — Core's `Key` declares no `name` field, so this only ever
   * holds what the create form seeds (the resource path is built from it); a merged read's
   * identity lives in `_metadata`. Stripped from every write payload alongside `_metadata`.
   */
  name?: string;
  key?: string;
  project?: string;
  owner?: string;
  secured?: boolean;
  roles?: string[];
  allowedIpAddressRanges?: string[];
  budget?: KeyBudget;
}

/**
 * A translator resource (`translators/platform/{name}`) as returned by Core. Flat and unversioned
 * like `DialModelResource`/`DialInterceptorResource`/`DialRouteResource`, and — unlike any of
 * those — a plain POJO on Core (`Translator` extends neither `Deployment` nor `RoleBasedEntity`), so
 * it has no `displayName`/`description`/`endpoint`/`features`/`userRoles`. `in`/`out` reuse the same
 * `DeploymentInterfaceType` enum `interfaces` fields elsewhere already key by — Core's `InterfaceType`
 * and this enum carry the same four values.
 */
export interface DialTranslatorResource extends CoreResource {
  /**
   * Client-only create-flow identity — Core's `Translator` declares no `name` field, so this only
   * ever holds what the create form seeds; a merged read's identity lives in `_metadata`.
   */
  name?: string;
  in?: DeploymentInterfaceType;
  out?: DeploymentInterfaceType;
  baseUrl?: string;
}

/**
 * A plugin resource (`plugins/platform/{name}`) as returned by Core. Flat, unversioned and a plain POJO
 * like `DialTranslatorResource`: only `pluginId` (the provider serving the instance) and `settings`
 * (free-form, read by that code alone) are accepted, and any other field fails the write.
 */
export interface DialPluginResource extends CoreResource {
  /** Client-only create-flow identity — Core's `Plugin` declares no `name` field; a merged read keeps it in `_metadata`. */
  name?: string;
  pluginId?: string;
  settings?: Record<string, unknown>;
}

/**
 * A catalog schema resource (`catalog_schemas/platform/{encodeURIComponent($id)}`) as returned by
 * Core. The body is stored verbatim and only the `$id` is validated — unique at create, immutable
 * afterwards — so `validateCatalogSchema` enforces every other meta-schema constraint.
 *
 * `properties`/`required` are the schema's own JSON-Schema keywords; a property's `dial:file` and
 * `dial:meta` hints stay inside the body rather than becoming typed fields here.
 */
export interface DialCatalogSchemaResource extends CoreResource {
  $id?: string;
  ['dial:catalogEntityType']?: CatalogEntityType;
  ['dial:catalogDisplayName']?: string;
  ['dial:defaultLocale']?: string;
  properties?: JSONSchema7['properties'];
  required?: string[];
  /**
   * Client-only create-flow identity — the percent-encoded `$id` Core stores the schema under. A
   * merged read never sets it flat: its identity lives in `_metadata`, with `$id` carrying the
   * decoded form.
   */
  name?: string;
}

/**
 * App-runner (`schemas/platform/{name}`) as returned by Core, in the same `dial:`-prefixed shape the
 * admin-BE-backed `DialApplicationScheme` uses — so the runner editors are shared between the two
 * surfaces. `applications` is excluded because that association exists only in the admin BE's
 * database, and routes are narrowed to `DialAppRoute` since this surface edits attachment paths and
 * permissions.
 */
export interface DialAppRunnerResource extends Omit<
  DialApplicationScheme,
  'applications' | 'dial:applicationTypeRoutes'
> {
  /**
   * Client-only create-flow identity — the resource name Core stores the schema under (the
   * percent-encoded `$id`). A merged read never sets it flat: its identity lives in `_metadata`,
   * with `$id` carrying the decoded form.
   */
  name?: string;
  _metadata?: CoreResourceEntityMetadata;
  ['dial:applicationTypeRoutes']?: CoreAppRunnerRoutes;
}

/**
 * A platform-bucket application resource (`applications/platform/{name}`), as returned by Core.
 * Core reuses the same `Application` entity class for both the `public` and `platform` buckets — the
 * bucket segment alone distinguishes them — so this carries the same snake_case content fields as
 * `DialApplicationResource`, minus `created_at`/`updated_at` (in favor of `ModifiedEntity`'s
 * `createdAt`/`updatedAt`) and `etag` — the fields the flat `platform` bucket's
 * `ConfigResourceController` reads never serve inline. Flat and unversioned like `DialKeyResource`.
 */
export interface DialPlatformApplicationResource
  extends Omit<DialApplicationResource, 'created_at' | 'updated_at' | 'etag' | '_metadata'>, CoreResource {
  name: string;
}

/**
 * A platform-bucket toolset resource (`toolsets/platform/{name}`), as returned by Core. Core reuses
 * the same `ToolSet` entity class for both the `public` and `platform` buckets — the bucket segment
 * alone distinguishes them — so this carries the same snake_case content fields as
 * `DialToolsetResource`, minus `created_at`/`updated_at` (in favor of `ModifiedEntity`'s
 * `createdAt`/`updatedAt`) and `etag` — the fields the flat `platform` bucket's
 * `ConfigResourceController` reads never serve inline. Flat and unversioned like
 * `DialPlatformApplicationResource`.
 */
export interface DialPlatformToolsetResource
  extends Omit<DialToolsetResource, 'created_at' | 'updated_at' | 'etag' | '_metadata'>, CoreResource {
  name: string;
}

/** The resource types DIAL Core keeps in its flat `platform` bucket — see `isFlatPlatformView`. */
export type PlatformAsset =
  | DialModelResource
  | DialAppRunnerResource
  | DialCatalogSchemaResource
  | DialInterceptorResource
  | DialTranslatorResource
  | DialPluginResource
  | DialRouterResource
  | DialRouteResource
  | DialRoleResource
  | DialKeyResource
  | DialPlatformApplicationResource
  | DialPlatformToolsetResource;

// ---------------------------------------------------------------------------------------------
// 5. Complex resources — skills and projects (folder bundles with a manifest)
// ---------------------------------------------------------------------------------------------

/**
 * A complex resource's (skill's or project's) folder metadata. `name`/`folderId` are derived from `path`
 * alone (Core exposes no separate display name — see `ComplexResourceCoreApi.getResourceMetadata`'s doc
 * comment); `description`/`version` live only in the manifest's frontmatter and are deliberately left
 * unpopulated here — the views fetch and parse the manifest independently rather than populating them on
 * this model, since every other consumer (the list, the folder tree) never needs the manifest's content
 * and shouldn't pay for fetching it. `files` lists the bundle's contents, read separately via
 * `ComplexResourceCoreApi.getResourceFiles` (Core's metadata endpoint reports no per-file size).
 */
export interface DialComplexResource {
  name: string;
  description?: string;
  version?: string;
  path: string;
  /** The containing folder's path, e.g. `public/` for a resource at `public/my-skill` — enables Move. */
  folderId: string;
  etag?: string;
  files: DialComplexResourceFile[];
  /**
   * Author/created/updated from the resource's own metadata node (see
   * `ComplexResourceCoreApi.getResourceMetadata`) — the read's only grafted fields, so its `_metadata`
   * is the timestamp/author subset of the shared shape. `name`/`folderId` stay flat: they are derived from
   * the requested path itself, not grafted from a second response, and the tree rows share this model's
   * flat identity. Present when read via the Assets surface — Publications' properties views don't show
   * these.
   */
  _metadata?: Pick<CoreResourceEntityMetadata, 'author' | 'createdAt' | 'updatedAt'>;
}

export interface DialComplexResourceFile {
  name: string;
  /** Uncompressed size in bytes; only Projects fill it (from the archive), as Core's listing reports none. */
  size?: number;
}

export type DialSkillResource = DialComplexResource;
export type DialSkillFile = DialComplexResourceFile;
export type DialProjectResource = DialComplexResource;
export type DialProjectFile = DialComplexResourceFile;

// ---------------------------------------------------------------------------------------------
// 6. Toolset authentication
// ---------------------------------------------------------------------------------------------

export interface DialToolsetResourceAuthSettings {
  authentication_type?: ToolsetAuthType;
  global_auth_status?: ToolsetAuthStatus;
  user_level_auth_status?: ToolsetAuthStatus;
  api_key_header?: string;
  client_id?: string;
  client_secret?: string;
  /** Read-only: Core returns the stored secret's trailing characters here and never `client_secret`. */
  client_secret_hint?: string;
  redirect_uri?: string;
  /** Where Core reads OAuth metadata from. External services only: Core rejects it for toolsets. A blank value clears the stored one; an omitted one keeps it. */
  discovery_url?: string;
  /** Read-only: true when Core registered the client itself. Core ignores it on write. */
  dynamically_registered?: boolean;
  authorization_endpoint?: string;
  code_challenge?: string;
  code_verifier?: string;
  /** A blank value removes PKCE on update ("None"); an omitted one keeps the stored method. */
  code_challenge_method?: ToolsetCodeChallengeMethod | '';
  token_endpoint?: string;
  token_endpoint_auth_method?: TokenEndpointAuthMethod;
  /** RFC 8707 resource indicator. A blank value tells Core to clear it; an omitted one keeps the stored value. */
  resource?: string;
  scopes_supported?: string[];
}

export enum TokenEndpointAuthMethod {
  CLIENT_SECRET_POST = 'client_secret_post',
  CLIENT_SECRET_BASIC = 'client_secret_basic',
  CLIENT_SECRET_NONE = 'none',
}

export enum ToolsetCodeChallengeMethod {
  S256 = 'S256',
  PLAIN = 'PLAIN',
}

export enum ToolsetAuthCredentialLevel {
  GLOBAL = 'GLOBAL',
  USER = 'USER',
  APP = 'APP',
}

export enum ExternalServiceCredentialLevel {
  APPLICATION = 'APPLICATION',
  USER = 'USER',
}

export enum ToolsetAuthStatus {
  SIGNED_OUT = 'SIGNED_OUT',
  SIGNED_IN = 'SIGNED_IN',
  FAILED = 'FAILED',
}

export enum ToolsetAuthType {
  NONE = 'NONE',
  API_KEY = 'API_KEY',
  OAUTH = 'OAUTH',
  DIAL_NATIVE = 'DIAL_NATIVE',
}
