# Spec Delta

## MODIFIED Requirements

### Requirement: Footer version display in Core-only deployments
The system SHALL request the Core version when the shared content layout mounts and at the configured version-refresh interval, including when the Admin API is not configured. In a Core-only deployment, the System Properties page header SHALL display the retrieved Core version and SHALL remain display-only. The global footer SHALL NOT display versions.

#### Scenario: Core-only footer receives a version
- **WHEN** the Admin API is not configured and the Core-version action returns a detected version
- **THEN** the System Properties header displays that Core version without Admin-backend version information or version-edit controls

#### Scenario: Core-only footer refreshes the version
- **WHEN** the Admin API is not configured and the configured Core-version refresh interval elapses
- **THEN** the content layout requests the current Core version again

#### Scenario: Versions are not global
- **WHEN** a page other than System Properties is shown
- **THEN** the global footer does not display the Core version
