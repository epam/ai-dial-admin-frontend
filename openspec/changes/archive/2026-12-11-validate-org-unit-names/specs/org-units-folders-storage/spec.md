# Spec Delta

## MODIFIED Requirements

### Requirement: New unit
The page SHALL offer **New unit** in its header (and in the unit panel header). The dialog SHALL show the
parent, take `name` and optional `displayName`, and `POST /v1/org-units/public[/…]`. **New unit** SHALL be
disabled with "Units can only be created at the top of the shared space or in another unit." when the
selection is a plain folder that is not a direct child of `public`, and with "Units can be at most 4
levels deep." when the selection is a level-4 unit. The dialog SHALL validate the name before sending it and
SHALL keep the confirm action disabled while the name is invalid. A name is invalid when it contains any of
`: ; , = / \ { } % & "`, a control character (tab and null included) or a bidirectional-override character;
starts with `.`; ends with `.`; is `roles`, `role-assignments` or `rate` in any letter case; or exceeds 255
UTF-8 bytes. Surrounding whitespace SHALL be trimmed before the check. The error SHALL show next to the name
field only once a name has been typed, and for forbidden characters SHALL list the ones found. Core's errors
SHALL show next to the name field: 400 "Unit names can't contain these characters." for invalid characters, a
leading `.`, or a trailing space or `.`; 400 for reserved `roles`, `role-assignments`, `rate` as `"<name>" is
reserved. Choose another name.`; 409 for a sibling unit with that name in any case as `<parent> already has a
unit named <name>.`; 409 for an existing folder or item as `<parent> already has a folder named <name>. Choose
another name.`. A successful create SHALL reload the units, expand the parent and select the new unit.

#### Scenario: Create under a unit
- **WHEN** a unit is selected and the user submits name `US Risk`
- **THEN** a POST to that unit's path is sent with `{"name": "US Risk"}` and the new unit is selected

#### Scenario: Create at the top of the shared space
- **WHEN** `public/` is selected and the user submits a name
- **THEN** a POST to `/v1/org-units/public` is sent

#### Scenario: Disabled inside a plain folder
- **WHEN** the selection is `public/Handbook/models/` under no unit
- **THEN** New unit is disabled and its tooltip states units can only be created at the top of the shared
  space or in another unit

#### Scenario: Disabled at the deepest level
- **WHEN** a level-4 unit is selected
- **THEN** New unit is disabled and its tooltip states units can be at most 4 levels deep

#### Scenario: Name already used by a folder
- **WHEN** core answers 409 for an existing folder named `Policies`
- **THEN** the name field shows that the parent already has a folder named Policies and the dialog stays
  open

#### Scenario: Reserved name
- **WHEN** the user submits `roles`
- **THEN** the name field shows that `roles` is reserved

#### Scenario: Forbidden character in the name
- **WHEN** the user types `R&D`
- **THEN** the name field shows an error that lists `&`, the confirm action is disabled and nothing is sent

#### Scenario: Several forbidden characters
- **WHEN** the user types `A:B=C`
- **THEN** the error lists `:` and `=`

#### Scenario: Leading or trailing dot
- **WHEN** the user types `.hidden` or `Archive.`
- **THEN** the name field shows an error and the confirm action is disabled

#### Scenario: Reserved name is caught before sending
- **WHEN** the user types `Roles`
- **THEN** the name field shows that the name is reserved and nothing is sent

#### Scenario: Name too long
- **WHEN** the name is longer than 255 UTF-8 bytes
- **THEN** the name field shows an error and the confirm action is disabled

#### Scenario: Surrounding whitespace is trimmed
- **WHEN** the user types `  US Risk  `
- **THEN** no error is shown and `{"name": "US Risk"}` is sent

#### Scenario: No error before typing
- **WHEN** the dialog opens with an empty name
- **THEN** the name field shows no error and the confirm action is disabled
