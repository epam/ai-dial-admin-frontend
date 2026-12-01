## Context

The test suite page (`TestSuites/View/View.tsx`) owns tab state; `TabsContent.tsx` switches content per
`EntityViewTab`. Tabs come from `getTestSuiteTabs(t)` in `utils/tabs/utils.ts`, which takes no feature flags today,
whereas other entities pass `featureFlags` from `useAppContext()`. Flags are built in `app/[lang]/layout.tsx`.
The Runs tab (`TestSuites/Runs/Runs.tsx`) and `RunModal.tsx` are the closest patterns: a `GridView` with row actions,
and a `Popup` form with `NumberStepper`s for run count and concurrency.

The backend contract (handoff for `feat/scheduled-runs`) is eight routes. Cron, timezone, run config, pause state and
next fire time all live in the scheduler and are read back on every request, so the UI holds no schedule state of
its own beyond what it last fetched.

## Goals / Non-Goals

**Goals:**
- A Schedule tab with listing, create/edit, pause/resume, delete, following existing entity-view patterns.
- A frontend flag so deployments without the scheduler do not show a tab that would only return 404s.

**Non-Goals:**
- Cross-suite schedule views, client-side cron parsing (see proposal).

## Decisions

**Frontend flag instead of probing the backend.** `schedulerEnabled` = evaluation enabled AND `SCHEDULER_ENABLED`.
Alternative: always show the tab and render an error on 404 — rejected because it exposes a broken tab on most
deployments. Alternative: probe a schedule route at layout time like `isSessionsSourceAvailable` — rejected as an
extra per-request call for a flag operators already set on the backend; the cost is that the two flags can disagree,
handled by the load-failure state.

**`getTestSuiteTabs(t, featureFlags?)`.** An optional second argument matching sibling `get*Tabs` functions, so
existing callers and specs keep working.

**Cards, single fetch.** The list endpoint is paged (default size 100, max 1000) with no sort or filter, and a suite
has few schedules, so the tab fetches `page=0&size=100` and shows one `ScheduleCard` per schedule, refetching after
each mutation. Cards follow the Metrics tab's `MetricCard` list rather than a grid: with one to a handful of
schedules a table is mostly empty space, and a card has room to say when it fires in words. Alternative: keep the
AG Grid with taller rows — rejected as still a table for a few items; infinite row model like Runs — rejected, no
sort/filter params to forward and `content` can be shorter than `size` when upstream schedules vanished, which
breaks infinite-scroll totals. Pause/resume replace the card from the returned schedule (no refetch needed);
create/edit/delete refetch.

**Words from the same shapes the presets write.** `getScheduleSummary` reuses `detectPreset`, so a card has wording
exactly when the modal would open it as a preset; every other cron shows its raw fields. The wording is built from
i18n keys with parameters, and the weekday and one-time date are formatted with the user's locale.

**One modal for create and edit.** `ScheduleModal` takes an optional schedule; pure helpers `to-schedule-request`
and `from-schedule` convert between form state and the DTO (trim, drop blank cron fields, default timezone `UTC`).
The max concurrency comes from the existing `getTestSuiteRunConfig` action, as in `RunModal`; the max number of
runs is enforced by the backend and surfaces as its validation message.

**No timezone choice in the modal.** A new schedule takes the viewer's zone from `Intl` (`UTC` if unavailable), since
the time the user types is read off their own clock; an edit keeps the stored zone untouched. The zone is shown next
to the time so it is never implicit. Avoids a long IANA select and a free-text field the backend would reject.

**Server layer in `TestSuitesApi`.** New methods and URL helpers sit beside the run methods, with matching server
actions in `test-suites/actions.ts`, because schedules are a sub-resource of a suite. Routes under
`/api/v1/schedules/{id}` need no suite id.

**Run history in a popup, paged server-side.** A card's History button opens `ScheduleHistoryModal`. Unlike the
schedule list, fires accumulate without bound (a per-minute cron), so its grid uses the
infinite row model with `PAGE_SIZE` blocks calling `GET /schedules/{id}/runs?page&size`, as the Runs tab does;
the endpoint has no sort or filter. A fire row routes to its run (`/runs/<testSuiteRunId>`) only when it has
one; the scheduler status only says whether the trigger call was accepted, so the live run status is its own
column. Alternative: a drill-down page — rejected as heavier than the "simple history" asked for.

**Status mapping.** `paused` maps directly to Paused/Active text; the UI does not try to distinguish an ended
trigger from a paused schedule since the API cannot.

## Risks / Trade-offs

- Frontend and backend flags disagree → tab shown but requests 404; the load failure shows the backend message and an
  empty state.
- List `totalElements` can count schedules omitted from `content` → the heading counts the loaded `content` only.
- Cron errors only surface on submit (scheduler-side validation) → the error notification carries the backend text;
  no client parsing to avoid drifting from APScheduler syntax.
- Old browsers without `Intl.DateTimeFormat().resolvedOptions().timeZone` → new schedules fall back to `UTC`.
- Next run time is rendered in the viewer's locale, while the cron is evaluated in the schedule's timezone → the
  timezone column is shown beside it.

## Migration Plan

Additive; no data migration. Deploy with `SCHEDULER_ENABLED` unset to keep behavior unchanged; operators enable it
together with the backend's `DIAL_SCHEDULER_ENABLED`. Rollback is removing the variable. Record the variable in
`docs/INFRA-CHANGELOG.md` and `.env.template`.

## Open Questions

None blocking. Whether a schedule's run config should expose retry/execution settings beyond concurrency is left for
a follow-up, matching the Run modal.
