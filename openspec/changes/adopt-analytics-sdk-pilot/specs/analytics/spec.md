## ADDED Requirements

### Requirement: SDK-backed analytics calls keep the envelope contract
The server API layer SHALL be able to reach the Analytics data-access service through the analytics client of `@epam/ai-dial-typescript-sdk`, via a single client instance per service host, created without any default token. Each call SHALL carry the caller's JWT as its own `authorization` header, taken from the API method's `token` argument, and SHALL send no `authorization` header for a caller without a token. Every SDK request SHALL be registered in the shared request registry for its duration, so that cancelling all requests on logout aborts it, and SHALL be sent with `cache: 'no-store'`. A host that is not an absolute http(s) URL SHALL be refused on first use with an error naming `DIAL_ANALYTICS_API_URL`.

An SDK-backed method SHALL resolve to the same `ServerActionResponse` the hand-written client produces for the same HTTP response: success is decided by the HTTP status alone; `etag` comes from the `etag` header and `requestId` from `traceparent`; a failure carries the service's own `error` as `errorHeader` and `message` as `errorMessage`; a 2xx body carrying an `error` field is a failure; a `text/plain` success body is returned as text; and a cancelled request resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }`. One known difference: a non-JSON success body that is not `text/plain` SHALL be returned as its raw text, while the hand-written client resolves it to `''`.

Every call to the service SHALL be SDK-backed: queries and their CSV exports, saved queries, tables with their schema, rows and access, pipelines, the catalog export and import, data sync and backfill (`AnalyticsDataApi`), dashboards (`DashboardsApi`), the sessions-source setting (`SessionsSourceApi`), the app-routes allowlist (`EnrichmentRoutesApi`), and the activity list and a single activity (`AnalyticsAuditApi`). One call SHALL stay on the hand-written client: the read of a revision snapshot, whose address is a service-relative URL taken from an activity record. The enrichment runner is a different service with no SDK client and is not covered by this requirement.

A method that takes a table, pipeline, saved-query or dashboard identifier SHALL URL-encode it before handing it to the SDK, which places a path parameter in the address as given. A caller's abort signal SHALL abort the SDK request, alongside the logout cancellation.

Three result shapes other than the parsed envelope SHALL match the hand-written client:

- a delete SHALL return its success body as text, unparsed;
- a file download (a query result as CSV, a catalog export) SHALL resolve to an envelope whose value holds the body as a blob, the file name from `content-disposition` (an empty string when the header is absent) and the total from the total-count header only when the service reports one;
- the activity list read for a page render SHALL resolve to the parsed body, to `undefined` when the service answers 403, and to `null` on any other failure or on cancellation.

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

#### Scenario: A name that is not a path segment is encoded
- **WHEN** an SDK-backed method is called for a table or pipeline whose name contains a slash or a space
- **THEN** the request address carries the name percent-encoded as one path segment

#### Scenario: The caller's signal reaches the request
- **WHEN** a query is run with an abort signal and the signal aborts
- **THEN** the signal the request was sent with is aborted

#### Scenario: A delete returns its body as text
- **WHEN** the service answers a delete with a 2xx status and a body
- **THEN** the envelope has `success: true` and the body as an unparsed string

#### Scenario: A download carries the file name and the total
- **WHEN** the service answers a CSV export with a `content-disposition` file name and a total-count header
- **THEN** the envelope's value holds the body as a blob, that file name and that total

#### Scenario: A download without a file name or a total
- **WHEN** the service answers a CSV export with neither header
- **THEN** the file name is an empty string and the value has no total

#### Scenario: A forbidden activity list read
- **WHEN** the service answers the activity list read for a page render with 403
- **THEN** the method resolves to `undefined`

#### Scenario: A failed activity list read
- **WHEN** the service answers the activity list read for a page render with any other non-2xx status, or the call is aborted
- **THEN** the method resolves to `null`

#### Scenario: A revision snapshot is read by the hand-written client
- **WHEN** a revision snapshot is read by the service-relative URL an activity record carries
- **THEN** the request goes to that URL under the service's `v1` segment, not through the SDK

#### Scenario: Settings calls are sent by the SDK
- **WHEN** the sessions-source setting or the app-routes allowlist is read or replaced
- **THEN** the request is sent by the SDK to `/v1/settings/sessions-source` or `/v1/settings/app-routes` on the service host, with the caller's token

#### Scenario: A setting that is not stored is still a success with no value
- **WHEN** the service answers the read of either setting with 404
- **THEN** the method resolves to `{ success: true }` with no value, as before

#### Scenario: A relative host names the variable
- **WHEN** an SDK-backed method runs on a client whose host is empty or not an absolute http(s) URL
- **THEN** it throws an error naming `DIAL_ANALYTICS_API_URL`
