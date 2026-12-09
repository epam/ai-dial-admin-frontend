# upstream-endpoints Specification

## Purpose

Defines the field-level rules of the shared upstream endpoint editor used by Models and Routes, so that every surface embedding it constrains the same inputs before anything is written to DIAL Core.

## Requirements

### Requirement: Tier input does not accept negative values
The upstream endpoint editor's `Tier` input SHALL have a minimum of `0`, so a user cannot enter a negative value by typing or by the field's stepper. An empty `Tier`, `0` and any positive value SHALL remain enterable.

#### Scenario: A minus sign is not accepted
- **WHEN** a user types `-1234` in an endpoint's `Tier` field
- **THEN** the field does not take the minus sign, so no negative value is entered

#### Scenario: Zero and positive tiers are accepted
- **WHEN** a user enters `0` or `3` in an endpoint's `Tier` field
- **THEN** the value is accepted

#### Scenario: An empty tier is accepted
- **WHEN** a user clears an endpoint's `Tier` field
- **THEN** the field stays empty and the entity can still be saved

### Requirement: The Tier minimum is shared by every surface that embeds the editor
The minimum SHALL hold identically on `Entities > Models`, `Entities > Routes`, `Assets > Models`, `Assets > Routes` and the interface endpoint row, because they render the same endpoint editor.

#### Scenario: Platform model upstream
- **WHEN** a user edits an existing platform model's upstream endpoint
- **THEN** the `Tier` field has a minimum of `0`
