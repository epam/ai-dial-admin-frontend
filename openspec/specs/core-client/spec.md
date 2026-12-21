# core-client Specification

## Purpose
The transport contract every DIAL Core call made through `@epam/ai-dial-typescript-sdk` follows: one client per Core host, per-call authorization, logout cancellation, and a response mapping identical to the hand-written `CoreApi` path so callers cannot tell which one served them. Also names the calls that stay hand-written because the SDK cannot express them. Created by archiving change `adopt-core-sdk-pilot`, which moved `BucketApi.getBucket` and `CoreUtilityApi.getUserInfo` onto the SDK.
## Requirements
### Requirement: One SDK client per Core host with per-call authorization
The system SHALL reach DIAL Core through `@epam/ai-dial-typescript-sdk` via a single client instance per Core host, created without any default token. Each call SHALL carry the caller's JWT as its own `authorization` header, taken from the API method's `token` argument.

#### Scenario: Clients for the same host share one SDK instance
- **WHEN** two Core API clients are constructed for the same host
- **THEN** both use the same SDK instance

#### Scenario: Each call is authorized with its caller's token
- **WHEN** an SDK-backed Core method is called with a user's token
- **THEN** the request carries `authorization: Bearer <that token>`, and no other caller's token

### Requirement: SDK requests are cancellable, uncached, and JSON by default
Every SDK request SHALL register an abort controller in the shared request registry for its duration, so that cancelling all requests on logout aborts it. A signal supplied by the caller SHALL be combined with the registry's, so either one aborts the request. Every request SHALL be sent with `cache: 'no-store'` and SHALL default `Accept` to `application/json` when the call sets none.

#### Scenario: Logout aborts an in-flight Core call
- **WHEN** the request registry cancels all requests while an SDK call is in flight
- **THEN** the call is aborted and its controller is no longer registered

#### Scenario: A caller's own signal aborts only its request
- **WHEN** a caller passes an abort signal and aborts it
- **THEN** that request is aborted without cancelling other registered requests

### Requirement: Envelope responses match the existing Core client
An SDK-backed method that returns a `ServerActionResponse` SHALL produce the same envelope the existing Core client produces for the same HTTP response: success is decided by the HTTP status alone; `etag` comes from the `etag` header and `requestId` from `traceparent`; failure messages are normalized through the Core error normalizer whatever the body is (JSON, plain text, or empty); a 2xx body carrying an `error` field is a failure; a `text/plain` success body is returned as text and a non-JSON success body as its raw text; and a cancelled request resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }`. The success body of a `DELETE` SHALL be returned as its raw response text (`''` when the body is empty, including a `204`) and SHALL NOT be parsed as JSON, as the existing Core client does; for the same reason the `error`-field rule does not apply to a `DELETE`, so a 2xx `DELETE` whose body carries an `error` field is a success with that body as text.

#### Scenario: Empty-body failure is still a failure
- **WHEN** Core answers an envelope call with a non-2xx status and an empty body
- **THEN** the envelope has `success: false`, that status, and the status's fallback error message

#### Scenario: Cancelled envelope call
- **WHEN** an envelope call is aborted
- **THEN** it resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }` instead of throwing

#### Scenario: DELETE with an empty body succeeds
- **WHEN** Core answers a `DELETE` with `200` or `204` and an empty body
- **THEN** the envelope has `success: true` and `response: ''`

#### Scenario: DELETE success body stays text
- **WHEN** Core answers a `DELETE` with `200` and a JSON body such as `{"deleted":true}`
- **THEN** the envelope has `success: true` and `response` is the string `{"deleted":true}`, not a parsed object

#### Scenario: DELETE body with an error field is not parsed
- **WHEN** Core answers a `DELETE` with `200` and a JSON body that carries an `error` field
- **THEN** the envelope has `success: true` and `response` is that body as a string, as the existing Core client returns it

#### Scenario: Failed DELETE is a failure
- **WHEN** Core answers a `DELETE` with a non-2xx status, for example `412` for a stale etag
- **THEN** the envelope has `success: false`, that status, and the normalized error message

