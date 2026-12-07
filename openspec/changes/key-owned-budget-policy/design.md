# Design

## Context

See proposal.md for motivation and the spec delta for behavior. Facts that shape the approach:

- Core binds a key to a **policy** (`budget: { policy, costObject }`) and derives the key's instance
  `<costObject>/key:<name>` itself. `checkBinding` demands a `cost` budget with no `subject`, and a project policy in
  the binding's cost object folder. It does not run Core's priority-tie check, and a key-owned policy has no
  assignments, so a key write or its policy write never answers 409 for a tie. `copyCounters` is refused (400) when
  `per` contains `object`.
- A Policy Assignment already writes a policy and an assignment from one entity (`server/policies/assignment-pair.ts`,
  `utils/policies/pair.ts`), with the policy fields rendered by `LimitRows`, `DeploymentsChoice` and `Sharing`.
- `CreateKeyModal` is a stepped popup with a locked reveal step and `View.tsx` publishes Save validity through
  `SaveValidationContext`; both stay.
- `toKeyPayload` already passes `budget` through, so rotate and the JSON editor round-trip it.

## Goals / Non-Goals

**Goals:** one key = one policy it owns; the same policy-field UI and pair logic as Policy Assignments, no invented
second shape; no orphaned policy after a failed write or a delete.

**Non-Goals:** see proposal.md. Also: no Core change, no client-side check that a policy is bindable (Core answers 422).

## Decisions

### D1. The key's policy path is `<costObject>/<keyName>-key`; `budget.policy` is the source of truth afterwards

`getKeyPolicyPath(name, costObject)` is the single place the name is built, and only Create (and Duplicate, and a
cost-object move) uses it. Once a key exists, edit, delete and switch-off act on the policy `budget.policy` names,
with no ownership check: new keys always have `<costObject>/<name>-key`, and keys created by #5763 are migrated to
that shape separately. The trade-off is accepted: until that migration runs, editing or deleting such a key acts on
the assignment policy it points at.

*Alternatives:* gate edit and delete on `budget.policy === getKeyPolicyPath(...)` and show other keys read-only —
safe for unmigrated keys, but extra UI state for a transitional case; a `key:` prefix — collision-proof against
assignments but less readable.

### D2. Create is two plain writes with rollback, in a server module

`server/keys/key-policy.ts` (beside `assignment-pair.ts`) exports `createKeyWithPolicy`, `updateKeyWithPolicy`,
`removeKeyWithPolicy`, `getKeyPolicy`. Create: check the path is free (`api.getContent` is null; Core's PUT would
overwrite silently) and answer a dedicated "policy exists" error otherwise, PUT policy with `DEFAULT_PRIORITY`, PUT key, DELETE policy if the key PUT failed — the same
rollback `createAssignmentPair` has, minus the 409 retry and `getCostObjectPriorities` (no tie exists for keys).
Without a budget the key is a plain PUT.

### D3. Update order: policy, then key; cost object change is a move

Save writes the policy (with its ETag, stored priority) when its fields changed, then the key when `budget` changed.
A cost object change cannot edit in place (the folder is the cost object), so it creates the new policy, PUTs the
key, then deletes the old one, as `movePair` does. A failed key PUT after a move deletes the new policy; the old one
is still bound. Switching the policy off writes the key without `budget` first, then deletes the policy.

### D4. Shared policy fields, a `PolicyDraft` subset

`PolicyAssignmentEntity` gains a base `PolicyDraft` (`costObject`, `limits`, `deployments`, `sharing`; `kind` and
`quantity` are fixed for a key). `toPolicyPayload`, `getPolicyFields` and `hasPolicyChanged` take `PolicyDraft`, so
both entities use them. The field block (cost object, limits, deployments) is extracted from the assignment
modal/tab into a shared `PolicyFields` component with props for what to show; assignments pass everything, keys pass
cost object, limits and deployments and own a single "per model" checkbox (D5). Placement follows `components.md`: it
knows policy semantics, so it sits with the policy-assignment components and is imported by the key components.

### D5. "Per model" maps to `per`; copy-counters follows it

`sharingToPer({ isPerSubject: true, isPerObject })` — subject always, `object` when ticked. The tab derives
`isCopyCountersDisabled = isPerModel` and clears the checkbox when it turns on, because Core refuses the combination.
A stored `rawPer` the checkboxes cannot express is kept untouched, and counted as per model if it contains `object`.

### D6. The control is a "Limit spending" switch

`BudgetControl` (the assignment select) is replaced by `KeyBudgetControl`: a ui-kit switch plus the fields. Mode
drives it: required → on and disabled. Validity is derived, not synced through state (`components.md` §5):
off is valid when not required; on needs a valid cost object, a path-valid `<name>-key`, valid limits and deployments.
`View.tsx` keeps publishing the `budget` field of `SaveValidationContext`.

### D7. Duplicate and delete follow ownership

Duplicate reads the source's policy (`getKeyPolicy`) and runs `createKeyWithPolicy` for the clone with the same
fields; the clone always gets its own policy. Delete, single and bulk, removes the key first, then the policy `budget.policy`
names; bulk stays fail-fast, one at a time, as `removeAssignmentPairs`. The key is read first to learn that path; if
the read fails (key missing or a transient error) only the key is deleted and its policy is left behind. This is
accepted: the same orphan already arises when a key is removed outside the console, and bulk delete has only paths.

### D8. `getKeyBudgetOptions` returns only the mode

The assignment listing is dropped; the action returns `{ mode }`, still never throwing (`off` on a failed read). The
detail page loads the key's policy with its ETag next to the key and passes both to the view.

### D9. A taken policy name is reported, not overwritten

When `<costObject>/<name>-key` exists, `createKeyWithPolicy` returns a failed `ServerActionResponse` carrying a
dedicated message (`KeysI18nKey`-style text resolved on the client, or a plain header/message like the other
failures) and writes nothing. The modal shows it through the error notification and stays on the Budget step, so the
user can pick another cost object or change the key name.

## Risks / Trade-offs

- **A policy left behind** when a rollback delete fails → logged, harmless: an unreferenced policy pays nothing (as in
  assignments).
- **Name clash** (`<name>-key` already a policy in the cost object, e.g. an assignment named `x-key`) → refused up
  front with a message (D2, D9).
- **An unmigrated key points at an assignment's policy** → editing or deleting the key acts on it (D1); do not ship
  before the migration, or ship them together.
- **The key and policy are two records**; a crash between the writes leaves the policy unbound → same window as the
  assignment pair; accepted.
- **Editing limits changes the live instance** of the key at once → expected; the tab text says so.
- **A key that is deleted through the JSON editor or the API leaves its policy** → out of scope; harmless.
- **Rolling upgrade**: unchanged from #5763, rollout order.

## Migration Plan

No data migration here. Keys created by #5763 point at an assignment's policy and keep working; the separate
migration moves them to `<costObject>/<name>-key` policies and should land with or before this change. Rollback is a revert: policies written by this change are valid ordinary
policies and keys keep their `budget`.
