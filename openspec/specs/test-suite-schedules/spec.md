# test-suite-schedules Specification

## Purpose
Defines the `Schedule` tab on the test suite page: when it is available (the `schedulerEnabled` feature flag), how
cron-scheduled runs are listed, created, edited, paused, resumed and deleted against the evaluation API, how the
timezone and run history are handled, and the accessibility of its controls.

## Requirements

### Requirement: Schedule tab availability
The system SHALL show a **Schedule** tab on the test suite page only when the `schedulerEnabled` feature flag is
on. `schedulerEnabled` SHALL be on only when evaluation is enabled and the `EVAL_SCHEDULER_ENABLED` environment
variable is truthy. When the flag is off, the tab SHALL NOT appear and no schedule request SHALL be issued.

#### Scenario: Flag on
- **WHEN** evaluation is enabled and `EVAL_SCHEDULER_ENABLED` is truthy and a user opens a test suite
- **THEN** the tab bar shows a Schedule tab after the Trends tab

#### Scenario: Flag off
- **WHEN** `EVAL_SCHEDULER_ENABLED` is unset or falsy
- **THEN** the tab bar shows no Schedule tab

#### Scenario: Evaluation disabled
- **WHEN** `EVAL_SCHEDULER_ENABLED` is truthy but evaluation is not enabled
- **THEN** `schedulerEnabled` is off

