## MODIFIED Requirements

### Requirement: Pipeline action failures report the service's own message

The Analytics data-access service reports a failure as `{status, error, message, path, method}`, where
`error` is a stable machine code and `message` names the specific violation and often the fix. Pipeline
actions — create, delete, save, enable/disable, and any listing re-fetch — SHALL surface that `message` to
the user as the service worded it, through the app's error notification, rather than substituting generic
text. Replacing it discards the most useful part of the response, and the codes involved
(`pipeline_validation_failed` at 422, `pipeline_conflict` at 409, `pipeline_access_denied` at 403,
`column_not_entitled` at 403, `write_column_not_allowed` at 422, `bad_request` at 400,
`unknown_pipeline` at 404) are not individually actionable in the UI in a way that generic text could
preserve.

A create or save rejection SHALL leave the form open with its values intact, so the operator can act on the
message without re-entering it.

#### Scenario: A validation rejection shows the service's message

- **WHEN** creation is rejected with a `pipeline_validation_failed` response
- **THEN** the message from the response is shown to the user as worded by the service
- **AND** the modal stays open with its values intact

#### Scenario: An unrecognised field is reported by name

- **WHEN** a request is rejected with `bad_request` naming a field the service does not recognise
- **THEN** the service's message, including the field name, is shown

#### Scenario: A forbidden sensitive column is reported as sent

- **WHEN** an action is rejected with `column_not_entitled`
- **THEN** the service's message is shown rather than a generic authorization error

### Requirement: A failed preview states its cause and the fix within reach

Each failure the preview endpoint documents SHALL be presented in the tab with its own state. The service's
message SHALL be shown as the service sent it, in a monospace block; the console SHALL NOT rewrite it.

- A **validation failure** — the declaration would not arm — SHALL read `Fix the declaration before previewing`,
  carry the message, and offer `Open Properties`. The service reports one problem at a time, so the state
  SHALL say that the next one, if any, appears after the fix. Where the message names a part of the
  declaration the console can open — the request template of an LLM enrichment, for instance — the state SHALL
  offer to open that part in place of `Open Properties`.
- A **budget refusal** SHALL read `The preview read exceeded its budget`, carry the message, and offer the
  actions that reach the fix: `Open group keys` for an aggregate, `Open inputs` for a row-by-row LLM
  enrichment, `Open member selection` for a group-trigger one, and `Open Properties` for each. It SHALL state
  that running again gives the same result, and the console SHALL NOT retry on its own.
- **Any other failure** — an unknown pipeline, a conflict, an unrecognised code — SHALL read `Preview failed`,
  carry the message and the code, and keep `Run again`.
- **No access** — a column the caller may not read, a row-confined caller, or a missing grant — SHALL replace
  the tab's content with an explanation of why the pipeline cannot be previewed, naming the column where the
  service does, and SHALL offer no `Run` control, because nothing on the page can fix it. The tab SHALL stay
  in place rather than disappear.
- **Storage unavailable** SHALL read `ClickHouse is currently unavailable`, state that no data could be read,
  and offer `Try again`.

An action that opens a part of the declaration SHALL switch to `Properties` and bring that section into view
without discarding a pending edit.

#### Scenario: A validation failure points at the declaration

- **GIVEN** a preview refused with `pipeline_validation_failed`
- **WHEN** the failure is presented
- **THEN** it reads `Fix the declaration before previewing` and shows the service's message
- **AND** `Open Properties` is offered

#### Scenario: A budget refusal offers the remedy for its kind

- **GIVEN** an aggregate preview refused with `pipeline_preview_budget_exceeded`
- **WHEN** the failure is presented
- **THEN** it reads `The preview read exceeded its budget` and shows the service's message
- **AND** `Open group keys` and `Open Properties` are offered
- **AND** no automatic retry is made

#### Scenario: A budget refusal on a group pipeline offers member selection

- **GIVEN** a group-trigger LLM preview refused with `pipeline_preview_budget_exceeded`
- **WHEN** the failure is presented
- **THEN** `Open member selection` is offered

#### Scenario: An unrecognised failure shows its code

