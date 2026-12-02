## MODIFIED Requirements

### Requirement: Platform tab is a flat grid

The system SHALL render the Platform tab as a flat grid of entities with no folder tree, no folder-create,
rename-folder or move-to-folder control, and the row actions the entity already offers on the platform bucket
(create, duplicate where supported, delete, open in new tab). Writable listings SHALL offer a selection column and
bulk delete. Policy Assignments SHALL list every record as a row with a **Cost object** column, and SHALL
NOT render cost-object folders as rows or offer to delete a folder.

#### Scenario: Entities are direct rows

- **WHEN** a user opens the Platform tab of `/platform-routes`
- **THEN** all routes are shown as direct grid rows with no folder-expand affordance

#### Scenario: Policy rows show their cost object

- **WHEN** Core holds `daily-cap` and `team-a/team-cap` assignments and a user opens the Platform tab of `/platform-policy-assignments`
- **THEN** two rows are shown, and `team-cap` has `team-a` in its Cost object column while `daily-cap` has an empty Cost object cell
