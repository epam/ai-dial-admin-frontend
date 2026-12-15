## MODIFIED Requirements
### Requirement: Calls the SDK cannot express stay on the hand-written client
Core calls the SDK cannot express SHALL stay on the hand-written Core client: multipart uploads, file streaming, `text/plain` reads, `v2/skills`, the MCP client, and streamed chat completion. The SDK-backed calls are `BucketApi.getBucket`, `CoreUtilityApi.getUserInfo`, the deployment lookups `CoreUtilityApi.checkDeploymentByName` and `CoreUtilityApi.getDeploymentById`, the global-settings read and write on `SettingsApi`, the eight publication operations of `CorePublicationsApi` (list, get, create, rule list, approve, reject, delete, update), the content get, metadata get, save and delete of `AssetApi` for the model, router, role, route, project key, interceptor, translator, plugin, application-type-schema, catalog-schema, policy, policy-assignment, package, prompt, conversation, alias, application and toolset resource types, and the resource move of `AssetApi` for every resource type, the toolset and external-service operations (`ToolsetOpsApi` discovered tools, allowed tools, sign-in and sign-out; `ExternalServiceOpsApi` sign-in and sign-out; `ExternalServiceConsentApi` grant and withdraw). The admin-consent status read, grant and withdraw of `AdminConsentApi` are SDK-backed as well. The per-resource enrichment calls a publication makes (asset get and put, file, skill and project metadata, file upload) are not publication operations and stay on their own clients.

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

