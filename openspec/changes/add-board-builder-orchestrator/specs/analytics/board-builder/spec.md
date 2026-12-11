## Purpose

The AI board builder's server side: it turns a user's question into a custom dashboard in two reviewed
phases (Understand, Propose) by calling a builder and a critic application and checking every answer on
real data, then assembles the confirmed plan into a board (Build), streaming each result.

## ADDED Requirements

### Requirement: The board builder is configured by two deployment names

The system SHALL read the builder application's deployment from `DIAL_BOARD_BUILDER_DEPLOYMENT` and the
critic application's deployment from `DIAL_BOARD_CRITIC_DEPLOYMENT`, both declared in the environment
template as commented entries. With the builder unset, every phase request SHALL be answered with a
not-configured error and no model is called. With the critic unset, phases SHALL run without the critic step.

#### Scenario: Builder not configured

- **GIVEN** `DIAL_BOARD_BUILDER_DEPLOYMENT` is unset
- **WHEN** a client requests any phase
- **THEN** the stream carries a single error event saying the board builder is not configured
- **AND** no Core request is made

#### Scenario: Critic not configured

- **GIVEN** the builder is configured and `DIAL_BOARD_CRITIC_DEPLOYMENT` is unset
- **WHEN** a client requests the Propose phase
- **THEN** the phase runs the plan checks and returns its result without a critic call

### Requirement: A phase request is self-contained and runs under the user's identity

A phase request SHALL carry the phase (`understand`, `propose` or `build`), the user's message, and the
state: the confirmed output of earlier phases, or the current board when a saved board is updated. The
server SHALL keep no conversation of its own between requests. Every model call and every data check SHALL
be made with the requesting user's token, so the builder reads analytics data under that user's rights. An
unauthenticated request, when authentication is required, SHALL be refused before any model call.

#### Scenario: Propose receives Understand's confirmed output

- **WHEN** a client requests `propose` with the confirmed Understand output as state
- **THEN** the builder call receives that state together with the user's message and the phase

#### Scenario: Unauthenticated request

- **GIVEN** authentication is required and the request carries no user token
- **WHEN** a client requests a phase
- **THEN** the request is refused with an authentication error and no model is called

#### Scenario: A phase without its prerequisite state

- **WHEN** a client requests `build` with state that holds no confirmed Propose output
- **THEN** the request is refused with an invalid-request error and no model is called

### Requirement: Builder answers follow a versioned contract

The builder SHALL answer Understand and Propose with one fenced JSON block whose `contract_version` is
`"2"`, and the server SHALL read the last fenced JSON block of the answer, ignoring any text or line breaks
around it. An answer with no block, a block that is not valid JSON, a missing required field, or a different
contract version SHALL count as a failed attempt. A successful phase result SHALL contain:

- Understand: the question as it recurs, the board's name, description and form (`monitoring`, `goal`,
  `drivers` or `story`), the key facts (label and value), the board's period and compare, and the changed
  paths.
- Propose: a summary without numbers, the dimensions not split by, the changed paths, and one planned
  widget per sub-question that is already buildable: id, sub-question, view, data, filter, sort, compare,
  what it lets you see, title, description, an inline SQL query (or, for a widget kept from a saved board,
  its saved query), row limit and value settings. The server adds the sub-questions it dropped and the
  critic's notes, each naming the widget it is about or the plan as a whole.

The period SHALL be one of the relative ranges the dashboards offer, and compare one of the dashboards'
compare options.

#### Scenario: Prose before the block

- **WHEN** the builder answers with a sentence and blank lines followed by a valid fenced JSON block
- **THEN** the phase result is read from the block and the sentence is ignored

#### Scenario: No block in the answer

- **WHEN** the builder answers with prose only
- **THEN** the attempt fails with the reason that the answer holds no contract block and the phase is retried

#### Scenario: An older contract version

- **WHEN** the builder answers with `contract_version` `"1"`
- **THEN** the attempt fails with a contract-version reason

