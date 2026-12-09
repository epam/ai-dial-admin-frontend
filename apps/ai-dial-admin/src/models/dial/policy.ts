import { SubjectRule } from '@/src/models/dial/subject';

export enum PolicyKind {
  BUDGET = 'budget',
  /** Only refuses and never pays: a cap has no priority and may hang on a budget through its assignment. */
  CAP = 'cap',
}

export enum PolicyQuantity {
  COST = 'cost',
  TOKENS = 'tokens',
  REQUESTS = 'requests',
}

/** Amount per calendar window; a window left unset is not limited. */
export interface PolicyAmounts {
  day?: number;
  month?: number;
}

/** What a budget counter is shared by; `per` is a set of these, and the empty set is a pool. */
export enum PolicyPerKey {
  SUBJECT = 'subject',
  OBJECT = 'object',
}

/**
 * What Core reads and writes for a policy. `object` is `"*"` or a list of deployment names.
 * Core rejects `harness`, `broker` and `packages` as not supported yet, so they are not modeled here, and `attachedTo`
 * belongs to the assignment of a cap, not to a policy. `per` is one of `[subject]`, `[]`, `[object]` and
 * `[subject, object]`, in that order. A cap carries no `priority`.
 */
export interface DialPolicy {
  priority?: number;
  kind?: PolicyKind;
  quantity?: PolicyQuantity;
  object?: string | string[];
  per?: string[];
  cost?: PolicyAmounts;
  subject?: SubjectRule[];
  costObject?: string;
}

/** One grant of a policy: who it reaches and in which cost object. */
export interface DialPolicyAssignment {
  /** Path of the policy under `policies`. */
  policy?: string;
  subject?: SubjectRule[];
  costObject?: string;
  /** Cap only: the id of the budget it hangs on, `<costObject>/<name>`; Core refuses it on a budget's assignment. */
  attachedTo?: string;
  source?: string;
  ticket?: string;
  /** ISO-8601 date-time with an offset. */
  expiresAt?: string;
  description?: string;
}
