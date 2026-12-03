# Tasks

Paths are under `apps/ai-dial-admin/src/`. Run specs from `apps/ai-dial-admin/` with
`npx vitest run <file>`; each group lands its own tests.

## 1. Entity model and pure utils

- [x] 1.1 Add `PolicyAssignmentEntity` and the limit/subject/deployment draft types to `components/Assets/Platform/PolicyAssignments/models.ts`, and the window, claim-type and option constants (`LIMIT_WINDOWS = [month, day]`, quantity/kind options, capitalised label helper) to an adjacent `constants.ts`; verify `npm run typecheck` is clean.
- [x] 1.2 Add `utils/policies/pair.ts`: `toPolicyPayload`/`toAssignmentPayload` from the entity, `fromPair(policy, assignment)`, `getPairPaths(name, costObject)`; verify `utils/policies/tests/pair.spec.ts` covers the field split, no `subject`/`costObject` on the policy, `per: ['subject']`, omitted empty optional fields and a round trip.
- [x] 1.3 Add `utils/policies/limits.ts` (rows ↔ `cost{day,month}`, available windows per row, can-add, validity: amount > 0, windows unique) and verify `limits.spec.ts` covers add/remove/duplicate-window/zero/negative cases.
- [x] 1.4 Add `utils/policies/subject-draft.ts` (draft ↔ rules per design D6, comma parsing with trim/empty/duplicate removal, expressible-vs-foreign detection); verify `subject-draft.spec.ts` covers each claim type, merging, a stored `REGEX` rule being flagged foreign, and `TRUE` handling.
- [x] 1.5 Add `utils/policies/priority.ts` (`nextPriority(existing)` = max + 10, default 10) and verify `priority.spec.ts`.

## 2. Server actions for the pair

- [x] 2.1 In `app/[lang]/platform-policy-assignments/actions.ts` add `createPolicyAssignment` (policy → assignment, compensating delete, priority read + one 409 retry per D4) and verify `actions.spec.ts` for success, assignment failure with rollback, rollback failure still returning the original error, and tie retry.
- [x] 2.2 Rework `getPolicyAssignment` to return the entity with both ETags and `updatePolicyAssignment` to write only changed records and to run the move (create new pair, then delete old) when the cost object changes; verify specs for each branch including a failed move leaving the old pair.
- [x] 2.3 Rework `removePolicyAssignment` and `bulkDeletePolicyAssignments` to delete assignment then policy, and duplicate to create a new pair; verify specs for order and a 409 on policy delete being reported once.

## 3. Shared grid pieces

- [x] 3.1 Add `Grid/CellRenderers/CheckboxNameCellRenderer.tsx` (avatar by default, checkbox on hover/focus/selected, `aria` via the label, mirrors `RadioNameCellRenderer`); verify `tests/CheckboxNameCellRenderer.spec.tsx` queries it by role and covers select, deselect and keyboard toggle.
- [x] 3.2 Add `Assets/Platform/PolicyAssignments/DeploymentsPicker.tsx` (475px `GridView`, one Name column, `MULTI_ROW_SELECTION`, selection restored on data update) with a `models`/`selected`/`onChange` interface; verify its spec covers pre-checked rows, multi-select and deselect.

## 4. Limit and Subject controls

- [x] 4.1 Add `LimitRows.tsx` (window select, amount input with window-specific placeholder, read-only `$/window` suffix, remove on later rows, "+ Add limit" while a window is unused) and i18n keys; verify its spec covers default month row, no repeated window, add button disappearing and positive-amount errors.
- [x] 4.2 Add `SubjectControl.tsx` (radio column, claim select, comma input, Add, "Added:" `Tag` list with remove, custom-claim name/value inputs showing `name = value`, read-only foreign-rule mode) and i18n keys; verify its spec covers default Everyone, parsing, tag removal, custom claim and the foreign-rule notice.

## 5. Create modal

