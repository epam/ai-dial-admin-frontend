import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { KeyBudget } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';

/** What the key screens need to render the budget: the spending mode decides whether one is required. */
export interface KeyBudgetOptions {
  mode: SpendingLimitMode;
}

/**
 * The budget policy of a key, as the console edits it. A key is its own subject and Core accepts one kind and
 * quantity, so only the cost object, limits, deployments and the "per model" sharing choice are held.
 */
export type KeyPolicyDraft = PolicyDraft;

/** A key's stored policy, with the ETag its next write has to carry. */
export interface KeyPolicy {
  draft: KeyPolicyDraft;
  etag?: string;
}

/** What a key save needs to know about the budget besides the key: where it started and where it is going. */
export interface KeyBudgetUpdate {
  originalBudget?: KeyBudget;
  /** Null when the policy the key names could not be read. */
  originalPolicy?: KeyPolicy | null;
  /** Undefined switches the budget off. */
  draft?: KeyPolicyDraft;
  /** Whether anything but the policy changed on the key; a policy-only edit leaves the key alone. */
  isKeyChanged: boolean;
}
