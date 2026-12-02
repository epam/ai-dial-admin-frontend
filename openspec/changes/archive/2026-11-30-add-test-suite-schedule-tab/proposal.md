## Why

The evaluation backend can now run a test suite on a cron schedule (branch `feat/scheduled-runs`): it stores a
mapping to a schedule held by the DIAL Core scheduler and exposes eight `/schedules` routes. The admin console has
no UI for it, so a schedule can only be managed by calling the API by hand.

## What Changes

- Add a **Schedule** tab to the test suite page that lists the suite's schedules and lets a user create, edit,
  pause, resume and delete them.
- Each schedule is a card showing name, status (Active / Paused), the schedule in words (the raw cron only for a
  custom one), timezone, next run time, author and last update, with History, Pause/Resume, Edit and Delete buttons.
- A create/edit modal captures name, description, a frequency (One-time, Hourly, Daily, Weekly, Monthly or Custom)
  with the time, timezone and the run configuration (number of runs, parallel test cases), mirroring the existing
  Run modal. Presets build the cron; Custom exposes the eight APScheduler cron fields.
- Add a `schedulerEnabled` feature flag, driven by a new `SCHEDULER_ENABLED` env variable and only effective when
  evaluation is enabled. The tab is not offered when the flag is off.
- Add server actions and API client methods for the eight backend routes.
- A card's **History** button opens a **run history** popup: a server-paged list of the schedule's fires with the
  trigger status and the evaluation run each fire started. Clicking a fire that started a run routes to that run.

## Capabilities

### New Capabilities
- `test-suite-schedules`: the Schedule tab on the test suite page, its listing, create/edit modal, pause/resume
  and delete behavior, and the feature flag that gates it.

### Modified Capabilities
<!-- None: no existing requirement changes. The tab list of the test suite page is not specified elsewhere. -->

## Non-goals

- Schedule fire history filtering or sorting: the history route has only `page` and `size`.
- Listing schedules across suites or a global schedules page.
- Telling "paused" apart from "trigger ended": the API reports both as `paused=true`, and the UI shows both as Paused.
- Client-side parsing of free-form cron expressions: the backend only checks "at least one field, none blank" and the
  scheduler rejects malformed expressions, so the UI surfaces that error as a notification. The modal reads a stored
  cron back only to preselect a frequency, and only for the exact shapes its own presets write; everything else
  opens as Custom.
- Start and end dates for a schedule: the API has no such fields.
- Changing the suite a schedule belongs to (the backend forbids it).

## Impact

- Code: `utils/tabs/utils.ts` (`getTestSuiteTabs` gains a `featureFlags` argument), `TestSuites/View/View.tsx`,
  `TestSuites/View/TabsContent.tsx`, new `components/TestSuites/Schedules/`, `models/feature-flags.ts`,
  `app/[lang]/layout.tsx`, `server/eval/test-suites-api.ts`, `app/[lang]/test-suites/actions.ts`, i18n
  (`constants/i18n.ts`, `locales/en.ts`), new `models/evaluation/schedule.ts`.
- Config: `.env.template` gets a commented `SCHEDULER_ENABLED`; `docs/INFRA-CHANGELOG.md` records the new variable.
- Backend dependency: needs the backend with `DIAL_SCHEDULER_ENABLED=true`; with it off every route returns 404.
- Shared components: only `getTestSuiteTabs` callers are affected; other entities' tabs are untouched.
