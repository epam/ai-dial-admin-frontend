import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { LinkTargetType, ResourceAccess } from '@/src/models/dial/resource-dependency';

export { LinkTargetType };

export interface DependencyFormValues {
  linkId: string;
  path: string;
  access: ResourceAccess[];
  isRequired: boolean;
}

export interface ValidationIssue {
  key: ResourceDependenciesI18nKey;
  params?: Record<string, string | number>;
}

export interface DependencyFormErrors {
  linkId?: ValidationIssue;
  path?: ValidationIssue;
  access?: ValidationIssue;
}

export interface ConsentViewState {
  isApproved: boolean;
  isStale: boolean;
  hasRecord: boolean;
  isApproveVisible: boolean;
  isReApproveVisible: boolean;
  isRevokeVisible: boolean;
  isApproveDisabled: boolean;
  isSavedDefinitionNoteVisible: boolean;
  isStaleNoteVisible: boolean;
}

export enum ConsentDialogType {
  Approve = 'approve',
  Revoke = 'revoke',
}

/** What a delegated link's `target.url` resolves to, or the raw URL when it is not of Core's link form. */
export interface ParsedLinkUrl {
  type: LinkTargetType;
  name: string;
  /** A stored alias (`aliases/public/<name>`); always false for the other types. */
  isPublic: boolean;
}

export interface LinkFormValues {
  linkId: string;
  type?: LinkTargetType;
  name: string;
  isPublic: boolean;
  /** Set while editing a link whose URL is not of Core's link form; kept until the user picks a target. */
  rawUrl?: string;
}

/** One selectable row of the target grid; `key` is the bucket-qualified name from `toTargetKey`. */
export interface TargetRow {
  key: string;
  label: string;
}

export interface LinkFormErrors {
  linkId?: ValidationIssue;
  target?: ValidationIssue;
}

/** Which kind of entry of a declaration the tab is showing; a platform application can show both. */
export enum DependencyKind {
  Requests = 'requests',
  Links = 'links',
}
