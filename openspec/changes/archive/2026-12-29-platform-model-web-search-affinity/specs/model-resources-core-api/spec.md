## ADDED Requirements

### Requirement: Model resource web search affinity round-trips
The model resource API SHALL preserve the optional `webSearchAffinity` boolean when reading and writing a model asset. An absent field SHALL remain absent unless the administrator changes the setting. Turning the switch off SHALL set the field to false.

#### Scenario: Enable and save affinity
- **WHEN** an administrator enables affinity and saves a valid model asset
- **THEN** the Core model-resource write carries `webSearchAffinity: true`, and a subsequent read displays it as enabled

#### Scenario: Disable and save affinity
- **WHEN** an administrator disables affinity and saves a valid model asset
- **THEN** the Core model-resource write carries `webSearchAffinity: false`, and a subsequent read displays it as disabled

#### Scenario: Save unrelated edits on an older configuration
- **WHEN** an administrator saves unrelated changes to a model whose affinity field is absent
- **THEN** the write does not add the field

#### Scenario: Preserve an explicitly false value without changing the switch
- **WHEN** an administrator saves unrelated changes to a model whose affinity field is explicitly false
- **THEN** the write preserves that false value

## MODIFIED Requirements

### Requirement: Model resource create/update can be rejected with cross-reference validation warnings
The system SHALL surface DIAL Core's cross-reference validation failure (HTTP 422 with a `validationWarnings` array) as a recognizable error to the caller, rather than a generic failure. Core validates that every entry in the model's `interceptors` resolves as a key in the merged configuration's interceptor map (either a file entry's bare name or an API entry's canonical id), and that no upstream declares the same top-level key in both its `extraData` and its `secretExtraData`. Core's web search affinity configuration additionally requires an ID for every configured upstream when enabled. The frontend SHALL NOT rely on Core to reject a structurally unroutable model.

#### Scenario: An unresolvable interceptor reference is rejected with validation warnings
- **WHEN** `createModel` or `updateModel` is called with a model referencing an interceptor absent from Core's merged configuration
- **THEN** the action returns a recognizable error carrying the validation warnings, and no partial write is applied

#### Scenario: Overlapping upstream extra-data keys are rejected
- **WHEN** `createModel` or `updateModel` is called with an upstream whose `extraData` and `secretExtraData` share a top-level key
- **THEN** the action returns a recognizable error, and no partial write is applied

#### Scenario: A model with no endpoint is not rejected by Core
- **WHEN** `createModel` is called with a model carrying neither an endpoint nor upstreams
- **THEN** Core accepts the write, and the resulting deployment is registered but unroutable
