# Proposal

## Why

PR #5763 (archived as `platform-key-budget-binding`) modelled a key's budget as "pick an existing Policy Assignment":
the key's `budget.policy` is the path of an assignment's policy. That is not how Core models it. A key's budget is a
pointer to a **Policy**; Core derives the key's own budget instance (`<costObject>/key:<name>`, subject = the key
alone) and never needs an assignment. So a key can only borrow the limits of someone else's assignment, the console
cannot define them, and editing that assignment silently changes every key bound to it while deleting it withdraws
the key's budget (403 `no_budget`). The create popup and the Budget tab are missing the policy fields entirely.

## What Changes

- **Create popup: the Budget step defines a policy instead of selecting an assignment.** It holds the policy
  fields only — cost object, limits, deployments, and a "per model" checkbox. Create writes the policy first, then
  the key with `budget: { policy, costObject }`. A failed key write removes the policy again.
- **A new key `<name>` gets its own policy `<costObject>/<name>-key`.** If that policy already exists, Create does
  not overwrite it: it stops and tells the user the policy exists.
- **Budget is optional or required by spending mode**, as before, but the control becomes a "Limit spending" switch:
  off writes the key without `budget`; in `shadow`/`enforce` it is on and locked.
- **Key details: the Budget tab owns the policy fields.** Save updates the policy when its fields changed, then the
  key when `budget` changed. Changing the cost object moves the policy to the new folder, as a Policy Assignment
  does. The "Keep this period's spend" checkbox stays, and is disabled while "per model" is on (Core answers 400
  for `per` with `object`).
- **Delete removes the key's policy** (the one `budget.policy` names), single and bulk.
- **Duplicate gives the clone its own policy**, copied from the source's policy fields, instead of sharing it.
- Policy fields UI (limits, deployments) is extracted into a shared piece used by both Policy Assignments and keys.
- Subject, source, ticket, description and expiry are assignment-only and are not offered for keys.
- **BREAKING (UI):** the select of assignments on a key is removed. Keys already bound to an assignment's policy
  are migrated separately to `<costObject>/<name>-key` policies; the tab treats every key's `budget.policy` as its own.

### Non-goals

- The migration of existing keys to own policies.
- Priority handling: Core does not check ties for key instances, so the policy takes `DEFAULT_PRIORITY` and no
  409 retry is built.
- Exposing `per subject`, `kind`, `quantity` or subject rules for keys.
- Config transfer of keys, the legacy `/keys` surface, rotate changes (rotate round-trips `budget`).
- A guard against deleting a policy that other records reference beyond the key's own path check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-keys`: the Budget step, Budget tab, duplicate, delete and payload requirements change from
  "select an assignment" to "own policy with its fields".

## Impact

- **Code**: `components/Assets/Platform/Keys/` (`CreateKeyModal`, `KeyBudget`, `BudgetControl` replaced,
  `DuplicatePlatformKeyModal`, `View`), `components/Assets/Platform/PolicyAssignments/` (policy fields extracted),
  `app/[lang]/platform-keys/actions.ts` (create, update, delete, duplicate, policy read), new
  `server/keys/key-policy.ts`, `utils/policies/pair.ts` (policy-draft subset), `utils/keys/budget.ts`,
  `models/dial/key-budget.ts`, `locales/en.ts`, `constants/i18n.ts`.
- **Reads/writes**: Core `policies` records and `keys`; `spendingLimits.mode`. The assignment listing used by
  `getKeyBudgetOptions` goes away. No new Core endpoint.
- **Specs**: `openspec/specs/platform-keys/spec.md`; the archived `platform-key-budget-binding` stays as history.
- **Core compatibility**: unchanged, needs Core with key budgets (#2416).
