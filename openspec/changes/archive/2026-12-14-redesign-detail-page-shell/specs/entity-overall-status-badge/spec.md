# Spec Delta

## MODIFIED Requirements

### Requirement: Overall status badge in the entity header
The system SHALL render a validity badge in the entity header status row after the final breadcrumb's copy control, for every entity that reports a validity, from whichever source the entity carries:

- `_metadata.status` of `valid` or `invalid` (Core entities);
- `validityState.valid` (Applications and Keys);
- `valid` (test suites only; datasets carry the same field but SHALL NOT show a badge).

`valid` SHALL render a success-toned "Valid" badge and `invalid` an error-toned "Invalid" badge, each with a dot. The badge SHALL be rendered by the same header status row in `SimpleEntityHeader` and `AssetHeader`. An entity that reports no validity, or a `_metadata.status` other than `valid` / `invalid`, SHALL render no badge and no placeholder.

#### Scenario: Platform entity with a valid status
- **WHEN** a platform entity's detail view opens and `_metadata.status` is `valid`
- **THEN** a "Valid" badge is shown after Copy
- **THEN** no info icon is shown

#### Scenario: Platform entity with an invalid status
- **WHEN** a platform entity's detail view opens and `_metadata.status` is `invalid`
- **THEN** an "Invalid" badge is shown after Copy

#### Scenario: Application or key
- **WHEN** an Application or Key detail view opens and `validityState.valid` is `true` or `false`
- **THEN** a "Valid" or "Invalid" badge is shown after Copy

#### Scenario: Test suite
- **WHEN** a test suite detail view opens and `valid` is `true` or `false`
- **THEN** a "Valid" or "Invalid" badge is shown after Copy

#### Scenario: Dataset
- **WHEN** a dataset detail view opens, even though the dataset carries a `valid` flag
- **THEN** no validity badge is rendered

#### Scenario: Entity without a status
- **WHEN** a detail view opens for an entity that reports none of the sources above (for example a public application, a public toolset or a prompt)
- **THEN** no validity badge is rendered

#### Scenario: Unrecognised status value
- **WHEN** `_metadata.status` holds a value other than `valid` or `invalid` and no other source applies
- **THEN** no validity badge is rendered

#### Scenario: Both header types
- **WHEN** an entity that reports a validity is shown under `SimpleEntityHeader` and under `AssetHeader`
- **THEN** the badge renders identically in both