#### Scenario: Not-modified conditional read
- **WHEN** a conditional read sends `If-None-Match` and Core answers `304`
- **THEN** the envelope is the same one the existing Core client produces for that status: `success: false`, status `304`, the response `etag` kept and `requestId` taken from `traceparent`

### Requirement: Value responses match the existing Core client
An SDK-backed method that returns a value (not an envelope) SHALL resolve to the parsed body on success, `undefined` on a 403, and `null` on any other failure or when the request is cancelled. One known difference: a non-JSON success body that is not `text/plain` SHALL be returned as its raw text by the SDK-backed method, while the existing Core client resolves it to `''` on a value read, so that a truthiness guard still skips it (an HTML login page from a gateway, say). The envelope path returns the raw text in both clients.

#### Scenario: Forbidden value read
- **WHEN** Core answers a value call with 403
- **THEN** the method resolves to `undefined`

#### Scenario: Other failed value read
- **WHEN** Core answers a value call with any other non-2xx status, or the call is aborted
- **THEN** the method resolves to `null`

### Requirement: Calls the SDK cannot express stay on the hand-written client
Core calls the SDK cannot express SHALL stay on the hand-written Core client: `text/plain` reads, the project archive-size read, and the MCP client. The project archive-size read stays hand-written because it bounds the request with its own timeout and stops reading the body at a byte cap, and the SDK supports neither. The SDK-backed calls are `BucketApi.getBucket`, `CoreUtilityApi.getUserInfo`, the deployment lookups `CoreUtilityApi.checkDeploymentByName` and `CoreUtilityApi.getDeploymentById`, the global-settings read and write on `SettingsApi`, the eight publication operations of `CorePublicationsApi` (list, get, create, rule list, approve, reject, delete, update), the content get, metadata get, save and delete of `AssetApi` for the model, router, role, route, project key, interceptor, translator, plugin, application-type-schema, catalog-schema, policy, policy-assignment, package, prompt, conversation, alias, application and toolset resource types, and the resource move of `AssetApi` for every resource type, the toolset and external-service operations (`ToolsetOpsApi` discovered tools, allowed tools, sign-in and sign-out; `ExternalServiceOpsApi` sign-in and sign-out; `ExternalServiceConsentApi` grant and withdraw). The admin-consent status read, grant and withdraw of `AdminConsentApi` are SDK-backed as well. So are the skill and project operations (resource metadata, folder listing, files listing, file upload, resource create, grouping-folder create, manifest read, file download and preview, file delete, resource delete, grouping-folder delete) and the file operations of `FilesCoreApi` (metadata, upload, delete, download and preview). The catalog-schema reads of `CatalogSchemasApi` (list and by-id), the resolved application-type-schema read of `AppRunnerSchemaApi` and the config-file reads of `ConfigFileApi` (listing and by-name, for every readable type) are SDK-backed too, each resolving to the same envelope as before. The query assistant's chat completion (`QueryAssistantApi.chatCompletion`) is SDK-backed as well, a non-streamed request resolving to the same envelope as before. The per-resource enrichment calls a publication makes (asset get and put, file, skill and project metadata, file upload) are not publication operations and stay on their own clients.

#### Scenario: The plain-text Core version read is unchanged
- **WHEN** the current Core version is requested
- **THEN** it is fetched by the hand-written client with `Accept: text/plain`, not through the SDK

#### Scenario: Publication operations are SDK-backed
- **WHEN** any of the eight publication operations runs
- **THEN** it is sent by the SDK to the Core host with the caller's token, not by the hand-written client

#### Scenario: Publication enrichment stays on its own clients
- **WHEN** a publication is resolved and its resources are enriched
- **THEN** the asset, file, skill and project lookups are made by their existing clients, not through the publication SDK calls

#### Scenario: Model asset operations are SDK-backed
- **WHEN** a model's content, metadata, save or delete is requested through the asset client
- **THEN** it is sent by the SDK to the Core host with the caller's token, not by the hand-written client

#### Scenario: Platform configuration asset operations are SDK-backed
- **WHEN** the content, metadata, save or delete of a router, role, route, project key, interceptor, translator, plugin, application-type schema or catalog schema is requested through the asset client
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path and query the hand-written client used, not by the hand-written client

