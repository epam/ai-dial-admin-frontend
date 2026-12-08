# Tasks

No browser-verification task: declined at planning time; scenarios are covered by component and unit tests below.

## 1. Model, payloads and kind lookup

- [x] 1.1 In `models/dial/policy.ts` add `PolicyKind.CAP = 'cap'`, add `attachedTo?: string` to `DialPolicyAssignment`, and rewrite the `DialPolicy` doc comment (Core no longer rejects `attachedTo`; it belongs to the assignment). Verify `npm run typecheck` and `npm run typecheck:specs` stay at zero.
- [x] 1.2 Add `attachedTo?: string` (the host's name) to `PolicyAssignmentEntity` in `PolicyAssignments/models.ts`; extend `KIND_OPTIONS` in `constants.ts` to Budget and Cap and add the `PolicyKind` -> i18n-key lookup for labels. Verify typecheck at zero.
- [x] 1.3 In `utils/policies/pair.ts` make `priority` optional in `toPolicyPayload` and omit it for `kind` `cap`; write `attachedTo` (`${costObject}/${name}`) in `toAssignmentPayload` only for a cap; read it back in `fromPair` (strip the cost-object prefix, keep a foreign value raw). Verify `utils/policies/tests/pair.spec.ts` covers: cap payload has no `priority`, budget payload unchanged, `attachedTo` written for a cap and never for a budget, round-trip of `attachedTo` through `fromPair` -> `toAssignmentPayload`, `hasAssignmentChanged` false for an unchanged attached cap, and the key-owned policy payload (kind undefined) still carries a priority.

## 2. Server module and actions

- [x] 2.1 In `server/policies/assignment-pair.ts` skip the priority read and the 409 retry for a cap in `createAssignmentPair`/`writePolicy`, and write a stored cap on update without the `DEFAULT_PRIORITY` fallback. Verify `server/policies/tests/assignment-pair.spec.ts` covers: cap create writes policy then assignment with no `priority` and no priority listing, a 409 on a cap's assignment is not retried and removes the policy, budget create unchanged, cap update with stored policy.
- [x] 2.2 Make `removeAssignmentPairs` read the selected assignments and delete those with `attachedTo` first, stable within each group, still fail-fast. Verify the spec covers: budget listed before its cap is deleted after it, order kept inside each group, a failure stops the run, a selection without caps deletes in order.
- [x] 2.3 Add `getAttachableBudgets(costObject)` to `server/policies/assignment-pair.ts` (assignments of the folder -> distinct policies -> kind `budget`, missing kind counts as budget, names returned sorted) and expose it as a server action in `app/[lang]/platform-policy-assignments/actions.ts`. Verify the specs cover: cap and key-owned/unassigned policies excluded, shared policy read once, empty cost object, a read failure returning an empty list without throwing, and `actions.spec.ts` for the new action.

## 3. Create modal

- [x] 3.1 Add `use-attachable-budgets.ts` (calls the action when Kind is Cap and the cost object is valid; refetches on cost object change) and an `AttachedToField` (Select with None, disabled while the cost object is empty). Verify a hook spec for fetch/refetch/skip, the one-second debounce and loading from the first keystroke until the read ends, and a component spec for the None default, the loading caption and the disabled state.
- [x] 3.2 Wire Kind options with the lookup, the `AttachedToField` and the cap hint component into `CreatePolicyAssignmentModal.tsx`; clear `attachedTo` when the cost object changes or Kind goes back to Budget; send `attachedTo` through `createPolicyAssignment`. Verify `CreatePolicyAssignmentModal.spec.tsx` covers: Kind offers Budget and Cap with Budget preselected, Attached to shown only for Cap, lists budgets of the cost object only, reset on cost-object change and on Kind change, standalone default, the created payload for each case, hint shown for Cap only, and a failed create keeping the values.

## 4. Detail view

- [x] 4.1 In `TabsContent.tsx` show the entity's own kind label, a read-only Attached to for an attached cap placed after Kind, the cap hint, and disable `CostObjectField` for an attached cap (add a disabled prop to it if missing). Verify `TabsContent.spec.tsx` covers: section order, attached cap locked (kind, attached to, cost object), standalone cap shows no Attached to and keeps the cost object editable, budget unchanged, hint for a cap only.
- [x] 4.2 Check `View.tsx` Save for an attached cap: an unrelated edit writes the stored `attachedTo`, a standalone cap can still move, discard restores. Verify `View.spec.tsx` for the subject-edit-keeps-attachment scenario and the standalone move.

## 5. i18n, docs and quality gate

- [x] 5.1 Add the keys (`KindCap`, `AttachedTo`, `AttachedToNone`, the cap hint) to `PolicyAssignmentsI18nKey` in `constants/i18n.ts` and `locales/en.ts`; update the `Policy Assignments` description in `docs/MENU-DOCUMENTATION.md` if it names the kind. Verify no unused or missing keys (`npm run lint`).
- [x] 5.2 Run `openspec validate add-cap-policy-kind --strict`, then the quality gate: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, and `npm run test`. Verify all exit 0 and coverage thresholds hold, including the existing `platform-keys` specs unchanged.

## Workflow follow-up

- Archive the change after review; the archive folds the delta into `openspec/specs/platform-policy-assignments/spec.md`.
