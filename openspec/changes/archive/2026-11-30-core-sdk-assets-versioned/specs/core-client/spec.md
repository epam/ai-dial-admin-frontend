## MODIFIED Requirements

### Requirement: Calls the SDK cannot express stay on the hand-written client
Core calls the SDK cannot express SHALL stay on the hand-written Core client: multipart uploads, file streaming, `text/plain` reads, `v2/skills`, the MCP client, and streamed chat completion. The SDK-backed calls are `BucketApi.getBucket`, `CoreUtilityApi.getUserInfo`, the deployment lookups `CoreUtilityApi.checkDeploymentByName` and `CoreUtilityApi.getDeploymentById`, the global-settings read and write on `SettingsApi`, the eight publication operations of `CorePublicationsApi` (list, get, create, rule list, approve, reject, delete, update), the content get, metadata get, save and delete of `AssetApi` for the model, router, role, route, project key, interceptor, translator, plugin, application-type-schema, catalog-schema, policy, policy-assignment, prompt, conversation, alias, application and toolset resource types, and the resource move of `AssetApi` for every resource type. The per-resource enrichment calls a publication makes (asset get and put, file, skill and project metadata, file upload) are not publication operations and stay on their own clients.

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
