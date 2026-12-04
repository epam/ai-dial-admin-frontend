import { ResourceType } from '@/src/types/resource-type';
import { RESOURCE_TYPE_PREFIX } from '@/src/constants/publications-core';

/** Resource types with a `__version`-suffixed name and a metadata+content split. Files, skills, projects, models, app runners, interceptors, roles, routes, project keys, prompts and conversations are versionless. */
export type VersionedResourceType = Exclude<
  ResourceType,
  | ResourceType.FILE
  | ResourceType.SKILL
  | ResourceType.PROJECT
  | ResourceType.MODEL
  | ResourceType.APP_TYPE_SCHEMA
  | ResourceType.CATALOG_SCHEMA
  | ResourceType.INTERCEPTOR
  | ResourceType.TRANSLATOR
  | ResourceType.PLUGIN
  | ResourceType.ROUTER
  | ResourceType.ROLE
  | ResourceType.ROUTE
  | ResourceType.PROJECT_KEY
  | ResourceType.POLICY
  | ResourceType.POLICY_ASSIGNMENT
  | ResourceType.PACKAGE
  | ResourceType.ALIAS
  | ResourceType.CONVERSATION
  | ResourceType.PROMPT
>;

export const VERSIONED_RESOURCE_TYPES: VersionedResourceType[] = [ResourceType.APPLICATION, ResourceType.TOOLSET];

/**
 * Versionless resource types that nest in folders (prompt, conversation, the policy records, whose
 * one folder level is the cost object, and aliases, whose one level is the bucket). Their paths parse with folder semantics — name = last `/`
 * segment, folderId = the rest — and a `__` in the name is never split into name + version.
 */
export const FOLDER_NESTED_VERSIONLESS_TYPES: ReadonlySet<ResourceType> = new Set([
  ResourceType.CONVERSATION,
  ResourceType.PROMPT,
  ResourceType.POLICY,
  ResourceType.POLICY_ASSIGNMENT,
  ResourceType.ALIAS,
]);

/**
 * Resource types served by Core's `ResourceController`, whose content GET sets an `ETag` response
 * header — unlike `ConfigResourceController`-served types (models, app runners, interceptors, …)
 * whose etag must be read from the metadata node instead. Orthogonal to versioning: prompts and
 * conversations are versionless but still `ResourceController`-served.
 */
export const RESOURCE_CONTROLLER_TYPES: ReadonlySet<ResourceType> = new Set([
  ResourceType.APPLICATION,
  ResourceType.TOOLSET,
  ResourceType.CONVERSATION,
  ResourceType.PROMPT,
]);

/**
 * `v1/{prefix}` content endpoint per resource type (mirrors the backend's per-type Core clients).
 * `SKILL`'s and `PROJECT`'s entries are unreachable in practice: a skill (or project) has no `/v1/skills` JSON endpoint (Core
 * serves it via `/v2/skills`, multipart/ZIP) and is never enriched through `AssetApi` — publications
 * resolve it through the dedicated `SkillsCoreApi.getSkillMetadata` instead (see
 * `enrichSkillResource`). Present only so this `Record<ResourceType, string>` stays total.
 */
export const CORE_RESOURCE_URL: Record<ResourceType, string> = {
  [ResourceType.APPLICATION]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.APPLICATION]}`,
  [ResourceType.TOOLSET]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.TOOLSET]}`,
  [ResourceType.CONVERSATION]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.CONVERSATION]}`,
  [ResourceType.PROMPT]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.PROMPT]}`,
  [ResourceType.FILE]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.FILE]}`,
  [ResourceType.SKILL]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.SKILL]}`,
  [ResourceType.PROJECT]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.PROJECT]}`,
  [ResourceType.MODEL]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.MODEL]}`,
  [ResourceType.APP_TYPE_SCHEMA]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.APP_TYPE_SCHEMA]}`,
  [ResourceType.CATALOG_SCHEMA]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.CATALOG_SCHEMA]}`,
  [ResourceType.INTERCEPTOR]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.INTERCEPTOR]}`,
  [ResourceType.TRANSLATOR]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.TRANSLATOR]}`,
  [ResourceType.PLUGIN]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.PLUGIN]}`,
  [ResourceType.ROUTER]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.ROUTER]}`,
  [ResourceType.ROLE]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.ROLE]}`,
  [ResourceType.ROUTE]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.ROUTE]}`,
  [ResourceType.PROJECT_KEY]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.PROJECT_KEY]}`,
  [ResourceType.POLICY]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.POLICY]}`,
  [ResourceType.POLICY_ASSIGNMENT]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.POLICY_ASSIGNMENT]}`,
  [ResourceType.PACKAGE]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.PACKAGE]}`,
  [ResourceType.ALIAS]: `v1/${RESOURCE_TYPE_PREFIX[ResourceType.ALIAS]}`,
};

