# Spec Delta

## ADDED Requirements

### Requirement: A role name with reserved URL characters resolves on the detail route
The system SHALL load `/platform-roles/{name}` for a role whose name contains reserved URL characters, a colon included, exactly as it loads a role with a plain name. The route segment SHALL be decoded the way `Assets > Models` decodes its own, and the decoded name SHALL be the one used for the Core read.

#### Scenario: A role name containing a colon opens
- **WHEN** a platform role named `team:admin` exists and a user opens it from the list or at `/platform-roles/team%3Aadmin`
- **THEN** the role's detail view is displayed
- **AND** it is not a not-found result

#### Scenario: A colon-free role is unaffected
- **WHEN** a user opens a platform role named `team-admin`
- **THEN** the detail view loads as before

### Requirement: Platform and file populations receive the same decoded name
The system SHALL use the same decoded name when it reads a role from the configuration-file population, whether through `?configFile=true` or the fallback after a platform 404, so a colon-bearing name is not found in one population and lost in the other.

#### Scenario: A file-defined role with a colon opens
- **WHEN** a role named `team:admin` is declared only in the Core configuration file and a user opens `/platform-roles/team%3Aadmin`
- **THEN** the platform read finds nothing and the file role is displayed read-only

#### Scenario: A confirmed absence still shows not found
- **WHEN** no role named `team:missing` exists in either population
- **THEN** the route shows not found
