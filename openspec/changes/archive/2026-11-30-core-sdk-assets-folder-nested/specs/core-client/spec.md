## MODIFIED Requirements

### Requirement: Calls the SDK cannot express stay on the hand-written client
Core calls the SDK cannot express SHALL stay on the hand-written Core client: multipart uploads, file streaming, `text/plain` reads, `v2/skills`, the generic `v1/metadata/{type}` reads of every resource type that has no SDK operation, the MCP client, and streamed chat completion. The SDK-backed calls are `BucketApi.getBucket`, `CoreUtilityApi.getUserInfo`, the deployment lookups `CoreUtilityApi.checkDeploymentByName` and `CoreUtilityApi.getDeploymentById`, the global-settings read and write on `SettingsApi`, the eight publication operations of `CorePublicationsApi` (list, get, create, rule list, approve, reject, delete, update), and the content get, metadata get, save and delete of `AssetApi` for the model, router, role, route, project key, interceptor, translator, plugin, application-type-schema, catalog-schema, policy, policy-assignment, prompt, conversation and alias resource types. The per-resource enrichment calls a publication makes (asset get and put, file, skill and project metadata, file upload) are not publication operations and stay on their own clients.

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
- **WHEN** an alias content, metadata, save or delete is requested with an empty path
- **THEN** no request is sent and the call rejects naming the resource type

#### Scenario: A resource type not yet routed through the SDK stays hand-written
- **WHEN** the content or metadata of a type that has no SDK route registered yet, such as an application, is requested through the asset client
- **THEN** it is fetched by the hand-written client at the same URL as before