#### Scenario: Policy asset operations are SDK-backed
- **WHEN** the content, metadata, save or delete of a policy or a policy assignment, at the root or under a cost-object folder, is requested through the asset client
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path and query the hand-written client used, with the cost-object folder and the name in the path as before, not by the hand-written client

#### Scenario: Folder-nested asset operations are SDK-backed
- **WHEN** the content, metadata, save or delete of a prompt, a conversation or an alias, at the root of a bucket or inside a folder, is requested through the asset client
- **THEN** it is sent by the SDK to the Core host with the caller's token, with the first path segment as the bucket and the rest as the path, to the same method, path and query the hand-written client used, not by the hand-written client, except that a bare bucket path is sent with a trailing `/`

#### Scenario: An empty bucket is rejected
- **WHEN** an alias, application or toolset content, metadata, save or delete is requested with an empty path
- **THEN** no request is sent and the call rejects naming the resource type

#### Scenario: Application and toolset asset operations are SDK-backed
- **WHEN** the content, metadata, save or delete of an application or a toolset is requested through the asset client for a path in the platform bucket, a custom bucket, or a folder of a custom bucket
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path, query and conditional headers the hand-written client used, not by the hand-written client; a path whose first segment is `platform` reaches the platform operation with the remaining path, and any other first segment is the bucket of the custom operation, except that a bare bucket path is sent with a trailing `/`

#### Scenario: A resource move is SDK-backed
- **WHEN** a resource of any type, including a file, a project or a skill, is moved through the asset client
- **THEN** it is sent by the SDK as a `POST` to the Core resource-move endpoint with the encoded prefixed source and destination URLs and the overwrite flag, and the caller receives the same success or failure result as before

#### Scenario: A type with no SDK operation is rejected
- **WHEN** the content, metadata, save or delete is requested through the asset client for a resource type that has no SDK operation, such as a file, a skill or a project
- **THEN** no request is sent and the call fails naming the resource type

#### Scenario: Toolset operations are SDK-backed
- **WHEN** a toolset or application's discovered tools or allowed tools are read, or a toolset is signed in to or out of
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path and body the hand-written client used, not by the hand-written client; a platform-bucket id is sent as the bare name with no resource-type prefix, and any other id as the prefixed path

#### Scenario: External-service operations are SDK-backed
- **WHEN** an external service is signed in to or out of, or consent for an application's external service is granted or withdrawn
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path and body the hand-written client used, with each path segment of the application path encoded once and `/` kept, not by the hand-written client

#### Scenario: Admin-consent operations are SDK-backed
- **WHEN** an application's admin-consent status is read, granted or withdrawn
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path and body the hand-written client used, not by the hand-written client; a platform application is addressed by its bare name and any other by `applications/{path}`, with each path segment encoded once and `/` kept, and a grant body of `{ resources: [{ url, access }] }` sent as `application/json`; two exceptions are accepted: the bodiless status read and withdraw carry no `Content-Type`, where the hand-written client sent `application/json`, and a dot-segment in the path is resolved before sending (`applications/public/a/./b` is sent as `applications/public/a/b`, `applications/public/a/../b` as `applications/public/b`), as a `fetch` of the same string URL resolves it

#### Scenario: A consent status without a record reads as not consented
- **WHEN** Core answers the admin-consent status read without a `consented` value
- **THEN** the status the caller receives has `consented: false`

#### Scenario: A granted resource without a url or access keeps its entry
- **WHEN** Core answers the admin-consent status read with a granted resource that has no `url` or no `access`
- **THEN** the caller receives that resource with an empty path or an empty access list, in Core's order, and every access value Core sent, including `SHARE`, is passed through unchanged

#### Scenario: Skill, project and file operations are SDK-backed
- **WHEN** a skill's or project's metadata, folder listing, file upload, resource create, grouping-folder create, file delete, resource delete or grouping-folder delete runs, or a file's metadata, upload or delete runs
- **THEN** it is sent by the SDK to the Core host with the caller's token, to the same method, path, query and conditional headers (`If-Match`, `If-None-Match: *`) the hand-written client used, with each path segment encoded once and `/` kept and the first segment as the bucket, not by the hand-written client; three exceptions are accepted: a bodiless `GET` or `DELETE` carries no `Content-Type`, where the hand-written client sent `application/json`; a path that is only a bucket is sent with a trailing `/`; and a dot-segment in the path is resolved before sending

