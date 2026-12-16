## ADDED Requirements

### Requirement: Import and upload at unit roots
The content-page file managers SHALL offer the existing Create menu's Import action in a writable organizational-unit root on the asset applications, toolsets, and prompts listings, and the existing Files upload action on the Files listing. The selected unit root SHALL be the destination. Existing import options, validation, progress, and result notifications SHALL apply as for an ordinary folder. The system SHALL NOT redirect the import to another folder.

#### Scenario: Asset import action at a writable unit root
- **GIVEN** a writable organizational-unit root is selected
- **WHEN** the user opens Create on the asset applications, toolsets, or prompts listing
- **THEN** the existing Import action is available alongside the existing create actions

#### Scenario: File upload action at a writable unit root
- **GIVEN** a writable organizational-unit root is selected
- **WHEN** the user opens Create on the Files listing
- **THEN** the existing Files upload action is available alongside the existing create actions

#### Scenario: Selected nested unit is the destination
- **GIVEN** a nested unit root is selected and the caller can write there
- **WHEN** the user submits an import or upload from its listing
- **THEN** the existing import or upload flow uses that exact root as its destination, applying the selected hierarchy or flat-import option

#### Scenario: Read-only caller
- **GIVEN** the selected unit root is not writable by the caller or the caller is a read-only admin
- **WHEN** the user opens the listing
- **THEN** its Create menu does not offer an import or upload action

#### Scenario: Import result reporting
- **WHEN** an import into a unit root completes or Core rejects any requested resource
- **THEN** the existing progress and success, partial-failure, or error notifications apply without redirecting the destination

#### Scenario: Other listings and folders
- **WHEN** a user opens another listing or selects an ordinary folder
- **THEN** its existing Create actions and unit-folder restrictions remain unchanged
