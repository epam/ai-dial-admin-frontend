# Spec Delta

## MODIFIED Requirements

### Requirement: Sync badge sits beside the validity badge
The sync badge SHALL render in the header status row after the breadcrumb copy control, in the same row as the validity badge and after it, with the spacing defined by the header status row. It SHALL NOT render on its own row. Where the sync badge applies but no validity badge does, it SHALL render alone in the row.

#### Scenario: Beside validity
- **WHEN** an entity has both a validity badge and a sync status
- **THEN** the sync badge is in the same row, to the right of the validity badge

#### Scenario: Without validity
- **WHEN** an entity has a sync status and no validity badge
- **THEN** the sync badge renders alone after the breadcrumb copy control