- **GIVEN** a preview refused with a code the console has no state for
- **WHEN** the failure is presented
- **THEN** it reads `Preview failed` and shows the message and the code
- **AND** `Run again` is offered

#### Scenario: No access offers no run control

- **GIVEN** a preview refused with `column_not_entitled`
- **WHEN** the failure is presented
- **THEN** the tab explains that the pipeline reads a column the caller may not see, and names it
- **AND** no `Run` control is offered

#### Scenario: Storage down offers a retry

- **GIVEN** a preview refused with `clickhouse_unavailable`
- **WHEN** the failure is presented
- **THEN** it reads `ClickHouse is currently unavailable` and offers `Try again`

#### Scenario: Opening the declaration keeps a pending edit

- **GIVEN** a pending field edit and a budget refusal on the Preview tab
- **WHEN** the user activates `Open group keys`
- **THEN** `Properties` is selected and the group-keys section is brought into view
- **AND** the edited value is still presented

### Requirement: A refused model run states its cause

A model run the runner refuses SHALL leave any held result in place, dimmed, under the refusal, as a refused
preview does. The runner's message SHALL be shown as sent, in a monospace block, where the state carries one. The
console SHALL NOT retry on its own. Each refusal SHALL be presented as follows:

- `409 dry_run_in_progress`: the pipeline is already being run with the model, possibly by another admin; only one
  runs at a time. Offers `Run again with model`. A warning.
- `429 spend_budget_exhausted`: today's spend budget for the pipeline is used up and the model was not called;
  model runs count toward the same budget. Carries the message and offers `Open Runtime`. A warning.
- `429 dial_rate_limited`: the running pipeline is using every call its rate limit allows; a model run never waits
  behind it. Offers `Run again with model`. A warning.
- `422 pipeline_not_runnable`: the pipeline cannot run as declared, arming would fail the same way, and no model
  was called. Carries the message and offers `Open Properties`.
- `503 adas_unavailable` and `503 adas_contract_mismatch`: the sample could not be read and no model was called.
  Offers `Run again with model`. The two codes SHALL read the same to the user.
- A refusal the registry raised while the sample was read, passed through with the registry's status and code
  (`pipeline_validation_failed`, `pipeline_preview_budget_exceeded`, `column_not_entitled` and the
  other codes the preview documents): presented by the Preview tab's failure state for that code, as for a
  refused preview.
- `404 not_found` from the runner: the installation does not support model runs yet, and `Run preview` still
  works. The model-run control SHALL stay disabled for the rest of the detail view's life, and its description
  SHALL repeat the reason.
- Any other refusal: `Model run failed`, with the message and the code, keeping the control.

The console's text SHALL NOT name a backend service.

A failure inside the evaluation — including a rate limit reached after a paid call — is not a refusal. It arrives
as a `failed` evaluation and SHALL be presented by the Model result panel with the reply already paid for.

#### Scenario: A run already in flight elsewhere

- **GIVEN** a Preview tab holding a result
- **WHEN** a model run is refused with `409 dry_run_in_progress`
- **THEN** a warning says the pipeline is already being run with the model and offers `Run again with model`
- **AND** the held result stays presented, dimmed

#### Scenario: The daily budget is used up

- **WHEN** a model run is refused with `429 spend_budget_exhausted`
- **THEN** a warning says today's budget is used up and that the model was not called
- **AND** the service's message is shown and `Open Runtime` is offered

#### Scenario: A registry refusal reuses the preview's state

- **WHEN** a model run is refused with `pipeline_validation_failed` passed through from the registry
- **THEN** the tab presents `Fix the declaration before previewing` with the message and `Open Properties`

#### Scenario: An older runner disables the control

- **WHEN** a model run is refused with `404 not_found` by the runner
- **THEN** the tab states that model runs are not available on this installation yet and `Run preview` still works
- **AND** the model-run control stays disabled until the detail view is closed

#### Scenario: Both unavailability codes read the same

- **WHEN** a model run is refused with `503 adas_contract_mismatch`
- **THEN** the tab presents the same state as for `503 adas_unavailable`, offering `Run again with model`
