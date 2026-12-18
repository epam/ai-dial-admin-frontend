## MODIFIED Requirements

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
