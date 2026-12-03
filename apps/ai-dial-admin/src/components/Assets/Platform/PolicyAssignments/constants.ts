import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';

export enum PolicyCreateStep {
  Properties = 'properties',
  Deployments = 'deployments',
}

export enum LimitWindow {
  Month = 'month',
  Day = 'day',
}

export enum SubjectKind {
  Everyone = 'everyone',
  Specified = 'specified',
  Foreign = 'foreign',
}

export enum ClaimType {
  Email = 'email',
  Role = 'role',
  Custom = 'custom',
}

export enum DeploymentsMode {
  All = 'all',
  Specific = 'specific',
  Package = 'package',
  /** A stored `object` the control cannot express (packages mixed with names, several packages); kept as stored. */
  Unsupported = 'unsupported',
}

/** One limit per person, as before sharing was a choice. */
export const DEFAULT_SHARING: SharingDraft = { isPerSubject: true, isPerObject: false };

/** The windows Core accepts, in display order; the Limit control is derived from this list. */
export const LIMIT_WINDOWS: LimitWindow[] = [LimitWindow.Month, LimitWindow.Day];

/** The only values Core accepts for a budget today; the enums stay complete in the model. */
export const QUANTITY_OPTIONS: PolicyQuantity[] = [PolicyQuantity.COST];
export const KIND_OPTIONS: PolicyKind[] = [PolicyKind.BUDGET];

/** Subject rule sources Core resolves itself. */
export const SUBJECT_SOURCE_EVERYONE = 'sub';
export const SUBJECT_SOURCE_EMAIL = 'email';
export const SUBJECT_SOURCE_ROLES = 'roles';

export const CLAIM_TYPES: ClaimType[] = [ClaimType.Email, ClaimType.Role, ClaimType.Custom];

/** A new policy's priority when the cost object holds no budget yet, and the gap left between priorities. */
export const DEFAULT_PRIORITY = 10;
export const PRIORITY_STEP = 10;

export const DEPLOYMENTS_GRID_HEIGHT = 475;
