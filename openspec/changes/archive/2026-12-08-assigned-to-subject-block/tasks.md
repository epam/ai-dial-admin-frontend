# Tasks

One PR. Groups are ordered by dependency; each group lands its own tests and doc updates.

## 1. Shared validation and grouping (Common/SubjectControl)

- [x] 1.1 In `components/Common/SubjectControl/utils.ts` add `groupTagsByType(tags)` (Email, Role, Custom order, empty groups skipped) and move `isValidEmail`, `isValidHolderValue`, `isValidClaimKey`, `RESERVED_CLAIM_KEYS`, `MAX_HOLDER_LENGTH` here from `utils/org-units/subjects.ts` (constants into `constants.ts`); add `validateEntry` per design D3. Verify with `npx vitest run src/components/Common/SubjectControl/tests/utils.spec.ts` covering grouping order, emails, reserved names (case-sensitive), 256 limit, control characters, and that roles accept free text.
- [x] 1.2 Update `utils/org-units/subjects.ts` and its spec: remove what moved and any helper left with no caller (check with a repo grep before deleting). `AddHolderForm` still imports the old validators, so this lands together with 3.4. Verify `npm run typecheck` and `npm run typecheck:specs` stay at zero.

## 2. AssignedToBlock and SubjectControl

- [x] 2.1 Create `components/Common/AssignedToBlock/AssignedToBlock.tsx` (+ `models.ts`) per design D1/D7/D8: `STANDARD_CONTROL_WIDTH` / full-width, `p-3 gap-5 rounded-xl`, `border-secondary`, transparent background, `dial-small-semi-text` title, 60px `dial-tiny-text text-secondary` row labels, wrapping `Tag`s with the existing tag classes, borderless (`ButtonAppearance.Ghost`) `Common/RemoveButton` Clear all in the footer at the bottom, `role="group"` on block and rows. Verify with `tests/AssignedToBlock.spec.tsx`: rows only for non-empty groups, no block when empty, remove and Clear all callbacks, read-only hides both, group roles/names queryable.
- [x] 2.2 In `SubjectControl.tsx` replace the "Added:" row with the block; wire Clear all to `tags: []` and move focus to the values input afterwards; add per-instance ids via `useId()`; add the prop that disables the control for callers with their own read-only rule (default stays `useIsReadOnlyAdmin`); show validation errors and disable Add per design D3. Verify with `tests/SubjectControl.spec.tsx` updates: scenarios in `platform-policy-assignments` delta (grouped rows, Clear all keeps Specified, invalid email, reserved claim name, role free text, read-only, two instances on one page have distinct ids).
- [x] 2.3 i18n: in `constants/i18n.ts` and `locales/en.ts` remove `SubjectControlI18nKey.AddedClaims`; add keys for the block title "Assigned to", "Clear all", plural group labels Emails / Roles / Claims, and the validation messages (moved from `FoldersI18nKey.Holder*`, text unchanged). Verify with `npm run typecheck` and a grep showing no reference to `AddedClaims`.
- [x] 2.4 Re-run the callers' specs (`PolicyAssignments/tests/CreatePolicyAssignmentModal.spec.tsx`, `SystemProperties/tests/SecuredSubjects.spec.tsx`) and fix expectations that mention "Added:". Verify both pass.

## 3. Unit roles use SubjectControl

- [x] 3.1 In `utils/org-units/` add pure helpers: assignments-of-a-role → `SubjectDraft` (Everyone wins, else `rulesToSubject(…, Nobody)`, Foreign for non-expressible) and `SubjectDraft` → desired assignment set + diff against stored by `subjectKey` (design D4/D5). Verify with a new spec covering Nobody, Everyone with extras, multi-target flattening, grouped-per-source output, changed-values (delete + create), Foreign untouched.
- [x] 3.2 Rework `components/FoldersStorage/use-unit-roles-draft.ts` to per-role `baseline`/`draft` subjects with `changeSubject`, `discard`, `save`, `isChanged` (changed = desired set differs from the baseline's); keep POST-then-DELETE order, stop at first failure, reload after. Remove `addHolder`/`removeHolder` and `DraftHolder.isRemoved` from `models.ts`. Verify with `tests/use-unit-roles-draft.spec.ts`: add, remove, Clear all, Everyone replaces others, Nobody, Specified-empty stores nothing, stored Everyone+others not dirty on load, partial failure, discard.
- [x] 3.3 Rework `UnitRolesCard.tsx` and `UnitInfo.tsx`: per-role `SubjectControl` with `isNobodyShown`, no kind icons, read-only caller disables everything, orphan role names still get a section. Verify with `tests/UnitRolesCard.spec.tsx` and `tests/UnitInfo.spec.tsx`: three radios in order, roles independent, read-only, reserved claim name refused.
- [x] 3.4 Delete `AddHolderForm.tsx`, `SubjectKindIcon.tsx`, now-unused `FoldersI18nKey.Holder*` keys, and any `classifySubject`/`buildSubject` left unused (grep each first). Verify `npm run typecheck`, `npm run typecheck:specs` and `npm run lint` at zero.

## 4. Specs and docs

- [x] 4.1 Search `docs/` for text describing the holder form, "Added:" tags or the unit chip format and update it in the same change; if nothing matches, record that in the PR description. Verify `npm run validate:agent-docs` passes if any agent-facing doc changed.
- [x] 4.2 Run `openspec validate assigned-to-subject-block --strict` and fix findings.

## 5. Quality checks

- [x] 5.1 Run `node .claude/skills/ui-kit-review/scan-diff.mjs`, resolve or justify every hit (typography scale, kit components, no stock colours).
- [x] 5.2 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, then the full `npm run test`; all green. Re-run any file that fails only in some orders with its printed seed.

## Workflow follow-up

- Archive the change after review (`/opsx:archive`).