#### Scenario: A planned widget without SQL

- **WHEN** Propose returns a planned widget whose query has a name but no SQL
- **THEN** the attempt fails naming that widget

### Requirement: Plans are checked in code before the critic

After every Propose answer the server SHALL check, without a model (the number of widgets is not checked: a
plan has as many as its question needs):

- each widget's view is one the contract allows, and the chart type of its query fits its view;
- no summary, sub-question, title or description contains a conclusion or direction word from a fixed
  list, or a date, month name or year;
- every column a widget's SQL shows is aliased (no raw field name is an axis, value or label), and no widget
  splits by a column holding user hashes;
- widget ids are unique.

A widget kept from a saved query has no SQL to check and SHALL skip the query checks. A failed check SHALL
send the phase back to the builder with the failures as reasons.

#### Scenario: A direction word in a sub-question

- **WHEN** Propose returns the sub-question "Which models drove the growth?"
- **THEN** the plan check fails naming that sub-question and the direction word
- **AND** the phase is retried with that reason

#### Scenario: A raw field on an axis

- **WHEN** Propose returns a bar widget whose SQL selects `project_id` without an alias and uses it as the axis
- **THEN** the plan check fails naming the widget and the unaliased column

#### Scenario: A clean plan passes

- **WHEN** Propose returns four widgets with neutral sub-questions, allowed views and aliased SQL
- **THEN** the plan check passes and the critic step runs

### Requirement: The critic reviews what the checks cannot see

When the critic is configured, the server SHALL send it the question, the plan's sub-questions and the plan
after the plan checks pass. The critic's answer SHALL be read as a verdict (`pass` or `fail`) with issues,
each naming a target, a rule and a detail. The critic advises and never blocks: its first `fail` in a phase
SHALL send the phase back to the builder once with the issues as reasons, and every later `fail`, or a `fail`
on the last attempt, SHALL leave the plan as it is and return the issues as notes on the widgets they name
or on the plan as a whole. A critic issue SHALL NOT remove a widget and SHALL NOT end the phase with an
error. A critic call that errors, or an answer that cannot be read, SHALL NOT fail the phase: the result is
returned with a note that the critic did not review it.

#### Scenario: Critic finds a mismatch

- **WHEN** the critic answers `fail` with an issue on widget `w3` for the first time in the phase
- **THEN** the phase is retried with that issue as a reason

#### Scenario: Critic still disagrees after the retry

- **GIVEN** the critic already sent the plan back once
- **WHEN** it answers `fail` with an issue on widget `w3` again
- **THEN** the plan is returned with `w3` in it and the issue as a note on `w3`
- **AND** the builder is not called again for that issue

#### Scenario: Critic disagrees with the plan as a whole

- **GIVEN** the critic already sent the plan back once
- **WHEN** it answers `fail` with an issue about the plan as a whole
- **THEN** the plan is returned with the issue as a note on the plan, not as an error

#### Scenario: Critic is down

- **WHEN** the critic call returns a server error
- **THEN** the phase result is returned with a note that it was not reviewed

### Requirement: Propose checks every planned widget on real data

For every planned widget with SQL the server SHALL, under the user's token, run it the way the saved board
will. SQL that translates to the structured-query form SHALL run for the board's period. SQL that does not
translate (a subquery, a derived table or a join, which carries its own time window) SHALL run as written,
because that is how the board runs it; needing more history than one period holds is not a reason to reject
a widget. A widget whose run errors or returns no rows SHALL fail with that reason. The plan the user
confirms is therefore the board that gets saved.

#### Scenario: SQL with its own time window

- **WHEN** a planned widget's SQL uses a derived table with its own time window and does not translate
- **THEN** the server runs it as written
- **AND** the widget passes when the run returns rows

#### Scenario: SQL that does not run as written

- **WHEN** a planned widget's SQL does not translate and its run as written errors
- **THEN** that widget fails with the error the run returned