/** `v1/metadata/{prefix}` metadata endpoint per resource type. `SKILL`'s and `PROJECT`'s entries are unreachable — see `CORE_RESOURCE_URL`. */
export const CORE_RESOURCE_METADATA_URL: Record<ResourceType, string> = {
  [ResourceType.APPLICATION]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.APPLICATION]}`,
  [ResourceType.TOOLSET]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.TOOLSET]}`,
  [ResourceType.CONVERSATION]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.CONVERSATION]}`,
  [ResourceType.PROMPT]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.PROMPT]}`,
  [ResourceType.FILE]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.FILE]}`,
  [ResourceType.SKILL]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.SKILL]}`,
  [ResourceType.PROJECT]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.PROJECT]}`,
  [ResourceType.MODEL]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.MODEL]}`,
  [ResourceType.APP_TYPE_SCHEMA]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.APP_TYPE_SCHEMA]}`,
  [ResourceType.CATALOG_SCHEMA]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.CATALOG_SCHEMA]}`,
  [ResourceType.INTERCEPTOR]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.INTERCEPTOR]}`,
  [ResourceType.TRANSLATOR]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.TRANSLATOR]}`,
  [ResourceType.PLUGIN]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.PLUGIN]}`,
  [ResourceType.ROUTER]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.ROUTER]}`,
  [ResourceType.ROLE]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.ROLE]}`,
  [ResourceType.ROUTE]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.ROUTE]}`,
  [ResourceType.PROJECT_KEY]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.PROJECT_KEY]}`,
  [ResourceType.POLICY]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.POLICY]}`,
  [ResourceType.POLICY_ASSIGNMENT]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.POLICY_ASSIGNMENT]}`,
  [ResourceType.PACKAGE]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.PACKAGE]}`,
  [ResourceType.ALIAS]: `v1/metadata/${RESOURCE_TYPE_PREFIX[ResourceType.ALIAS]}`,
};

/** Backend default list path — only Conversation and Prompt default an omitted path (`ConversationService`/`PromptService`). */
export const DEFAULT_LIST_PATH = 'public/';

/** Resource types whose list read defaults path/limit when the caller omits them. */
export const DEFAULT_LIST_PATH_TYPES: ReadonlySet<ResourceType> = new Set([
  ResourceType.CONVERSATION,
  ResourceType.PROMPT,
]);

/**
 * Resource types stored under the single fixed `platform` bucket that their `RESOURCE_TYPE_PREFIX`
 * already includes: unversioned, and flat — except the policy records, which `PolicyController` serves
 * with one folder level (the cost object).
 */
export const PLATFORM_BUCKET_RESOURCE_TYPES: ReadonlySet<ResourceType> = new Set([
  ResourceType.MODEL,
  ResourceType.APP_TYPE_SCHEMA,
  ResourceType.CATALOG_SCHEMA,
  ResourceType.INTERCEPTOR,
  ResourceType.TRANSLATOR,
  ResourceType.PLUGIN,
  ResourceType.ROUTER,
  ResourceType.ROLE,
  ResourceType.ROUTE,
  ResourceType.PROJECT_KEY,
  ResourceType.POLICY,
  ResourceType.POLICY_ASSIGNMENT,
  ResourceType.PACKAGE,
]);

/** Backend default metadata page size for Conversation/Prompt list reads when the caller omits a limit. */
export const DEFAULT_LIST_LIMIT = 100;

/** Generic Core move op, shared across every resource type (`ResourceClient.move` on the BE). */
export const CORE_RESOURCE_MOVE_URL = 'v1/ops/resource/move';
