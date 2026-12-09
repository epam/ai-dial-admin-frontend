# Tasks

No browser-verification task: declined at planning time; scenarios are covered by component and unit tests below.

## 1. Shared policy fields and key-policy helpers

- [x] 1.1 Add `PolicyDraft` (`costObject`, `limits`, `deployments`, `sharing`) to `components/Assets/Platform/PolicyAssignments/models.ts`, make `PolicyAssignmentEntity` extend it, and type `toPolicyPayload`, `getPolicyFields`, `hasPolicyChanged` in `utils/policies/pair.ts` on `PolicyDraft`. Verify `npx vitest run src/utils/policies` and `npm run typecheck` pass unchanged for assignments.
- [x] 1.2 Extract the cost-object, limits and deployments block of `CreatePolicyAssignmentModal` / `PolicyAssignments/Properties.tsx` into a shared `PolicyFields` component (props choose what to show). Verify the existing `CreatePolicyAssignmentModal` and `Properties` specs pass without edits, plus a new `PolicyFields.spec.tsx` for the shown/hidden parts.
- [x] 1.3 Add `utils/keys/budget.ts` helpers: `getKeyPolicyPath(name, costObject)`, `toKeyPolicyDraft`/`fromKeyPolicy` (per model <-> `sharing`), and `isKeyBudgetDraftValid(draft, name, isRequired)`. Replace `toKeyBudgetOption`, `findKeyBudgetOption`, `toKeyBudget`. Verify `utils/keys/tests/budget.spec.ts` covers path, per-model mapping, `-key` path validity and required/optional validity.
- [x] 1.3.1 Update `models/dial/key-budget.ts`: drop `KeyBudgetOption`, make `KeyBudgetOptions` `{ mode }`, add the key budget draft type. Verify `npm run typecheck` and `npm run typecheck:specs` are at zero.

## 2. Server module and actions

- [x] 2.1 Create `server/keys/key-policy.ts` with `createKeyWithPolicy` (free-path check, PUT policy at `DEFAULT_PRIORITY`, PUT key, delete policy on key failure), `updateKeyWithPolicy` (policy then key; cost object move; switch-off removes the policy after the key), `removeKeyWithPolicy` and `getKeyPolicy`. Verify a new `server/keys/tests/key-policy.spec.ts` covers: both writes in order, rollback, policy failure writes no key, taken path refused with a distinct message, edit with ETag and stored priority, move, switch-off, delete of the policy `budget.policy` names.
- [x] 2.2 Wire them in `app/[lang]/platform-keys/actions.ts`: `createKey`, `updateKey` (keeps `shouldCopyCounters`), `removeKey`, `bulkDeleteKeys` (fail-fast), `getKeyPolicy`; shrink `getKeyBudgetOptions` to `{ mode }` and keep it non-throwing. Verify `actions.spec.ts` covers each action and the `copyCounters` query.

## 3. Create popup

- [x] 3.1 Replace the Budget step content of `Assets/Platform/Keys/CreateKeyModal.tsx` with the new `KeyBudgetControl` (Limit spending switch + `PolicyFields` + "per model") and send the draft through `createKey`. Delete `BudgetControl.tsx` and its spec. Verify `CreateKeyModal.spec.tsx`: fields offered, no subject/source/ticket/description/expiry, switch locked on in shadow/enforce, off writes no policy, validation of cost object, limits, deployments, and `-key` path; failed create (including a taken policy name, with its message) stays on the step with values intact.
- [x] 3.2 Add the i18n keys to `constants/i18n.ts` (`KeysI18nKey`) and `locales/en.ts` for the switch, "per model", its copy-counters caption and the invalid-policy-name error (the "policy already exists" error is a plain message from the server module, like Core's own); reuse `PolicyAssignmentsI18nKey` labels where they exist. Verify no unused or missing keys (`npm run lint`).

## 4. Details page Budget tab

- [x] 4.1 Load the key's policy and ETag in `app/[lang]/platform-keys/[id]/page.tsx`, pass them to `Keys/View.tsx`, and keep publishing the `budget` validity to `SaveValidationContext`. Verify `View.spec.tsx`: Save unavailable while a required budget is incomplete, available when valid.
- [x] 4.2 Rewrite `Keys/KeyBudget.tsx` to own the policy fields: edit, switch on for an unbound key, switch off, cost object change, read-only administrator. Disable and clear "Keep this period's spend" while "per model" is on. Verify `KeyBudget.spec.tsx` for each scenario in the spec's "Budget tab owns the key's policy fields" and "Keep this period's spend on save".
- [x] 4.3 Make `View.tsx` Save call `updateKey` with the original and edited key, policy draft and ETags, clear the copy flag after success, and show Core errors. Verify `View.spec.tsx` for the policy-then-key call, failure of the policy write, and a rotate that keeps `budget`.

## 5. Duplicate and delete

- [x] 5.1 Update `Keys/DuplicatePlatformKeyModal.tsx` to read the source's policy and create the clone with its own `<clone>-key` policy; a source without a budget makes a clone without one. Verify `DuplicatePlatformKeyModal.spec.tsx` for both cases and for the clone not pointing at the source's policy.
- [x] 5.2 Make the key list's single and bulk delete (`Keys/List.tsx`, `removeKey`, `bulkDeleteKeys`) remove the policy `budget.policy` names after the key. Verify `List.spec.tsx` and `actions.spec.ts` for a key with a budget, one without, and a failed key delete.

## 6. Specs, docs and quality gate

- [x] 6.1 Check `docs/` for a page describing key budgets (none does: `MENU-DOCUMENTATION.md` mentions budgets only for policy assignments) and leave the folding of the delta into `openspec/specs/platform-keys/spec.md` to the archive step, which applies it once. Verify `openspec validate key-owned-budget-policy --strict` passes.
- [x] 6.2 Run the quality gate: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, and `npm run test`. Verify all exit 0 and coverage thresholds hold.

## Workflow follow-up

- Archive the change after review; the archived `platform-key-budget-binding` stays as history.
