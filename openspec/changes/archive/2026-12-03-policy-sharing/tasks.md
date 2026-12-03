## 1. Model and conversion

- [x] 1.1 In `apps/ai-dial-admin/src/models/dial/policy.ts`, add a `PolicyPerKey` enum (`SUBJECT = 'subject'`, `OBJECT = 'object'`), type `DialPolicy.per` as `string[]`, and replace the "`per` is only ever `['subject']`" comment with the four shapes Core accepts.
- [x] 1.2 In `PolicyAssignments/models.ts` add `SharingDraft { isPerSubject: boolean; isPerObject: boolean; rawPer?: string[] }` and `sharing: SharingDraft` on `PolicyAssignmentEntity`; in `PolicyAssignments/constants.ts` add `DEFAULT_SHARING` (person on, deployment off).
- [x] 1.3 Add `src/utils/policies/per.ts` with pure `perToSharing(per?)` (order-insensitive, missing reads as `['subject']`, any other entry sets `rawPer`) and `sharingToPer(sharing)` (returns `rawPer` when set, otherwise the entries in `[subject, object]` order).
- [x] 1.4 In `src/utils/policies/pair.ts` delete `POLICY_PER_SUBJECT`; have `toPolicyPayload` write `sharingToPer(entity.sharing)`, `fromPair` read `perToSharing(policy?.per)`, and `getPolicyFields` include `per` so a toggle alone marks the policy changed and `updateAssignmentPair` writes it.

## 2. Sharing control

- [x] 2.1 Add the `PolicyAssignmentsI18nKey` entries and `en.ts` strings for the section label, the two checkbox labels, the four summary lines (plus the per-model variant for All models), the read-only notice and the restart notice; reuse shared keys where one fits.
- [x] 2.2 Add `PolicyAssignments/Sharing.tsx`: two ui-kit checkboxes (confirm the component and its props through the ui-kit MCP server), a derived `CaptionText` summary taking the deployments mode into account, `isDisabled` for shared policy and read-only admin, and the read-only list with notice when `rawPer` is set. Put the summary derivation in a pure helper beside it.
- [x] 2.3 Show the restart notice on the detail view only: `Sharing` takes an optional `loaded` draft and shows a `Notification` while the current combination differs from it, never blocking Save.

## 3. Wiring

- [x] 3.1 In `CreatePolicyAssignmentModal.tsx` add `sharing: DEFAULT_SHARING` to `createDraft` and render `Sharing` on the Deployments step below the deployments choice and picker, without passing `loaded`.
- [x] 3.2 In `TabsContent.tsx` render a **Sharing** section after **Deployments**, with `isDisabled={isShared}`; pass the loaded entity's `sharing` from `View.tsx` so the notice can compare. Confirm `View.tsx`'s pending-changes check covers `sharing`.

## 4. Tests

- [x] 4.1 Add `utils/policies/tests/per.spec.ts` for the four shapes in both directions, reversed order, missing `per`, an unknown entry (`rawPer` round trip) and an empty array; update `utils/policies/tests/pair.spec.ts` (payload carries `per`, `hasPolicyChanged` sees a sharing-only change, a `[]` policy survives a limit edit) and the shared fixture `PolicyAssignments/tests/entity.ts`.
- [x] 4.2 Update `server/policies/tests/assignment-pair.spec.ts`: a sharing-only edit writes the policy and not the assignment; a limit edit keeps a stored `[]` and a stored unknown `per`; create writes each of the four shapes.
- [x] 4.3 Add `PolicyAssignments/tests/Sharing.spec.tsx` (defaults, each summary, All models wording, disabled states, read-only list, restart notice appears on change and clears on revert, absent without `loaded`) and extend `CreatePolicyAssignmentModal.spec.tsx`, `TabsContent.spec.tsx` and `View.spec.tsx` for the new control and the save payload. Run `npm run typecheck:specs` clean.

## 5. Docs

- [x] 5.1 Update the `docs/` pages that describe the Policy Assignment form (`docs/MENU-DOCUMENTATION.md`) with the Sharing control, and check `docs/areas.md` still maps the touched files to the same areas.

## 6. Quality checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `node .claude/skills/ui-kit-review/scan-diff.mjs` and the full `npm run test`; resolve every failure and scan hit.