#### Scenario: A widget with no rows

- **WHEN** a planned widget's query runs and returns no rows
- **THEN** that widget fails with the reason that it returned no data

### Requirement: Failed phases are retried three times, then reported

A phase SHALL be attempted at most 3 times; each retry SHALL carry the previous attempt's reasons. In Propose,
a widget still failing a plan check or its data check after the third attempt SHALL be removed from the plan
and listed among the dropped sub-questions with its last reason, and the rest of the plan is returned; a
plan-check failure about the plan as a whole SHALL end the phase with an error event carrying the last
reasons. A note the critic left on a removed widget SHALL be removed with it. In Understand, a third failed attempt
SHALL end the phase with an error event carrying the last reasons.

#### Scenario: One widget keeps failing

- **WHEN** widget `w4` fails the data check on all three Propose attempts while the others pass
- **THEN** the plan holds the other widgets
- **AND** `w4`'s sub-question is listed as dropped with its last reason

#### Scenario: Understand never yields a valid answer

- **WHEN** three Understand attempts all lack a contract block
- **THEN** the stream ends with an error event carrying the last reason

### Requirement: Build assembles the confirmed plan without a model

A Build request SHALL carry the confirmed plan, and the server SHALL answer it without calling the builder,
the critic or the data checks: the board's period and compare come from the request state, the widgets are
the planned ones, and the dropped sub-questions are the plan's. The server SHALL place the widgets itself:
every widget takes a size the dashboard offers (single value 3 × 2; chart Medium 6 × 4, or Large 12 × 4 for
one chart left over; table 12 × 4) and rows are filled to 12 columns as far as those sizes allow. Small is
not used: it is too narrow for a chart's axis labels. It SHALL return each widget in the shape the dashboards
service stores, a chart view carried as the chart type in the widget settings, so the result saves unchanged.

#### Scenario: Build makes no model call

- **WHEN** a client requests `build` with a confirmed plan of two charts
- **THEN** the result arrives without a builder, critic or data call

#### Scenario: A built board is laid out without holes

- **WHEN** the confirmed plan holds four single values and two bar charts
- **THEN** the single values fill the first row and the two charts share the next row, each 6 columns wide

#### Scenario: A built board saves as returned

- **WHEN** the confirmed plan holds a bar chart widget
- **THEN** the built widget carries no `bar_chart` view and holds the bar chart type in its settings

### Requirement: A phase runs over a stream the client can stop

The server SHALL expose one streaming endpoint that runs a phase and emits, in order: progress events (a
short line such as calling the builder, checking the plan, reviewing, checking data, retrying), then exactly
one result event or one error event, then ends. A run that stops on an unexpected server error, such as an
unreachable analytics service, SHALL end with an error event rather than a stream without one. When the
client disconnects, the server SHALL stop the run and abort its in-flight model and data calls.

#### Scenario: The analytics service is unreachable during the data check

- **WHEN** a data check call throws because the analytics service cannot be reached
- **THEN** the stream carries an error event saying the phase stopped on a server error and closes

#### Scenario: Progress then result

- **WHEN** a client requests `propose` and the phase passes on the first attempt
- **THEN** the stream carries progress events followed by one result event and closes

#### Scenario: Client stops the run

- **WHEN** the client disconnects while the builder call is in flight
- **THEN** the server aborts that call and makes no further calls for the phase

### Requirement: An eval set measures the builder

The repository SHALL hold an eval set of typical questions, each with the expected board shape (form,
sub-question kinds, views, key facts it must name), and a script that runs every case through the phases
against the configured deployments in one command. The script SHALL report per case whether it passed,
which expectation failed, the attempts used, and the time and tokens the case took, and a total pass rate.

#### Scenario: Running the eval set

- **WHEN** the eval script runs against configured deployments
- **THEN** it prints one line per case with pass or fail, the failed expectation, attempts, time and tokens
- **AND** a final pass rate
