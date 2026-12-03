# Proposal

## Why

DIAL Core (PR epam/ai-dial-core#2416) made every platform key (`keys/platform/<name>`) pay from exactly one budget,
named by a new `budget: { policy, costObject }` field on the key. In `spendingLimits.mode` `shadow` or `enforce`
Core answers 400 to any key write without it, so once an operator turns the mode on, the console can no longer
create a key, and cannot save, rotate or duplicate an existing one, until a budget is set. The console has no way to
set one.

## What Changes

- **Create modal gets a Budget step** between Roles and Key: Details → Roles → **Budget** → Key. The Key step stays
  the locked, informative last step. The step picks one existing Policy Assignment from a select; the cost object
  follows from the pick (see Design). It is required when the spending mode is `shadow` or `enforce`, and optional
  when `off`.
- **Key detail page gets a Budget tab** that shows and edits the binding, with the same select. Rebinding is a
  plain save. This is what lets an existing unbound key be fixed in `shadow`/`enforce`.
- **Optional "Keep this period's spend" checkbox** on the detail page's Budget tab. When checked, the save is sent
  with `?copyCounters=true`, so Core copies the current day/month role spend into the key's rows of the new budget.
  Shown only when a budget is chosen.
- **Duplicate key copies the budget** along with `project` and `roles`, so a clone is not refused in
  `shadow`/`enforce`.
- `DialKeyResource` gains `budget`; the server layer reads the spending mode and the list of assignments, and
  `assetApi.put` gains a query option for `copyCounters`.
- Core's 400/422 answers for a budget (missing, unknown or unbindable policy, `per: object` with `copyCounters`)
  surface through the existing error notification.

### Non-goals

- Creating, editing or deleting policies or assignments from the key screens; no inline limits on a key.
- Warning on deleting an assignment that keys are bound to. Core keeps such keys and refuses their calls with 403
  `no_budget`; a guard on the assignment delete is a follow-up.
- Config transfer / export of keys (not on the UI), and the legacy `Keys` surface (`components/Keys`, `/keys`).
- Rotate flow changes: it sends the whole entity, so the budget already round-trips.
- Probing Core's version. Binding must only be written once every Core pod runs #2416 (older pods reject `budget`
  as an unknown property), which is a rollout order, not a client check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-keys`: the create modal becomes a four-step flow with a Budget step; the key detail view gains a Budget
  tab with the optional copy-counters save; the duplicate flow copies the budget; the payload carries `budget`.

## Impact

- **Code**: `components/Assets/Platform/Keys/` (`CreateKeyModal`, `DuplicatePlatformKeyModal`, `View`,
  `TabsContent`, new Budget tab and select), `app/[lang]/platform-keys/actions.ts` (budget options and mode reads, a
  `copyCounters` save), `server/core/asset-api.ts` (`put` query option), `models/dial/resource.ts`
  (`DialKeyResource.budget`), `utils/tabs/utils.ts` (key tabs), `locales/en.ts` and `constants/i18n.ts`.
- **Reads existing data**: Policy Assignments (`getAssignmentPair` / `assetApi.list`) and the global settings
  `spendingLimits.mode` (`server/core/settings-api.ts`); no new Core endpoint.
- **Shared code**: the tab list helper `getTabsForAsset` and `StepperModalButtons` are reused unchanged; no shared
  component changes behavior.
- **Core compatibility**: needs Core with #2416. Against older Core the Budget step must not be reached with a
  value, since `budget` would 400.
