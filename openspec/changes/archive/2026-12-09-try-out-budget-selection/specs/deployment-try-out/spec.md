# Spec Delta

## ADDED Requirements

### Requirement: The panel reads the budgets the admin holds

When the panel opens it SHALL read, with the admin's own token, the budgets Core lists for the signed-in admin
(`GET /v1/user/budgets`): each budget's id and display name, which one is the admin's default, and whether a
budget is mandatory. A failed read SHALL NOT block Try out: the budget control and its message are not shown, and
Core's own answer to the request stays the authority.

#### Scenario: Budgets read when the panel opens

- **WHEN** an admin opens the Try out panel
- **THEN** the budgets are read once with the admin's own token, alongside the interface lookup

#### Scenario: A failed read does not block Try out

- **WHEN** the budgets read fails
- **THEN** no budget control is shown and the admin can still send a request

#### Scenario: Send waits for the read

- **WHEN** the budgets have not been read yet
- **THEN** Send is disabled, and it is enabled once the read has finished, whether it succeeded or failed

### Requirement: Simple mode offers the budget that pays for the request

When the admin holds at least one budget, Simple mode SHALL show a Budget select listing each budget by display
name and id. The chosen budget SHALL be sent as the `X-DIAL-BUDGET` header. Where a budget is not mandatory the
select SHALL also offer "No budget", preselected, which sends no such header. Where it is mandatory there SHALL
be no such option, and the admin's default budget SHALL be preselected, or the first listed when there is no default.

#### Scenario: Budget chosen and sent

- **WHEN** the admin holds budgets `projA/eng-alice` and `projA/eng-bob`, picks `projA/eng-bob` and sends
- **THEN** the request carries `X-DIAL-BUDGET: projA/eng-bob`

#### Scenario: Optional budget defaults to none

- **WHEN** a budget is not mandatory and the admin holds budgets
- **THEN** the select shows "No budget" and a request sent as is carries no `X-DIAL-BUDGET` header

#### Scenario: Mandatory budget preselects the default

- **WHEN** a budget is mandatory and the admin's default budget is `projA/eng-alice`
- **THEN** the select has no "No budget" option, shows `projA/eng-alice`, and a request sent as is carries `X-DIAL-BUDGET: projA/eng-alice`

#### Scenario: Mandatory budget without a default preselects the first

- **WHEN** a budget is mandatory and the admin has no default budget
- **THEN** the first listed budget is selected and sent

#### Scenario: Select is addressable and locked while sending

- **WHEN** the admin opens Simple mode, or a request is in progress
- **THEN** the select is found by its label, and it is disabled while the request is in progress

#### Scenario: No select without budgets

- **WHEN** the admin holds no budget
- **THEN** no Budget select is shown

### Requirement: A budget header set in Advanced mode wins

The budget chosen in Simple mode SHALL NOT be listed among the Advanced headers. When an `X-DIAL-BUDGET` header
is entered in Advanced mode, whatever its letter case, it SHALL be sent and the Simple mode selection SHALL NOT.

#### Scenario: Advanced header overrides the select

- **WHEN** the admin selects `projA/eng-alice`, enters `X-DIAL-BUDGET: projA/eng-bob` under Advanced headers and sends
- **THEN** the request carries `projA/eng-bob` only

#### Scenario: Selection not listed in Advanced headers

- **WHEN** the admin selects a budget and switches to Advanced mode
- **THEN** the headers list does not contain `X-DIAL-BUDGET`

### Requirement: The panel explains an unsatisfiable mandatory budget

Where a budget is mandatory and the admin holds none, the panel SHALL say so, in place of the Simple mode form
controls that need one, and Send SHALL be disabled in Simple mode. A header `X-DIAL-BUDGET` in Advanced mode SHALL
still allow sending, because Core decides whether it is valid.

#### Scenario: Mandatory and no budget held

- **WHEN** a budget is mandatory and the admin holds none
- **THEN** the panel states that a budget is required and the admin holds none, and Send is disabled in Simple mode

#### Scenario: Advanced header still sends

- **WHEN** the same state applies and the admin enters an `X-DIAL-BUDGET` header in Advanced mode
- **THEN** Send is enabled

#### Scenario: Not mandatory and no budget held

- **WHEN** a budget is not mandatory and the admin holds none
- **THEN** no message is shown and Send behaves as before
