## 1. Feature flag and tab registration

- [x] 1.1 Add `schedulerEnabled` to `FeatureFlags`, build it in `app/[lang]/layout.tsx` as `evaluationEnabled && isValueTruthy(process.env.SCHEDULER_ENABLED)`, add a commented `SCHEDULER_ENABLED` entry to `.env.template` and a line to `docs/INFRA-CHANGELOG.md`; fix every `FeatureFlags` fixture so `npm run typecheck:specs` stays at zero
- [x] 1.2 Add `EntityViewTab.Schedule`, `TabsI18nKey.Schedule` (+ `en.ts`) and `scheduleTab`; give `getTestSuiteTabs` an optional `featureFlags` argument that appends the tab when `schedulerEnabled`; pass `featureFlags` from `TestSuites/View/View.tsx`; extend `utils/tabs/tests/utils.spec.ts`

## 2. Models and server layer

- [x] 2.1 Add `models/evaluation/schedule.ts` (`ScheduleCron`, `TestSuiteSchedule`, `TestSuiteScheduleRequest`, run-config shape) from the handoff contract
- [x] 2.2 Add URL helpers and `TestSuitesApi` methods for list, create, update, pause, resume and delete, plus server actions in `app/[lang]/test-suites/actions.ts`; cover in `test-suites-api.spec.ts`

## 3. Schedules tab

- [x] 3.1 Add pure helpers under `components/TestSuites/Schedules/utils/` (`format-cron`, `to-schedule-request`, `from-schedule`, timezone list) with specs
- [x] 3.2 Add i18n keys (`SchedulesI18nKey` in `constants/i18n.ts` + `locales/en.ts`), column definitions, and the `use-schedules` hook (load, create/update, pause/resume, delete, notifications)
- [x] 3.3 Add `ScheduleModal` (create/edit form with cron fields, timezone, run count, concurrency capped by `getTestSuiteRunConfig`) with spec
- [x] 3.4 Add `Schedules.tsx` (grid, status/next-run cells, row actions with accessible names, create button, empty state, delete confirmation) and render it from `TabsContent.tsx` for `EntityViewTab.Schedule`; add component and `View.spec.tsx` coverage

## 4. Specs and docs

- [x] 4.1 Run `openspec validate add-test-suite-schedule-tab` and sync/archive per the project workflow; update any `docs/` page that lists test suite tabs or feature flags

## 5. Run history

- [x] 5.1 Add `ScheduleRun` model, `getScheduleRuns` API method and server action; cover in `test-suites-api.spec.ts`
- [x] 5.2 Add `SchedulesI18nKey` history keys, `history-columns`, `use-schedule-history` (paged datasource) and `ScheduleHistoryModal` with routing to the run; open it from a `Schedules.tsx` row click that ignores row-action clicks; add specs

## 6. Frequency picker

- [x] 6.1 Add `ScheduleFrequency`, `utils/schedule-preset` (`cronFromPreset`, `detectPreset`, validity) and wire them into `schedule-form`; add `SchedulesI18nKey` frequency keys, `ScheduleFrequencyFields` and the frequency select in `ScheduleModal`; update the form and modal specs and add `schedule-preset.spec.ts`
- [x] 6.2 Replace the schedule grid with a `ScheduleCard` list modelled on the Metrics tab: add `getScheduleSummary` to `format-cron` and the summary i18n keys, drop `utils/columns` and the grid-only pause/resume operations, give each card History, Pause/Resume, Edit and Delete buttons; update the `Schedules` and `format-cron` specs and add `ScheduleCard.spec.tsx`
