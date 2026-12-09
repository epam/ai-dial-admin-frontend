# Spec Delta

## ADDED Requirements

### Requirement: The runner picker's options do not change when a runner is chosen
Choosing a runner in the `Assets > Applications` App Runner picker SHALL NOT alter any option the picker offers. Every option SHALL keep, for as long as the picker is shown, the `$id` it was listed with, regardless of the content `$id` resolved for the chosen runner.

#### Scenario: Apply does not rewrite the list
- **WHEN** a user picks a Platform runner whose resource name differs from its content `$id` and applies it
- **THEN** the form holds the content `$id`
- **AND** that runner's row in the picker still reads its resource name

#### Scenario: Apply then Discard keeps the runner available
- **WHEN** a user applies a runner, discards the edit, and reopens the picker
- **THEN** the runner is still listed
- **AND** the list is identical to what it was before the first pick

#### Scenario: The list survives repeated picks
- **WHEN** a user picks runner A, then runner B, then runner A again
- **THEN** each pick resolves against the same listed options and none is missing

### Requirement: A stored runner id the list does not carry shows as the value, with no selection
When the stored runner `$id` matches no listed option, the picker SHALL still show that stored value in the field, SHALL show no selected row when reopened, and SHALL offer no Open control. This is expected, not an error, and the user SHALL remain able to pick any listed runner.

#### Scenario: Reopening after selecting an edited-id runner
- **WHEN** a runner whose content `$id` differs from its listed name was applied and the user reopens the picker
- **THEN** the field shows the stored `$id`
- **AND** no row is selected and no Open control is shown
- **AND** every runner remains selectable

#### Scenario: A runner whose name equals its id stays selected
- **WHEN** the stored `$id` equals a listed option's `$id`
- **THEN** that row is selected when the picker opens
- **AND** the Open control is shown
