# Tasks

## 1. Subject draft: opt-in Nobody state

- [x] 1.1 Add `SubjectMode.Nobody` in `components/Common/SubjectControl/constants.ts`; in its `utils.ts` map `Nobody` to `[]` in `subjectToRules`, and give `rulesToSubject` an optional `emptyMode` argument (default `Everyone`) used for an empty rule list. Verify with new cases in `components/Common/SubjectControl/tests/utils.spec.ts` (empty list → Nobody with `emptyMode`, `Nobody` → `[]`, `sub`/`TRUE` → Everyone, REGEX/CONTAIN → Foreign) and the existing policy cases unchanged.
- [x] 1.2 Add an `isNobodyShown` prop to `Common/SubjectControl/SubjectControl.tsx` that renders a Nobody radio before Everyone and selects it for `SubjectMode.Nobody`; without the prop the control is unchanged. Verify with new cases in `Common/SubjectControl/tests/SubjectControl.spec.tsx` (radio present only with the prop, selecting it calls `onChange` with mode Nobody, disabled for read-only admin) and the existing `SubjectControl` cases unchanged.

## 2. Model, constants and tab registration

- [x] 2.1 Add `AnalyticsSettings` and `GlobalSettings.analytics?` to `models/system-properties.ts`, with a comment that the SDK does not model it yet. Verify with `npm run typecheck` and `npm run typecheck:specs` at zero.
- [x] 2.2 Add `EntityViewTab.SecuredSubject` and `securedSubjectTab` in `utils/tabs/utils.ts`, listed after Enrichment routes inside the `isAnalyticsEnabled` branch of `getSystemPropertiesTabs`; add `SystemPropertiesI18nKey` entries (title, description, Nobody/Everyone hints as needed) in `constants/i18n.ts` and `locales/en.ts`. Verify with a case in the tabs util spec (tab present with analytics, absent without).

## 3. Secured subjects tab

- [x] 3.1 Create `components/SystemProperties/SecuredSubjects.tsx` following `SpendingLimits.tsx`: heading, description, `SubjectControl` with `isNobodyShown` and `isValidationShown={false}`; derive the draft with `rulesToSubject(rules, SubjectMode.Nobody)`; on change call `onChangeSecuredSubject` with `subjectToRules(draft)`, so Nobody, and Specified without tags, give `[]`. Verify with `tests/SecuredSubjects.spec.tsx` covering the draft-to-rules scenarios of the spec (Everyone, tags, back to Nobody, empty Specified, read-only Foreign list, read-only admin).
- [x] 3.2 Wire the tab in `SystemProperties.tsx`: add `changeSecuredSubject` that spreads `prev` and `prev.analytics` and sets `securedSubject` (creating the settings object when `prev` is null), and render the tab under `isAnalyticsEnabled && isSecuredSubjectTab`. `Header.tsx` needs no invalid state. Verify with cases in `tests/SystemProperties.spec.tsx`: tab shown/hidden by the analytics flag, page not dirty with an absent `analytics`, saved body keeps `globalInterceptors`, `spendingLimits` and an unmodeled `analytics` field, Discard restores the read value, and a save from another tab keeps a stored `CONTAIN` rule and a stored setting while analytics is off.
- [x] 3.3 Pin the round-trip in `server/core/tests/settings-api.spec.ts`: a read containing `analytics.securedSubject` returns it through `toSettings`, and `updateSystemProperties` sends it in the body. Verify the case passes.

## 4. Common subject control

- [x] 4.1 Move the control to `components/Common/SubjectControl/` (`SubjectControl.tsx`, `utils.ts`, `tests/`) with `git mv`, split its constants and draft models into `constants.ts` and `models.ts` there, and drop the subject pieces from `PolicyAssignments/constants.ts` and `models.ts`. Verify `npm run typecheck` and `npm run typecheck:specs` at zero.
- [x] 4.2 Rename away from policy: `PolicySubjectRule` / `PolicySubjectFunction` → `SubjectRule` / `SubjectRuleFunction` in `models/dial/subject.ts`; the draft's `kind` → `mode` and `SubjectKind` → `SubjectMode`; the control's strings to `SubjectControlI18nKey` (`SubjectControl.*` in `locales/en.ts`). Update every importer (policy assignments, `utils/policies`, `server/policies`, System Properties). Verify no `PolicySubject*` name and no moved `PolicyAssignmentsI18nKey` key remains, and the policy-assignment, System Properties and settings-api specs pass.

## 5. Specs and quality gate

- [x] 5.1 Run `openspec validate add-secured-subject-tab --strict` and confirm the delta in `specs/system-properties/spec.md` still matches the behavior built.
- [ ] 5.2 Run the quality checks: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, then `npm run test` as the final gate. Verify all exit zero.
