import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';

export const RESOURCE_DEPENDENCY_KIND = 'dial.resourceLink';

// Mirrors Core's `ResourceDependencyValidator`; Core stays authoritative and answers 400 on Save.
export const MAX_DECLARED_DEPENDENCIES = 100;

export const CURRENT_USER_PLACEHOLDER = '{current-user}';

export const DECLARABLE_TYPE_ROOTS = [
  'files',
  'prompts',
  'conversations',
  'applications',
  'toolsets',
  'skills',
  'projects',
];

// Core rejects Write on these types: they are only ever read as dependencies.
export const WRITE_FORBIDDEN_TYPE_ROOTS = ['applications', 'toolsets'];

export const PERSONAL_TARGET_FORM = `{type}/${CURRENT_USER_PLACEHOLDER}/…`;

export const COPY_LINK_ID_SUFFIX = '_copy';

export const PERSONAL_PATH_EXAMPLE = `skills/${CURRENT_USER_PLACEHOLDER}/`;

export const SHARED_PATH_EXAMPLE = 'files/public/folder/';

export const LINK_PLATFORM_BUCKET = 'platform';

export const LINK_PUBLIC_BUCKET = 'public';

export const LINK_URL_SEGMENT_COUNT = 3;

/** The star: one entry standing for everything the calling user can reach (Core: `target.url` is `*`). */
export const STAR_TARGET = '*';

export const DEFAULT_STAR_LINK_ID = 'all';

/** What a created application declares: the star, optional (an application that works without user data stays usable). */
export const DEFAULT_STAR_DEPENDENCY: ResourceDependency = {
  kind: RESOURCE_DEPENDENCY_KIND,
  link_id: DEFAULT_STAR_LINK_ID,
  target: { url: STAR_TARGET },
  access: [ResourceAccess.Read, ResourceAccess.Write],
  required: false,
};
