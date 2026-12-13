## ADDED Requirements

### Requirement: Platform interceptor legacy Responses endpoint
The platform interceptor Properties form SHALL expose the optional `responsesEndpoint` alongside the existing `endpoint`. Both fields SHALL accept HTTP(S) URLs only, and SHALL preserve their Core field names in `GET/PUT /v1/interceptors/platform/{name}`.

#### Scenario: Edit a Responses endpoint
- **WHEN** an admin enters a valid Responses endpoint and saves
- **THEN** the write contains `responsesEndpoint`, a success notification appears, and the value reappears on reload

#### Scenario: Invalid legacy endpoint
- **WHEN** an admin enters a plugin URL or an invalid HTTP(S) URL in either legacy endpoint field
- **THEN** the field shows an error and save is blocked

#### Scenario: Existing flat endpoint survives unrelated changes
- **WHEN** an interceptor already has `endpoint` and `responsesEndpoint` and the admin edits its description
- **THEN** both values remain unchanged in the write

### Requirement: Platform interceptor save and read-only behavior
The platform interceptor view SHALL retain its current save, discard, authorization, and error handling when editing routing. Core rejection SHALL show the returned error message and retain the draft; a successful save SHALL notify and refresh. Config-file interceptors and read-only administrators SHALL see routing without mutation controls.

#### Scenario: Core rejects a write
- **WHEN** Core rejects a routing save, including a 422 validation warning
- **THEN** an error notification shows the Core message and the edited draft remains available

#### Scenario: Read-only routing
- **WHEN** a read-only admin or a user opens a config-file interceptor
- **THEN** routing values remain visible and cannot be edited
