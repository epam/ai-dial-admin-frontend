## MODIFIED Requirements

### Requirement: Key properties editing
The Properties tab SHALL display and allow editing of:
- `project` (text field)
- `owner` (optional contact text field)
- `secured` (boolean toggle)
- `allowedIpAddressRanges` (list of IP address range strings)

The `key` field SHALL NOT be displayed in properties (it is write-only). The `expiresAt`,
`keyGeneratedAt`, and `projectContactPoint` fields are dropped (not in Core's model).

#### Scenario: Edit key properties
- **WHEN** the user modifies the `project` or `secured` fields
- **THEN** the Save button becomes enabled and the discard button appears

#### Scenario: Save key properties
- **WHEN** the user clicks Save after editing properties only
- **THEN** the system sends a PUT via `assetApi.put` with the modified fields — the payload carries
  no `key` because the client never holds one in this flow (Core does not return it on reads), and
  Core's `mergePreservingOmittedSecrets` preserves the stored secret — and the system shows a
  success notification

## ADDED Requirements

### Requirement: Platform key owner contact
The system SHALL provide an optional free-form owner contact for Core-backed platform keys, separate from project. The contact is informational, not an authenticated identity. The UI SHALL accept a name, email or other non-empty string without email validation and SHALL NOT require a contact to create or save a key.

#### Scenario: Create a key with a contact
- **WHEN** an administrator enters `Team Operations` as the owner contact and creates a valid key
- **THEN** the key PUT includes `owner: "Team Operations"`, the normal success flow displays the generated secret, and reopening the key displays the contact

#### Scenario: Create without a contact
- **WHEN** an administrator leaves the owner contact empty and creates a valid key
- **THEN** the key PUT omits `owner` and the normal success flow displays the generated secret

#### Scenario: Edit an existing contact
- **WHEN** an administrator changes the owner contact on the Properties tab
- **THEN** Save becomes enabled and Discard appears
- **WHEN** the administrator saves the key successfully
- **THEN** the PUT contains the entered `owner`, the usual success notification is shown, and reopening the key displays the updated contact

#### Scenario: Clear an existing contact
- **WHEN** an administrator clears the owner input and saves the key
- **THEN** the PUT omits `owner`, Core clears the contact, and reopening the key shows an empty owner input

#### Scenario: Read-only administrator
- **WHEN** a read-only administrator opens a key with a contact
- **THEN** the contact is displayed in a disabled field

#### Scenario: A contact write fails
- **WHEN** a create or update containing an owner contact is rejected by Core
- **THEN** the existing error notification is shown and the entered contact remains available for correction or retry

### Requirement: Owner contact survives other key operations
The system SHALL retain an existing `owner` when writing a key for unrelated changes, rotating its secret or duplicating it. The JSON editor SHALL preserve or change the field according to the edited JSON. The key API replaces non-secret fields: omission or null clears the contact, whereas an explicit empty string is a value.

#### Scenario: Save unrelated key changes
- **WHEN** an administrator changes another key property or role and saves a key with an owner contact
- **THEN** any key PUT includes the unchanged owner contact

#### Scenario: Rotate a secret
- **WHEN** an administrator rotates the secret of a key with an owner contact
- **THEN** the key PUT includes the original owner contact and the new secret

#### Scenario: Duplicate a key
- **WHEN** an administrator duplicates a key with an owner contact
- **THEN** the new key PUT includes the source contact and a newly generated secret

#### Scenario: JSON editor retains a contact
- **WHEN** an administrator edits unrelated JSON on a key whose JSON contains an owner and saves
- **THEN** the key PUT includes the unchanged owner contact

#### Scenario: JSON editor clears or supplies an empty contact
- **WHEN** an administrator removes `owner` from JSON or sets it to null and saves
- **THEN** Core clears the contact
- **WHEN** an administrator sets `owner` to an empty string in JSON and saves
- **THEN** the PUT contains the empty string as the contact value