- [x] 5.1 Rewrite `CreatePolicyModal` as `CreatePolicyAssignmentModal` (two `Steps`: Properties → Deployments, `StepperModalButtons`, one `Popup`): Name, Cost object, Quantity, Limit, Kind, Subject on step one; Deployments radio, banner "All {N} models are permitted for use." and `DeploymentsPicker` on step two; step status derived from validity; verify its spec covers validation, Next gating, Back retaining edits, submit payload and one error notification on failure.
- [x] 5.2 Wire it in `CreatePlatformEntity`, `BaseAssetList` create maps and `Modals/utils.tsx`, load the model list for the picker, and update the create notification keys; verify `CreatePlatformEntity.policy-assignment.spec.tsx` and `policy-assignment-create.spec.tsx` pass.

## 6. Details page

- [x] 6.1 Rewrite `PolicyAssignments/View.tsx` and `TabsContent.tsx` as one page of sections without tabs or JSON toggle (Cost object, Quantity, Limit, Kind, Subject, Deployments, Properties), with dirty tracking, discard, save and validity wired to `SaveValidationContext`; verify `View.spec.tsx`.
- [x] 6.2 Add `Deployments.tsx` section (all-models banner, avatar list, "+ Add models" popup with `DeploymentsPicker`, Cancel/Save) and `Properties.tsx` fixed fields (Source, Ticket, Description, Expires at with offset validation); verify their specs cover pre-checked popup, cancel discarding, save raising dirty state and `expiresAt` errors.
- [x] 6.3 Implement the shared-policy guard from the Risks section (policy missing or stored under another path than the assignment's own → Limit/Quantity/Kind/Deployments read-only with a notice); verify the spec covers the guarded and unguarded cases.
- [x] 6.4 Update the list: columns, duplicate and bulk-delete entry points use the pair actions; verify `List.spec.tsx`.

## 7. Remove Policy as an entity

- [x] 7.1 Delete `Assets/Platform/Policies/`, `PolicyAssignments/PolicySelector.tsx`, `PolicySubjects/SubjectRulesEditor.tsx` and their specs, and `app/[lang]/platform-policies/`; verify `npm run typecheck` and `npm run typecheck:specs` are clean.
- [x] 7.2 Remove the `PlatformPolicies` route and its entries from `types/routes.ts`, `menu-configuration.tsx`, `menu-item-icons.tsx`, `Breadcrumbs/constants.ts`, `ListView/constants.ts`, `BaseAssetList/{types,utils}`, `Assets/{utils,Modals/utils}`, `FlatAssetGrid/{columns,readers}`, `Common/FileManager/utils.ts`, `EntityView/Modals/Delete/utils.ts`, `utils/{is-view,open-in-new-tab,tabs/utils}`, `utils/entities/{create,duplicate,update}-entity.ts`, `utils/files/root-folder.ts`, `EntityMainProperties/Properties/Properties.tsx`, `context/assets/{PoliciesFolderContext,AssetFolderProviders}`, and the i18n keys (`PoliciesI18nKey`, `MenuI18nKey.PlatformPolicies`, `locales/en.ts`); verify `npx vitest run` for the touched specs and a repo grep for `PlatformPolicies` and `platform-policies` returns nothing outside the archive.
- [x] 7.3 Move the Policy Assignments menu item to sit between `Interceptors` and `Approvals`, and make `POLICIES_ENABLED` gate only the assignment pages; verify `menu-configuration.spec.ts` and the page specs.

## 8. Specs, docs and final gate

- [x] 8.1 Re-read `docs/policy-assignment-core-gaps.html` (written with the plan) against what was actually built, correct any row that no longer matches, and verify every row still maps to a decision in `design.md`.
- [x] 8.2 Update `.claude/reference/areas.md` for the removed Policies area and the new combined entity, and verify `npm run validate:agent-docs` passes.
- [x] 8.3 Run `npm run lint`, `npm run typecheck`, `npm run typecheck:specs`, `npm run format` and the full `npm run test`, and fix everything they report.

## Workflow follow-up

- Archive the change after review; the archive folds the deltas into `openspec/specs/platform-policy-assignments/`.
- After archiving, delete the now-empty `openspec/specs/platform-policies/` folder in the same PR.
