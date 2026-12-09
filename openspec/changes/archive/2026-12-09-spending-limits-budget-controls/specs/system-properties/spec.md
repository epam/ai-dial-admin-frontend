# Spec Delta

## ADDED Requirements

### Requirement: Spending Limits tab exposes the budget switches

The Spending Limits tab SHALL render two switches after the default cost object: **Auto budget selection**
(`spendingLimits.autoBudgetSelection`) and **Budget mandatory** (`spendingLimits.budgetMandatory`). Each SHALL
have a visible label that is its accessible name and helper text stating what Core does when it is on. An absent
field SHALL be displayed at Core's default (`autoBudgetSelection` on, `budgetMandatory` off) without making the
page dirty. Both SHALL be disabled for a read-only admin.

#### Scenario: Switches reflect stored values

- **WHEN** the stored `spendingLimits` has `autoBudgetSelection` false and `budgetMandatory` true
- **THEN** the Auto budget selection switch is off and the Budget mandatory switch is on

#### Scenario: Absent fields show Core's defaults without going dirty

- **WHEN** the stored `spendingLimits` has neither field, or there is no `spendingLimits` at all
- **THEN** Auto budget selection is shown on and Budget mandatory off, and the page shows no unsaved-changes state

#### Scenario: Switches are addressable by label

- **WHEN** a user of assistive technology opens the Spending Limits tab
- **THEN** each switch is found by its label

#### Scenario: Switches are disabled for a read-only admin

- **WHEN** a read-only admin opens the Spending Limits tab
- **THEN** both switches are disabled and cannot produce a page edit

### Requirement: A save preserves every spending-limits field

A save SHALL send every `spendingLimits` field the read returned, including `autoBudgetSelection`,
`budgetMandatory` and any field the page does not model, with the edited fields changed and nothing else. A save
from another tab SHALL do the same.

#### Scenario: Editing the cost object keeps budget mandatory

- **WHEN** the stored `spendingLimits` has `budgetMandatory` true and the user changes the default cost object and saves
- **THEN** the update request body carries `budgetMandatory` true with the new default cost object

#### Scenario: Editing another tab keeps the budget switches

- **WHEN** the stored `spendingLimits` has `budgetMandatory` true and `autoBudgetSelection` false, and the user changes and saves the global interceptors list
- **THEN** the update request body carries both values unchanged

#### Scenario: A field the page does not model survives

- **WHEN** the stored `spendingLimits` contains a field this page does not model and the user saves any change
- **THEN** the update request body carries that field unchanged

### Requirement: The first edit materializes every spending-limits value

The first change to any Spending Limits control SHALL write `mode`, `defaultCostObject`,
`autoBudgetSelection` and `budgetMandatory` into the page state, a value still at its default
included. Discard SHALL restore the read values, or the displayed defaults when the blob had no `spendingLimits`.

#### Scenario: First edit materializes the budget switches too

- **WHEN** a user on a blob without `spendingLimits` changes only the mode to `shadow` and saves
- **THEN** the update request body carries mode `shadow`, default cost object `ORG`, `autoBudgetSelection` true and `budgetMandatory` false

#### Scenario: Toggling a switch materializes the rest

- **WHEN** a user on a blob without `spendingLimits` turns Budget mandatory on and saves
- **THEN** the update request body carries mode `off`, default cost object `ORG`, `autoBudgetSelection` true and `budgetMandatory` true

#### Scenario: Discard restores the budget switches

- **WHEN** a user toggles a switch and clicks Discard
- **THEN** both switches return to the values from the last read, or to Core's defaults when the blob had no `spendingLimits`

## MODIFIED Requirements

### Requirement: Read-only admin disables the spending-limit controls

The system SHALL disable every Spending Limits control for a read-only admin — the mode select, the default cost
object field and both budget switches — consistent with the Rate Limit Schedule tab. No typing, selection or
toggling SHALL produce a page edit.

#### Scenario: Controls are disabled for read-only admin

- **WHEN** a read-only admin opens the Spending Limits tab
- **THEN** the mode select, the default cost object field and both budget switches are disabled and cannot produce a page edit

### Requirement: Spending Limits controls are accessible

The mode select and default cost object field SHALL each have a visible label that is their accessible
name. The cost-object validation message SHALL be announced as an alert, and the `enforce` warning
SHALL be exposed as the mode select's description, separate from the select's label.

#### Scenario: Controls are addressable by accessible name

- **WHEN** a user of assistive technology opens the Spending Limits tab
- **THEN** the mode select and the default cost object field are each found by their label

#### Scenario: Validation and warning are announced

- **WHEN** the cost object becomes empty, or mode `enforce` is selected
- **THEN** the validation message is exposed with role alert, and the enforce warning is the mode select's accessible description and not part of its name
