## ADDED Requirements

### Requirement: The builder is reachable only where it can work

The dashboard switcher SHALL offer **Build with AI** next to Create dashboard, opening the builder page.
The entry, the builder page and Update with AI on a saved board SHALL be shown only while custom
dashboards are available and the board builder deployment is configured; otherwise none of them SHALL be
rendered and the builder page SHALL answer as not found.

#### Scenario: Configured builder shows the entry

- **GIVEN** custom dashboards are available and the board builder deployment is configured
- **WHEN** the user opens the dashboard switcher
- **THEN** Build with AI is offered and opens the builder page on Start

#### Scenario: Unconfigured builder leaves no trace

- **GIVEN** custom dashboards are available and the board builder deployment is not configured
- **WHEN** the user opens the dashboard switcher or a saved dashboard
- **THEN** neither Build with AI nor Update with AI is shown
- **AND** opening the builder page answers as not found

### Requirement: Start takes one question

The builder SHALL open on Start: a heading asking what the board should answer, one question input with a
**Start** control, and three example questions that fill the input when chosen. Start SHALL be unavailable
while the input is blank. Starting SHALL run Understand with the question. The question input and the message
input of the later steps SHALL be the same prompt field as the query builder's AI prompt: the send control sits
inside the field, Enter sends and Shift+Enter starts a new line.

#### Scenario: An example fills the input

- **WHEN** the user chooses an example question
- **THEN** the input holds that question and Start becomes available

#### Scenario: Enter starts

- **WHEN** the user types a question and presses Enter
- **THEN** Understand runs with that question, and Shift+Enter only adds a line

#### Scenario: Start runs Understand

- **WHEN** the user enters a question and chooses Start
- **THEN** Understand runs with that question and the stepper shows Understand as the current step

### Requirement: A stepper shows the phase and the way back

From Understand on, the page SHALL show a stepper of Understand, Propose and Build, marking the current
step and the confirmed ones. Choosing a confirmed step SHALL show its last confirmed result again without
running anything; moving forward SHALL happen only through Next. Leaving an earlier step with Next SHALL
discard the results of later steps, because they were built on what changed.

#### Scenario: Going back shows the confirmed plan

- **GIVEN** the user is on Build after confirming Propose
- **WHEN** the user chooses Propose in the stepper
- **THEN** the confirmed plan is shown and no phase runs

#### Scenario: Next from an earlier step drops later results

- **GIVEN** the user went back from Build to Propose and corrected the plan
- **WHEN** the user chooses Next
- **THEN** Build runs again with the corrected plan

### Requirement: Every review takes corrections in its chat input

Each review (Understand, Propose) SHALL end with one chat input and the step's primary control. A message
SHALL be sent with the current phase and the full state, including the user's own changes, re-run the
current phase, and its answer SHALL replace the review. Build has no chat input: once the plan is
confirmed, the input and the primary control are hidden. The input SHALL hold no target chip, and no fact or
widget SHALL offer an inline editor.

#### Scenario: A correction in Understand stays in Understand

- **WHEN** the user sends "only production projects" on the Understand review
- **THEN** Understand runs again with that message and its new result replaces the review

#### Scenario: Build hides the chat input

- **WHEN** the user chooses Next on the Propose review
- **THEN** the chat input and the primary control are no longer shown

### Requirement: Understand shows how the question was read

The Understand review SHALL show Understood as, the board name and description, the key facts as label and
value pairs, and the four board forms — Monitoring, Goal, What drives the change, Story — with the picked
form highlighted and the others shown but not chosen. **Next** SHALL confirm the result and run Propose.

#### Scenario: The picked form is marked

- **GIVEN** Understand returned the form `drivers`
- **THEN** What drives the change is highlighted and exposed as the selected option

### Requirement: Propose shows the widget plan as cards

The Propose review SHALL show the summary and the dimensions not split by in one bar, then one card per
planned widget with its number, view, sub-question with what it lets you see beneath it, a sample picture
for that view, data, filter, sort and compare. The sample picture SHALL be a fixed coloured picture per view, the same for every
widget of that view, never the widget's data. Every card is a widget whose query the server already ran on
real data; sub-questions that could not be built SHALL be listed below the cards with their reasons. A
note the reviewer left SHALL be shown on the card of the widget it names, and a note about the plan as a
whole above the cards; a widget with a note stays in the plan until the user removes or changes it. A card
SHALL offer **Remove**, which takes the widget out of the plan without a phase call; Next SHALL be
unavailable while the plan is empty. **Next** SHALL confirm the plan and run Build.

#### Scenario: Widgets that could not be built are named before confirming

- **GIVEN** Propose dropped "When did costs change?" because its query returned no data
- **THEN** the review lists that sub-question with the reason below the cards

#### Scenario: A reviewer note stays with its widget

- **GIVEN** Propose returned widget 2 with the note "The query counts something else."
- **THEN** the card of widget 2 shows that note and the other cards show none
- **AND** Next is available

#### Scenario: Removing a widget changes only the plan

- **WHEN** the user removes widget 3
- **THEN** the card disappears, no phase runs, and the next request carries the plan without it

