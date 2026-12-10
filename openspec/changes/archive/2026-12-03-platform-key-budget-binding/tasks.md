# Tasks

No browser-verification task was added, by the author's decision; the scenarios are covered by the unit and component
tests below.

## 1. Model, server layer and payload

- [x] 1.1 Add `budget?: { policy: string; costObject: string }` (a `KeyBudget` interface) to `DialKeyResource` in `apps/ai-dial-admin/src/models/dial/resource.ts`; verify `npm run typecheck` passes.
- [x] 1.2 Add an optional `query` to the `options` of `AssetApi.put` in `server/core/asset-api.ts` and append it to the request URL; verify with a case in `server/core/tests/` that `copyCounters=true` reaches the URL and that a call without it is unchanged.
- [x] 1.3 Make `updateKey` in `app/[lang]/platform-keys/actions.ts` accept `{ shouldCopyCounters }` and add `copyCounters=true` only when set; extend `actions.spec.ts` to cover set, unset, and that `budget` stays in `toKeyPayload` for create, update and rotate.
- [x] 1.4 Add `getKeyBudgetOptions` to the same actions file: list `POLICY_ASSIGNMENT` under `platform/` with one recursive, paginated metadata read, map rows to `{ path, name, costObject }` with `getCostObjectOfRecord`, read `spendingLimits.mode` through `SettingsApi.globalSettings`, and return `mode: off` when the read fails; verify in `actions.spec.ts` for project rows, global rows, an empty list and a failed settings read.

## 2. Budget control

- [x] 2.1 Add `utils/keys/budget.ts` with pure helpers: build a `KeyBudget` from an assignment option, find the option for a stored budget, `isBudgetValid(budget, isRequired)`, and `isBudgetRequired(mode)`; verify with `utils/keys/tests/budget.spec.ts` covering project and global options, a stored policy with no option, blank and malformed cost objects, and each mode.
- [x] 2.2 Create `components/Assets/Platform/Keys/BudgetControl.tsx` (models in `models.ts`, i18n keys in `KeysI18nKey` and `locales/en.ts`): ui-kit `Select` of assignments, read-only cost object for a project assignment, required cost-object `Input` for a global one, empty state, `disabled`, and an `ErrorText` wired to the field; verify with `tests/BudgetControl.spec.tsx` for the "Budget step selects one Policy Assignment" scenarios and the disabled state.

## 3. Create and duplicate flows

- [x] 3.1 Add the Budget step to `CreateKeyModal.tsx` between Roles and Key: load `getKeyBudgetOptions` when the modal opens, derive the step status, move Create to the Budget step, keep the entered values on a failed create, and include `budget` in the `createKey` payload; verify in `tests/CreateKeyModal.spec.tsx` for the four steps, Create gating in `enforce` and `off`, `budget` in the payload, and the failed-create case.
- [x] 3.2 Copy `budget` in `DuplicatePlatformKeyModal.tsx` next to `project` and `roles`, leaving it absent for an unbound source; verify in `tests/DuplicatePlatformKeyModal.spec.tsx` for both cases.
- [x] 3.3 Update any doc under `docs/` that describes the key create flow or key properties so it mentions the Budget step and tab; verify with `grep -rni "platform key\|create key" docs/` that nothing stale remains.

## 4. Detail page Budget tab

- [x] 4.1 Add `EntityViewTab.Budget`, a `budgetTab` helper, and the Budget tab to the `PlatformKeys` branch of `getTabsForAsset` in `utils/tabs/utils.ts`; verify in `utils/tabs/tests/utils.spec.ts`.
- [x] 4.2 Create `components/Assets/Platform/Keys/KeyBudget.tsx` (the tab body): shows the current budget through `BudgetControl`, the stored path when no assignment matches, the "keep this period's spend" checkbox only when a budget is chosen, and a disabled state for a read-only administrator; add it to `TabsContent.tsx`; verify with `tests/KeyBudget.spec.tsx` for the "Key budget editing" and checkbox-visibility scenarios.
- [x] 4.3 Wire `View.tsx` and the key detail `page.tsx`: load the options on the server page and pass them down, publish budget validity through `SaveValidationContext` so Save is unavailable while a required budget is missing, hold `shouldCopyCounters` outside `selectedKey`, pass it to `updateKey`, and clear it after a successful save; verify in `tests/View.spec.tsx` for rebind, save with and without the checkbox, the cleared checkbox, an unbound key in `shadow`, and a Core error keeping the entity unchanged.

## 5. Specs and final checks

- [x] 5.1 Run `openspec validate platform-key-budget-binding --strict` and fix any finding; verify it reports the change as valid.
- [x] 5.2 Run the final quality gate: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, and the full `npm run test`, plus `node .claude/skills/ui-kit-review/scan-diff.mjs`; verify every command exits clean and resolve or justify every scan hit.

## Workflow follow-up

- Archive the change after review (`/opsx:archive`); `platform-keys` is not an Analytics capability, so the stock archive layout applies.
- Roll out after every Core pod runs epam/ai-dial-core#2416.
- Follow-up change: warn on deleting a Policy Assignment that keys are bound to.
