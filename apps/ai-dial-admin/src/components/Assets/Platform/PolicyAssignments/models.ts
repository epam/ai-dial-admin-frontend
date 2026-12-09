import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { CoreResourceEntityMetadata } from '@/src/models/dial/resource';
import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';

export interface LimitRow {
  window: LimitWindow;
  amount?: number;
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

/**
 * The fields of a budget policy the console edits, shared by a Policy Assignment and a key's own policy. `kind` and
 * `quantity` are left out by a caller that has only the one value Core accepts: the payload then defaults them.
 */
export interface PolicyDraft {
  costObject: string;
  limits: LimitRow[];
  deployments: DeploymentsDraft;
  sharing: SharingDraft;
  kind?: PolicyKind;
  quantity?: PolicyQuantity;
  /** The stored priority, carried untouched by the form; only the JSON editor changes it. Unset when not read. */
  priority?: number;
}

/** What the console shows for one assignment; the Core policy and assignment behind it are not visible. */
export interface PolicyAssignmentEntity extends PolicyDraft {
  name: string;
  quantity: PolicyQuantity;
  kind: PolicyKind;
  subject: SubjectDraft;
  source?: string;
  ticket?: string;
  description?: string;
  expiresAt?: string;
  /** Cap only: the name of the budget it hangs on, in the cap's own cost object. Fixed once the cap is created. */
  attachedTo?: string;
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