#### Scenario: An empty plan cannot be built

- **WHEN** the user removes every widget
- **THEN** Next is unavailable

### Requirement: Build saves the board and opens it

Build SHALL have no review of its own and no model call: it assembles the confirmed plan. The loader SHALL say
the board is being created (or saved, on an update) from the moment Build starts. When Build returns at least one widget, the board SHALL be saved in
the same run through the dashboards API as one dashboard — name and description from Understand, period and
compare from the header, the built widgets with their layout — and the browser SHALL open the saved
dashboard in view mode, so the loader turns straight into the board, with no Stop while it runs. Sub-questions the server dropped
SHALL be named in the confirmation. When Build returns no widget, nothing SHALL be saved and the dropped
sub-questions SHALL be shown with their reasons as a failed phase. A failed save SHALL show an error
notification and its reason with **Retry**, which saves the same board again without rebuilding it.

#### Scenario: A built board opens like any other

- **WHEN** the user chooses Next on the Propose review and Build returns widgets
- **THEN** the board is saved and the browser opens the new dashboard, which shows those widgets for the
  header's period and compare

#### Scenario: Dropped widgets are named

- **GIVEN** Build dropped "When did costs change?" because its query returned no data
- **THEN** the confirmation of the saved board names that sub-question

#### Scenario: Nothing built, nothing saved

- **GIVEN** Build returned no widgets
- **THEN** no dashboard is saved and the dropped sub-questions are shown with their reasons and Retry

#### Scenario: A failed save is retried without rebuilding

- **GIVEN** the dashboards API rejects the save
- **THEN** an error notification is shown with the reason and Retry
- **WHEN** the user chooses Retry
- **THEN** the same board is saved again and no phase runs

### Requirement: The board header follows the board

From Understand on, the header SHALL show the board name, the period and the compare taken from the latest
result. The user MAY change period and compare there; the change SHALL be kept as the user's own edit in
the state sent with the next request and saved with the board. While a phase runs,
the period and compare controls SHALL be hidden and only the board name stays.

#### Scenario: The header period is saved with the board

- **GIVEN** the Propose review is shown
- **WHEN** the user picks Last 7 days in the header and chooses Next
- **THEN** the saved board opens with Last 7 days

### Requirement: A running phase shows progress and can be stopped

When a phase starts, the stepper SHALL move to the step it produces at once, and that step SHALL show one
loader in place of its review: the server's current progress step in plain words (calling the builder,
checking the plan, reviewing, checking data) above a spinner. Only the
latest progress step SHALL be shown. A retry SHALL read as calling the builder again: the attempt number is
not shown. While it runs the chat input SHALL be blocked and a **Stop** control
SHALL take the place of the primary control. Stop SHALL cancel the request and return to the review that was shown before,
unchanged. A failed phase SHALL show its reasons in plain words with
**Retry**, which sends the same request again; the earlier review SHALL stay reachable.

#### Scenario: Progress is announced

- **WHEN** the server reports that it is checking data
- **THEN** that step is shown and announced to assistive technology

#### Scenario: A retry shows no attempt number

- **WHEN** the server reports a retry
- **THEN** the loader reads as asking AI and no attempt number is shown

#### Scenario: Next shows the next step loading

- **WHEN** the user chooses Next on the Understand review
- **THEN** the stepper shows Propose as current with a loader and the Understand review is no longer shown

#### Scenario: Stop keeps the previous review

- **GIVEN** Propose is running after a correction
- **WHEN** the user chooses Stop
- **THEN** the request is cancelled and the previous plan is shown unchanged

#### Scenario: A failed phase can be retried

- **GIVEN** Propose ended with an error naming a failed check
- **THEN** the reason is shown with Retry
- **WHEN** the user chooses Retry
- **THEN** the same request runs again

### Requirement: Update with AI reopens a saved board as its plan

Update with AI on a saved dashboard SHALL open the builder on the Propose step with that dashboard's widgets
shown as the plan's cards, in reading order, its name in the header and a chat input asking what to add or
change. The user MAY remove cards or send a correction, which runs Propose with the current plan and keeps
the widgets the message does not name. **Next** SHALL run Build as for a new board and write the same
dashboard back, keeping its id, visibility and owner; a dashboard changed by someone else meanwhile SHALL
fail the save with an error notification and Retry. **Cancel**, at the right end of the header where Update
with AI sits on the dashboard, SHALL leave the builder and open the saved dashboard unchanged.

#### Scenario: Update shows the saved board as the plan

- **WHEN** the user chooses Update with AI on a saved dashboard with three widgets
- **THEN** the Propose review shows those three widgets as cards and Next is available

#### Scenario: A correction keeps the rest of the board

- **WHEN** the user asks to add a widget for errors
- **THEN** Propose runs with the current plan and the new plan keeps the three widgets and adds one

#### Scenario: Next writes the same dashboard back

- **WHEN** the user chooses Next
- **THEN** the same dashboard opens with the new widgets and no new dashboard is created

#### Scenario: Cancel leaves the board unchanged

- **WHEN** the user chooses Cancel
- **THEN** the saved dashboard opens and nothing is written
