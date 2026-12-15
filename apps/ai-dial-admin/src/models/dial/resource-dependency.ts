import type { components } from '@epam/ai-dial-typescript-sdk';

export enum ResourceAccess {
  Read = 'READ',
  Write = 'WRITE',
}

/**
 * Core's access right as the SDK types it (`READ`, `WRITE`, `SHARE`); the SDK exports no named type for it. Approved
 * resources carry Core's values as is, so a right the `ResourceAccess` enum has no member for still reaches the UI.
 */
export type ResourceAccessType = components['schemas']['ResourceAccessType'];

export interface ResourceDependencyTarget {
  url: string;
}

export interface ResourceDependency {
  kind: string;
  link_id: string;
  target: ResourceDependencyTarget;
  access: ResourceAccess[];
  required?: boolean;
  /** A delegated link (Core: a grant by the holder's own authority), not a request. Absent on a request. */
  delegate?: boolean;
}

export interface ApprovedResource {
  path: string;
  access: ResourceAccessType[];
}

/**
 * Core's admin-consent read. `consented` is "live right now"; `stale` marks a record that no longer
 * matches the saved declaration. Provenance and `grantedResources` are present whenever a record exists.
 */
export interface AdminConsentStatus {
  consented: boolean;
  stale?: boolean;
  grantedBy?: string;
  grantedAt?: number;
  grantedResources?: ApprovedResource[];
}

/** The deployment kinds a delegated link can target; `Alias` covers platform and stored (public) aliases. */
export enum LinkTargetType {
  Model = 'model',
  Application = 'application',
  Router = 'router',
  Alias = 'alias',
}

export interface LinkTargetOption {
  name: string;
  /** A stored alias (`aliases/public/<name>`); absent for every platform deployment. */
  isPublic?: boolean;
}

/** The names a delegated link's target picker offers, by type; a type that could not be read is listed in `unavailable`. */
export interface LinkTargetOptions {
  options: Record<LinkTargetType, LinkTargetOption[]>;
  unavailable: LinkTargetType[];
}
