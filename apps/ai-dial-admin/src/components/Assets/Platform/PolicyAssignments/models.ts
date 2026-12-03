import { PolicyKind, PolicyQuantity, PolicySubjectRule } from '@/src/models/dial/policy';
import { CoreResourceEntityMetadata } from '@/src/models/dial/resource';
import {
  DeploymentsMode,
  LimitWindow,
  SubjectKind,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';

export interface LimitRow {
  window: LimitWindow;
  amount?: number;
}

/** One value the user added: `source` is the claim, `value` one of its targets. */
export interface SubjectTag {
  source: string;
  value: string;
}

export interface SubjectDraft {
  kind: SubjectKind;
  tags: SubjectTag[];
  /** Set only for `SubjectKind.Foreign`: stored rules the control cannot express, kept untouched. */
  rules?: PolicySubjectRule[];
}

export interface DeploymentsDraft {
  mode: DeploymentsMode;
  names: string[];
  /** Set only for `DeploymentsMode.Package`: the package's name, without the `@`. */
  packageName?: string;
  /** Set only for `DeploymentsMode.Unsupported`: the stored `object`, written back untouched. */
  rawObject?: string | string[];
}

export interface SharingDraft {
  isPerSubject: boolean;
  isPerObject: boolean;
  /** Set only when the stored `per` has an entry the checkboxes cannot express: written back untouched. */
  rawPer?: string[];
}

/** What the console shows for one assignment; the Core policy and assignment behind it are not visible. */
export interface PolicyAssignmentEntity {
  name: string;
  costObject: string;
  quantity: PolicyQuantity;
  kind: PolicyKind;
  limits: LimitRow[];
  subject: SubjectDraft;
  deployments: DeploymentsDraft;
  sharing: SharingDraft;
  source?: string;
  ticket?: string;
  description?: string;
  expiresAt?: string;
  /** The stored policy is not this assignment's own, so budget fields are shown but not edited. */
  isPolicyShared?: boolean;
  /** Author and dates of the assignment record, for the info header; never written back. */
  _metadata?: CoreResourceEntityMetadata;
}

export interface PolicyAssignmentEtags {
  policy?: string;
  assignment?: string;
}

export interface PolicyAssignmentWithEtags {
  entity: PolicyAssignmentEntity;
  etags: PolicyAssignmentEtags;
}
