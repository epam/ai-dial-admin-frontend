## ADDED Requirements

### Requirement: SDK-backed analytics calls keep the envelope contract
The server API layer SHALL be able to reach the Analytics data-access service through the analytics client of `@epam/ai-dial-typescript-sdk`, via a single client instance per service host, created without any default token. Each call SHALL carry the caller's JWT as its own `authorization` header, taken from the API method's `token` argument, and SHALL send no `authorization` header for a caller without a token. Every SDK request SHALL be registered in the shared request registry for its duration, so that cancelling all requests on logout aborts it, and SHALL be sent with `cache: 'no-store'`. A host that is not an absolute http(s) URL SHALL be refused on first use with an error naming `DIAL_ANALYTICS_API_URL`.

An SDK-backed method SHALL resolve to the same `ServerActionResponse` the hand-written client produces for the same HTTP response: success is decided by the HTTP status alone; `etag` comes from the `etag` header and `requestId` from `traceparent`; a failure carries the service's own `error` as `errorHeader` and `message` as `errorMessage`; a 2xx body carrying an `error` field is a failure; a `text/plain` success body is returned as text; and a cancelled request resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }`. One known difference: a non-JSON success body that is not `text/plain` SHALL be returned as its raw text, while the hand-written client resolves it to `''`.

The SDK-backed calls are the read and the replace of the sessions-source setting (`SessionsSourceApi`) and of the app-routes allowlist (`EnrichmentRoutesApi`). Every other call to the service SHALL stay on the hand-written client until a change of its own moves it.

#### Scenario: Clients for the same host share one SDK instance
- **WHEN** two analytics API clients are constructed for the same host
- **THEN** both use the same SDK instance

#### Scenario: Each call is authorized with its caller's token
- **WHEN** an SDK-backed analytics method is called with a user's token
- **THEN** the request carries `authorization: Bearer <that token>`

#### Scenario: Logout aborts an in-flight analytics call
- **WHEN** the request registry cancels all requests while an SDK call is in flight
- **THEN** the call is aborted

#### Scenario: A failure carries the service's own words
- **WHEN** the service answers an SDK-backed call with 422 and the body `{ "error": "validation_error", "message": "Unknown field" }`
- **THEN** the envelope has `success: false`, `status: 422`, `errorHeader: "validation_error"` and `errorMessage: "Unknown field"`

#### Scenario: Empty-body failure is still a failure
- **WHEN** the service answers an SDK-backed call with a non-2xx status and an empty body
- **THEN** the envelope has `success: false` and that status

#### Scenario: Cancelled call
- **WHEN** an SDK-backed call is aborted
- **THEN** it resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }` instead of throwing

#### Scenario: Settings calls are sent by the SDK
- **WHEN** the sessions-source setting or the app-routes allowlist is read or replaced
- **THEN** the request is sent by the SDK to `/v1/settings/sessions-source` or `/v1/settings/app-routes` on the service host, with the caller's token

#### Scenario: A setting that is not stored is still a success with no value
- **WHEN** the service answers the read of either setting with 404
- **THEN** the method resolves to `{ success: true }` with no value, as before

#### Scenario: A relative host names the variable
- **WHEN** an SDK-backed method runs on a client whose host is empty or not an absolute http(s) URL
- **THEN** it throws an error naming `DIAL_ANALYTICS_API_URL`
