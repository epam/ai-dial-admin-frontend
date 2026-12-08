# Tasks

Browser verification is deliberately not a task: the change is covered by unit and component tests only.

## 1. Priority on the policy draft

- [x] 1.1 Add `priority?: number` to `PolicyDraft` (`components/Assets/Platform/PolicyAssignments/models.ts`); fill it in `fromPair` (`utils/policies/pair.ts`) and `fromKeyPolicy` (`utils/keys/budget.ts`). Verify in `pair.spec.ts` and `budget.spec.ts` that a stored priority reaches the draft and a missing policy leaves it undefined.
- [x] 1.2 Make `toPolicyPayload` use `entity.priority ?? fallback` and include `priority` in `getPolicyFields` so `hasPolicyChanged` sees a priority-only edit. Verify in `pair.spec.ts` that a priority-only change is a change and a form edit keeps the stored priority.
- [x] 1.3 In `updateAssignmentPair` (`server/policies/assignment-pair.ts`) keep the edited priority on update; in `movePair` drop it unless it differs from the loaded value; in `writeOwnPolicy` (`server/keys/key-policy.ts`) use the draft priority. Verify in `assignment-pair.spec.ts` and `key-policy.spec.ts`: edited priority is written, a moved pair ranks after the new cost object, a 409 on update is reported and not retried.

## 2. Converters per record

- [x] 2.1 (rework) `models/dial/policy-json.ts` holds the error enum and result type; `utils/policies/policy-json.ts` has `policyToWire`, `policyFromWire` and `fromPolicyText` (parse, then the same checks). Verify with `policy-json.spec.ts`: round trip from stored fixtures, `rawObject`/`rawPer` survive, bad `cost`/`object`/`per`/`priority`, and text that is `null` or not an object is `MissingPolicy`.
- [x] 2.2 Rework `utils/policies/pair-json.ts` to `toAssignmentRecord` / `fromAssignmentText` (assignment record only; policy parts of the entity unchanged) and drop the combined document. Verify with `pair-json.spec.ts`: round trip, edits of each field, derived policy path ignored, bad types are errors, malformed JSON and non-objects are errors.
- [x] 2.3 Rework `utils/keys/budget-json.ts` to `toKeyRecord` / `fromKeyText` (key with `budget` from the draft; `budget.costObject` moves into the draft; stored binding kept; a dropped shown `budget` and a `budget` added to a key without one are errors). Verify with `budget-json.spec.ts`.

## 3. Shared editor pieces

- [x] 3.1 Make `hooks/use-policy-json-editor.ts` take a `field` name, and add a side-by-side pane component (`Assets/Platform/PolicyJson/JsonPanes.tsx`: two labelled panes, one pane takes the full width when the other is absent). Add its i18n keys and a `BudgetNotAddable` error replacing `HalfBudget`. Verify with `JsonPanes.spec.tsx` (both panes labelled, single pane full width) and `PolicyJsonErrors.spec.tsx`.
- [x] 3.2 Add `ApplicationRoute.PlatformPolicyAssignments` to `ONLY_ADMIN_ENTITIES` in `EntityHeaderControls/JsonToggle/JsonToggleWithFormats.tsx`. Verify in `tests/JsonToggle.spec.tsx` that no format select renders for it while the editor is on.

## 4. Views

- [x] 4.1 `Keys/View.tsx`: two editors (key | policy), the policy pane only when the view has a budget; `isBudgetEditedAsJson` stays deleted. Verify in `Keys/tests/View.spec.tsx`: both panes shown, a policy edit and a key edit each reach `updateKey`, a `budget.costObject` edit moves the policy, a form edit shows in JSON, a dropped `budget` and an emptied policy block Save, a key without a budget shows one pane, Discard restores both.
- [x] 4.2 `PolicyAssignments/View.tsx`: two editors (assignment | policy), the policy pane read-only for a shared policy. Verify in `PolicyAssignments/tests/View.spec.tsx`: both panes shown, an edit of each reaches `updatePolicyAssignment`, a priority-only edit marks the page changed, a form edit shows in JSON, Discard restores both, an emptied policy blocks Save, a shared policy pane is read-only.

## 5. Feature flag

- [x] 5.1 Add `policyJsonEditorEnabled` to `models/feature-flags.ts`, fill it in `app/[lang]/layout.tsx` from `POLICY_JSON_EDITOR_ENABLED`, and gate both views on it (assignment: no `jsonConfiguration`; key: the old single editor and `isBudgetEditedAsJson`). Verify in both `View.spec.tsx` files that with the flag off there is no toggle on the assignment, one editor and the key-only budget write on the key, and with it on the two editors appear.
- [x] 5.2 Document `POLICY_JSON_EDITOR_ENABLED` in `.env.template`, `README.md` and `docs/INFRA-CHANGELOG.md`. Verify with `npx prettier --check README.md docs/INFRA-CHANGELOG.md`.

## 6. Final checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs` and the full `npm run test`; all pass at zero errors, and `openspec validate pair-json-editor --strict` is valid.
