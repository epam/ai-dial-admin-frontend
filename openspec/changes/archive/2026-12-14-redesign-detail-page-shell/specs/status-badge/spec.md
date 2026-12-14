# Spec Delta

## MODIFIED Requirements

### Requirement: Header status row
The entity header SHALL render the status badges that apply to the entity in one row after the final breadcrumb's copy control. Badges SHALL sit in the row with a 20px gap. The row SHALL render nothing — no padding, no placeholder — when no badge applies, except for the reserved space required while a supported sync status is loading. Each badge SHALL be an independent element of the row, so that omitting one does not change how the others render. This SHALL hold for both `SimpleEntityHeader` and `AssetHeader`.

#### Scenario: Two badges
- **WHEN** an entity has a validity badge and a sync badge
- **THEN** both render after Copy in one row, validity first, 20px apart

#### Scenario: One badge
- **WHEN** an entity has only one applicable badge
- **THEN** it renders alone after Copy

#### Scenario: No badge
- **WHEN** no badge applies to the entity
- **THEN** no badge row is rendered

#### Scenario: Both header types
- **WHEN** the same badges are supplied to `SimpleEntityHeader` and to `AssetHeader`
- **THEN** the row renders identically in both