### Requirement: Schedule listing
The system SHALL list the suite's schedules as cards, one per schedule, under a heading with the schedule count and
the create action. A card SHALL show the name, the description when there is one, the schedule in words (for example
"Every day at 09:00"), the timezone, and the next run, created by and updated values when present. A card SHALL NOT
show a status label: whether a schedule is paused is conveyed by its Pause or Resume action and by the absence of a
next run. A schedule whose cron has no
wording (not exactly a preset's shape) SHALL show its raw cron fields (for example `hour=*/2, minute=0`) in place of
the wording; a preset-shaped schedule SHALL NOT show the raw cron. Next run SHALL be shown only for an active
schedule. Each card SHALL offer History, Pause (Resume when paused), Edit and Delete as buttons. The system SHALL
request the first 100 schedules (`size=100`).

#### Scenario: Active schedule
- **WHEN** a schedule has `paused=false` and a `nextRunTime`
- **THEN** its card shows the next run time formatted in the user's locale and a Pause action

#### Scenario: Paused schedule
- **WHEN** a schedule has `paused=true`
- **THEN** its card shows no next run and a Resume action instead of Pause

#### Scenario: Preset-shaped schedule
- **WHEN** a schedule's cron is `hour=9, minute=0`
- **THEN** its card says it runs every day at 09:00 and shows no raw cron

#### Scenario: Custom schedule
- **WHEN** a schedule's cron is `hour=*/2, minute=0`
- **THEN** its card shows that cron as `hour=*/2, minute=0`

#### Scenario: No schedules
- **WHEN** the suite has no schedules
- **THEN** the tab shows an empty state and the create action stays available

#### Scenario: Load failure
- **WHEN** loading the schedules fails
- **THEN** an error notification shows the backend message and the tab shows its empty state

### Requirement: Create and edit a schedule
The system SHALL let a user create a schedule from the tab and edit an existing one from its card, in a
modal with fields: name (required, max 255), description (max 2000), a frequency (One-time, Hourly, Daily, Weekly,
Monthly or Custom; default Daily at 09:00), number of runs (min 1) and
number of parallel test cases (min 1, capped by the maximum from the run configuration). The modal SHALL NOT offer a
timezone choice: a new schedule uses the viewer's IANA timezone (`UTC` when the browser cannot name it), an edited
one keeps its stored timezone, and the zone in use is shown next to the time (or the cron fields for Custom).

A preset frequency SHALL ask for a time (`HH:mm`) and, where it needs one, a date (One-time), a day of the week
(Weekly) or a day of the month (Monthly). The
request cron SHALL be built from those inputs: Hourly sets `minute`; Daily `hour` and `minute`; Weekly `dayOfWeek`
(`mon`..`sun`), `hour` and `minute`; Monthly `day`, `hour` and `minute`; One-time `year`, `month`, `day`, `hour` and
`minute`. Custom SHALL show the cron fields year, month, day, week, dayOfWeek, hour, minute and second (each max 64)
with the zone shown beside them. Switching from a preset to Custom SHALL fill the cron fields with the preset's cron.

The submit action SHALL be disabled until the name is non-blank, the schedule part is complete (the preset's inputs,
or at least one non-blank cron field for Custom) and the numeric fields are valid. Custom cron values SHALL be
trimmed and blank fields omitted from the request. Editing SHALL prefill the modal from the schedule and send a full
replacement; it SHALL NOT allow changing the suite. A stored cron SHALL open as a preset only when it has exactly the
fields that preset sets, each a plain number (or a weekday name); any other cron SHALL open as Custom unchanged.

#### Scenario: Create succeeds
- **WHEN** a user fills a name, keeps Daily at 09:00, and confirms
- **THEN** the system creates the schedule for the suite with hour `9` and minute `0`, closes the modal, shows a
  success notification and the new schedule appears in the list

#### Scenario: Weekly preset
- **WHEN** a user picks Weekly, Friday and 08:30
- **THEN** the request cron is `dayOfWeek=fri`, `hour=8`, `minute=30`

#### Scenario: One-time without a date
- **WHEN** a user picks One-time and has not chosen a date
- **THEN** the submit action is disabled

#### Scenario: No cron field
- **WHEN** the frequency is Custom and every cron field is blank
- **THEN** the submit action is disabled

#### Scenario: Backend rejects the schedule
- **WHEN** the backend answers with a validation error such as a malformed cron expression
- **THEN** the modal stays open and an error notification shows the backend message

#### Scenario: Edit prefill and save
- **WHEN** a user edits a schedule and changes the name
- **THEN** the modal opens with the stored values, and confirming sends all fields, including the stored timezone,
  and refreshes the list

#### Scenario: Edit a preset-shaped cron
- **WHEN** a user edits a schedule whose cron is exactly `hour=2`, `minute=0`
- **THEN** the modal opens as Daily at 02:00

#### Scenario: Edit any other cron
- **WHEN** a user edits a schedule whose cron is `hour=*/2` or sets a field no preset uses
- **THEN** the modal opens as Custom with those cron fields as stored

#### Scenario: Concurrency above maximum
- **WHEN** the parallel test cases value exceeds the maximum from the run configuration
- **THEN** the field shows an error and the submit action is disabled

### Requirement: Pause and resume
The system SHALL offer Pause on an active schedule and Resume on a paused one as card actions. After the action the
card SHALL reflect the schedule returned by the backend. A schedule that stays paused after Resume (its trigger has
no future fire time) SHALL keep showing Resume and no next run.

#### Scenario: Pause
- **WHEN** a user pauses an active schedule
- **THEN** its card shows no next run and the action becomes Resume

#### Scenario: Resume
- **WHEN** a user resumes a paused schedule
- **THEN** its card shows a next run time and the action becomes Pause

#### Scenario: Action fails
- **WHEN** pause or resume fails
- **THEN** an error notification shows the backend message and the card is unchanged

### Requirement: Delete a schedule
The system SHALL let a user delete a schedule from its card after a confirmation. On success the card SHALL
leave the list and a success notification SHALL show. Runs already started by the schedule SHALL be unaffected.

#### Scenario: Confirmed delete
- **WHEN** a user confirms deletion of a schedule
- **THEN** the system deletes it and the list no longer shows it

#### Scenario: Cancelled delete
- **WHEN** a user cancels the confirmation
- **THEN** no request is sent and the schedule remains

#### Scenario: Delete fails
- **WHEN** the backend rejects the deletion
- **THEN** an error notification shows the backend message and the schedule remains listed

### Requirement: Accessible schedule controls
Each schedule card SHALL be an `article` named after the schedule, and its action buttons SHALL have visible text
labels with their icons hidden from assistive technology. The paused state SHALL be conveyed by the text of the
Pause or Resume action, not color alone. Each
cron input SHALL have a visible label.

#### Scenario: Card actions by name
- **WHEN** a test locates a card by role `article` and its name, then the history, pause, edit and delete actions by
  role and accessible name inside it
- **THEN** each is found

### Requirement: Schedule run history
The system SHALL open a run history popup when a schedule card's History button is pressed. The popup SHALL list the
schedule's fires newest first with the columns started, finished, trigger status,
run and run status, loading them one backend page (`size=100`) at a time as the user scrolls. The trigger status
SHALL be shown as text. A fire that has a `testSuiteRunId` SHALL link to that run, and clicking its row SHALL route
to the run; a fire without one SHALL NOT be interactive.

#### Scenario: History button opens history
- **WHEN** a user presses History on a schedule card
- **THEN** a popup lists that schedule's fires

#### Scenario: Fire with a run
- **WHEN** a user clicks a fire row whose fire started a run
- **THEN** the app routes to that run

#### Scenario: Fire without a run
- **WHEN** a fire has no `testSuiteRunId` (failed, missed or in progress)
- **THEN** its row does not route anywhere

#### Scenario: No fires yet
- **WHEN** the schedule has never fired
- **THEN** the popup shows an empty state

#### Scenario: Further pages
- **WHEN** the schedule has more than 100 fires and the user scrolls past the first block
- **THEN** the next page is requested with the matching `page` value