#### Scenario: A complex-resource files listing is sent with a trailing slash
- **WHEN** the files of a skill or project at `public/my res` are listed
- **THEN** the SDK sends `GET {core}/v2/metadata/{skills|projects}/public/my%20res/files/?recursive=true`, and each file name is still returned relative to the resource root; a row without a `url` is named by its `name`, a row with neither is skipped, and a 200 answer whose body is not JSON is an empty list

#### Scenario: A multipart upload keeps its form body
- **WHEN** a file is uploaded to a skill, project or the files storage, or a skill or project is created
- **THEN** the request is a `PUT` whose `Content-Type` is `multipart/form-data` with a boundary and whose body is the form with a single `file` part, and no `application/json` content type is sent

#### Scenario: A streamed download is passed through
- **WHEN** a file, skill file or project file is downloaded or previewed and Core answers 2xx
- **THEN** the request is sent by the SDK with `Accept: */*`, and the response streams Core's body unread, takes the file name from Core's `Content-Disposition` (or the requested name when absent), uses `attachment` with that name for a download and `inline` for a preview, and applies the preview content-type rules (a `.md` file as `text/plain; charset=utf-8`, a missing or `application/octet-stream` type replaced by the file's own)

#### Scenario: A failed streamed download forwards the status
- **WHEN** Core answers a download or preview with a non-2xx status such as 403, 404 or 500
- **THEN** the response has that status and no body

#### Scenario: A streamed download whose request fails answers 502
- **WHEN** the request for a file, skill file or project file download or preview fails before any response because it is aborted (logout or the caller's own signal) or because of a network error other than a timeout (connection refused, DNS failure, a reset socket)
- **THEN** the response has status `502` and no body, instead of a promise that never settles

#### Scenario: A streamed download whose request times out answers 504
- **WHEN** the request for a file, skill file or project file download or preview times out before any response: a `TimeoutError`, or a connect, headers or body timeout reported by the platform's `fetch`
- **THEN** the response has status `504` and no body, instead of a promise that never settles

#### Scenario: A manifest is read as raw text
- **WHEN** a skill's or project's manifest is read and Core answers 2xx with a body that is valid JSON, served as `text/markdown`
- **THEN** the envelope has `success: true`, the body as its unparsed string in `response`, and the `etag` header; a non-2xx answer is a failure normalized through the Core error normalizer that also carries `requestId` from `traceparent`, which the hand-written manifest read omitted

#### Scenario: The project archive-size read stays hand-written
- **WHEN** the file sizes of a project archive are read
- **THEN** the request is sent by the hand-written client with its own timeout and a byte-capped body read, not through the SDK

#### Scenario: Catalog-schema and app-runner-schema reads are SDK-backed
- **WHEN** the catalog schemas are listed, or a catalog schema or a resolved application-type schema is read by its `$id`
- **THEN** the SDK sends `GET {core}/v1/catalog_schemas/schemas`, `GET {core}/v1/catalog_schemas/schema?id=` or `GET {core}/v1/application_type_schemas/schema?id=` with the caller's token, the id encoded once for the query string, and the call resolves to the same `ServerActionResponse` envelope as before; a bodiless `GET` carries no `Content-Type`, where the hand-written client sent `application/json`

#### Scenario: Config-file reads are SDK-backed per type
- **WHEN** the names of a readable config-file type are listed, or one entity of it is read by name
- **THEN** the SDK sends `GET {core}/v1/admin/config/file/{type}` or `GET {core}/v1/admin/config/file/{type}/{name}` with the name encoded once, every readable type resolving to its own operation, and the `ConfigFileReadResult` outcomes are unchanged

#### Scenario: A non-readable config-file type is refused without a request
- **WHEN** a config-file type outside the readable set, such as `keys`, is listed or read
- **THEN** a `TypeNotReadable` failure is returned and no request is sent

#### Scenario: A config-file listing without an items array is a contract violation
- **WHEN** Core answers a config-file listing with a body that has no `items` array, including a non-JSON body
- **THEN** the result is a `RequestFailed` failure, not an empty population

#### Scenario: Query-assistant chat completion is SDK-backed
- **WHEN** the query assistant's chat completion is requested for a deployment
- **THEN** the SDK sends `POST {core}/openai/deployments/{deployment}/chat/completions?api-version=2024-10-21` with the caller's token, `Content-Type: application/json`, the deployment encoded once with `encodeURIComponent` (a `/` in it is sent as `%2F`, unlike the paths that keep `/`), and the body `{ messages, stream: false }`, and the call resolves to the same `ServerActionResponse<ChatCompletionResponse>` envelope as before

#### Scenario: A failed query-assistant completion keeps its envelope
- **WHEN** Core answers the chat completion with a 403, 404 or 500
- **THEN** the caller receives `{ success: false, status, errorMessage, errorHeader, requestId, etag }` with Core's message and the `requestId` from `traceparent` (`undefined`, where the hand-written client gave `null`, when Core sends none), and an aborted request resolves to `{ success: false, status: 0, errorMessage: 'Request cancelled' }`

#### Scenario: A completion body carrying an error is a failure
- **WHEN** Core answers the chat completion with a `200` body that has an `error` field
- **THEN** the caller receives a failure envelope with status `200` and the body's `message`, not a success

### Requirement: Callers can add request headers without losing authorization
An SDK-backed method SHALL be able to send extra request headers, such as `If-Match` or `If-None-Match`, alongside the caller's `authorization` header. Extra headers SHALL be added to the request and SHALL NOT remove, replace, or supply `authorization`, whatever their casing. A header the method does not set SHALL NOT be sent.

#### Scenario: Extra header travels with the token
- **WHEN** an SDK-backed method sends `If-None-Match: "abc"` for a caller with a token
- **THEN** the request carries both `authorization: Bearer <that token>` and `If-None-Match: "abc"`

#### Scenario: Extra header cannot displace authorization
- **WHEN** an SDK-backed method passes an extra header named `Authorization` (any casing) for a caller with a token
- **THEN** the request carries exactly one authorization value, the caller's own

#### Scenario: Extra header cannot supply authorization
- **WHEN** an SDK-backed method passes an extra header named `authorization` for a caller with no token
- **THEN** the request carries no `authorization` header

#### Scenario: Unset conditional header is omitted
- **WHEN** an SDK-backed write has no etag to send
- **THEN** the request carries no `If-Match` header

### Requirement: Global settings are read and written conditionally through the SDK
The global-settings singleton SHALL be read and written through the SDK on the `platform` bucket's `global` entry. A read SHALL send `If-None-Match` only when the caller gives a real etag, and SHALL send no `If-None-Match` for `DEFAULT_ETAG` (`*`) or an empty etag, so a plain read cannot be answered with 304; a write SHALL send `If-Match` with the etag when one is given — including `DEFAULT_ETAG`, sent as `If-Match: *` to assert the settings already exist — and no `If-Match` when the etag is undefined, which makes it a create. The envelope SHALL match the existing Core client for every outcome: a read of a settings blob that does not exist yet is a failure with status 404; a write rejected by a stale etag is a failure with status 412; and the response `etag` is the `etag` header. Metadata fields `name` and `status` SHALL be omitted from the settings a read returns, and every other field SHALL be kept so that a save writes back what the read returned.

#### Scenario: Plain read sends no If-None-Match
- **WHEN** the settings are read with `DEFAULT_ETAG`
- **THEN** the request carries no `If-None-Match` header

#### Scenario: Read with a real etag is conditional
- **WHEN** the settings are read with etag `"e1"`
- **THEN** the request carries `If-None-Match: "e1"`

#### Scenario: Read before any override exists
- **WHEN** Core answers the settings read with 404
- **THEN** the envelope has `success: false` and `status: 404`, so callers can tell "no override yet" from an error

#### Scenario: Write with a current etag
- **WHEN** the settings are saved with etag `"e1"`
- **THEN** the request carries `If-Match: "e1"` and the envelope carries the new `etag` header

#### Scenario: Update of existing settings with DEFAULT_ETAG
- **WHEN** the settings are saved with `DEFAULT_ETAG`
- **THEN** the request carries `If-Match: *`

#### Scenario: Create when no settings exist
- **WHEN** the settings are saved with an undefined etag
- **THEN** the request carries no `If-Match` header

#### Scenario: Write with a stale etag
- **WHEN** Core answers a settings save with 412
- **THEN** the envelope has `success: false` and `status: 412`

#### Scenario: Unmodelled settings survive a round trip
- **WHEN** Core returns settings containing `name`, `status`, and a field admin does not model
- **THEN** the read omits `name` and `status`, keeps the unmodelled field, and a save of that value sends the unmodelled field and neither `name` nor `status`

### Requirement: Asset operations are dispatched per resource type
The asset client SHALL send a resource type's content get, metadata get, save and delete through the SDK. A request through the SDK SHALL reach Core at exactly the URL and with exactly the query parameters, conditional headers and body the hand-written client sent for the same input. Each path segment SHALL be percent-encoded exactly once, as the hand-written client does, with `/` kept, and the SDK SHALL add no further encoding; so a name that already contains an escape such as `%20` is sent as `%2520`, exactly as before. Query parameters SHALL be sent in the same order as before, with `recursive` always present on a metadata read, and each SHALL decode to the same value as before; their bytes SHALL match the hand-written request except that a space is sent as `%20` instead of `+` and `~ ! ' ( )` are left unencoded. A type that has no SDK operation SHALL fail with an error that names the type, before any request is built. A `403` on a content or metadata read SHALL resolve to `undefined`, any other failure to `null`.

#### Scenario: A model path reaches Core unchanged
- **WHEN** the metadata of a platform model is read with `recursive` and a continuation token
- **THEN** the request is `GET /v1/metadata/models/platform/` with the query string `recursive=…&token=…`, identical to the hand-written request byte for byte for a token that contains `+`, `/`, `=` or non-ASCII characters
- **AND** for a token that contains a space or `~ ! ' ( )` the `token` parameter decodes to the same value as in the hand-written request

#### Scenario: A single model's metadata path
- **WHEN** the metadata of one platform model is read by name
- **THEN** the request is `GET /v1/metadata/models/platform/{name}` with `recursive=false`, identical to the hand-written request

#### Scenario: Special characters reach Core exactly as before
- **WHEN** a model named with `%`, `+`, `?`, `#`, a space, a non-ASCII letter, an existing `%20` or a nested `/` is read, written or deleted
- **THEN** each request path equals the one the hand-written client built for that name (for example `100%` is sent as `100%25`, `a+b` as `a%2Bb`, `q?x#y` as `q%3Fx%23y`, `m%20n` as `m%2520n`), whatever path normalization the SDK applies to its own input

#### Scenario: Empty and folder paths keep their shape
- **WHEN** model metadata is read with an empty path, with the path `platform/`, or with a path that ends in `/`
- **THEN** the first two requests are `GET /v1/metadata/models/platform/` (the root listing) and the third keeps its trailing `/`, each identical to the hand-written request

#### Scenario: Content and write paths are not stripped
- **WHEN** a model content read, save or delete is made for a name that begins with `platform/`
- **THEN** that segment is sent as part of the name, and only the metadata read strips a leading `platform/`

#### Scenario: A create does not overwrite
- **WHEN** a model is saved without an etag and without the override flag
- **THEN** the request carries `If-None-Match: *`; with an etag it carries `If-Match` with that etag and no `If-None-Match`

#### Scenario: Forbidden and failed reads
- **WHEN** Core answers a model content or metadata read with `403`, or with another failure
- **THEN** the read resolves to `undefined` for the `403` and `null` for the other failure

#### Scenario: An unrouted type fails loudly
- **WHEN** a content request names a resource type that has no SDK operation
- **THEN** the call fails with an error that names that type instead of requesting a malformed URL
