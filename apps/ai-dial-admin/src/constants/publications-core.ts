import { PublicationStatus } from '@/src/models/dial/publications';
import { ResourceType } from '@/src/types/resource-type';

/** DIAL Core's v2 "complex resource" content endpoint for projects; read by the project archive-size read. */
export const CORE_PROJECTS_URL = 'v2/projects';

/** Core resource URL prefixes (mirror the backend `*ClientMapper` prefixes). */
export const PUBLICATIONS_PREFIX = 'publications/';
export const APPLICATIONS_PREFIX = 'applications/';
export const CONVERSATIONS_PREFIX = 'conversations/';
export const PROMPTS_PREFIX = 'prompts/';
export const TOOLSETS_PREFIX = 'toolsets/';
export const FILES_PREFIX = 'files/';
export const SKILLS_PREFIX = 'skills/';
export const PROJECTS_PREFIX = 'projects/';
export const MODELS_PREFIX = 'models/platform/';
export const SCHEMAS_PREFIX = 'schemas/platform/';
/** Core's `catalog_schemas` type has no short URL alias, unlike `app_type_schemas` -> `schemas`. */
export const CATALOG_SCHEMAS_PREFIX = 'catalog_schemas/platform/';
export const INTERCEPTORS_PREFIX = 'interceptors/platform/';
export const TRANSLATORS_PREFIX = 'translators/platform/';
export const PLUGINS_PREFIX = 'plugins/platform/';
export const ROUTERS_PREFIX = 'routers/platform/';
export const ROLES_PREFIX = 'roles/platform/';
export const ROUTES_PREFIX = 'routes/platform/';
export const KEYS_PREFIX = 'keys/platform/';
export const POLICIES_PREFIX = 'policies/platform/';
export const POLICY_ASSIGNMENTS_PREFIX = 'policy_assignments/platform/';
export const PACKAGES_PREFIX = 'packages/platform/';
/** Aliases are dual-bucket like applications: the bucket is part of the path (`public/<name>`, `platform/<name>`). */
export const ALIASES_PREFIX = 'aliases/';

export const RESOURCE_TYPE_PREFIX: Record<ResourceType, string> = {
  [ResourceType.APPLICATION]: APPLICATIONS_PREFIX,
  [ResourceType.CONVERSATION]: CONVERSATIONS_PREFIX,
  [ResourceType.PROMPT]: PROMPTS_PREFIX,
  [ResourceType.TOOLSET]: TOOLSETS_PREFIX,
  [ResourceType.FILE]: FILES_PREFIX,
  [ResourceType.SKILL]: SKILLS_PREFIX,
  [ResourceType.PROJECT]: PROJECTS_PREFIX,
  [ResourceType.MODEL]: MODELS_PREFIX,
  [ResourceType.APP_TYPE_SCHEMA]: SCHEMAS_PREFIX,
  [ResourceType.CATALOG_SCHEMA]: CATALOG_SCHEMAS_PREFIX,
  [ResourceType.INTERCEPTOR]: INTERCEPTORS_PREFIX,
  [ResourceType.TRANSLATOR]: TRANSLATORS_PREFIX,
  [ResourceType.PLUGIN]: PLUGINS_PREFIX,
  [ResourceType.ROUTER]: ROUTERS_PREFIX,
  [ResourceType.ROLE]: ROLES_PREFIX,
  [ResourceType.ROUTE]: ROUTES_PREFIX,
  [ResourceType.PROJECT_KEY]: KEYS_PREFIX,
  [ResourceType.POLICY]: POLICIES_PREFIX,
  [ResourceType.POLICY_ASSIGNMENT]: POLICY_ASSIGNMENTS_PREFIX,
  [ResourceType.PACKAGE]: PACKAGES_PREFIX,
  [ResourceType.ALIAS]: ALIASES_PREFIX,
};

/** Hardcoded list path — the backend always lists `publications/public/`. */
export const PUBLIC_PUBLICATIONS_PATH = 'publications/public/';

/** Transient bucket folder where publication file updates are staged. */
export const PUBLICATIONS_UPDATES_FOLDER = 'publications_updates/';

/** Statuses for which `getPublication` reports the publication as not found. */
export const PUBLICATION_NOT_FOUND_STATUSES: ReadonlySet<PublicationStatus> = new Set([
  PublicationStatus.APPROVED,
  PublicationStatus.REJECTED,
]);
