## Why

Phase 6 of the Core SDK migration (#5636, epic #5629). Phases 1-5 moved buckets, deployments, settings, publications,
assets, toolsets, external services and consents onto `@epam/ai-dial-typescript-sdk`. Files, skills and projects are
the largest Core surface still on the hand-written client: `ComplexResourceCoreApi` (the base of `SkillsCoreApi` and
`ProjectsCoreApi`) and `FilesCoreApi` build every URL themselves. The SDK (0.3.9) has an operation for each of their
calls. A stub-`fetch` probe of 0.3.7 and again of 0.3.9 showed every one of them reproducing today's URL, method and
conditional headers, with the exceptions listed below.

## What Changes

- The SDK is bumped from `0.3.7` to `0.3.9` (pinned exactly). The probe found no difference in any operation this change
  uses.
- `ComplexResourceCoreApi` (skills and projects) moves to the SDK. One table per group picks the operation, in the
  shape of `ASSET_SDK_OPS`:
  - resource metadata and folder listing go through `list{G}Metadata`;
  - the files listing goes through `list{G}FileMetadata` with an empty file path;
  - the file upload goes through `upload{G}File`, and the resource create through `upload{G}Folder`;
  - the grouping-folder create goes through `create{G}GroupingFolder`;
  - the file, resource and grouping-folder deletes go through `delete{G}File`, `delete{G}Folder` and
    `delete{G}GroupingFolder`;
  - the manifest read and the file download/preview go through `download{G}File`.
- `FilesCoreApi` moves to the SDK: metadata through `getFileMetadata`, upload through `uploadFile`, delete through
  `deleteFile`, download and preview through `downloadFile`.
- `CoreApi` gains three transport modes next to `sdkAction`, `sdkGet` and `sdkDelete`:
  - a **stream** mode: hands the SDK's unread response body to the existing download/preview response shaping;
  - a **raw-text** mode: returns a success body as its text, never parsed as JSON;
  - a **multipart** helper: bridges the SDK's `{ file: string }` body type to the `FormData` sent at runtime.
- `streamRequest` keeps its URL-based signature for the eval clients. The shaping of the response (failure status
  forwarded, file name from `Content-Disposition`, preview content-type rules, `inline` or `attachment`) moves into a
  helper that both paths share.
- **Behavior changes, each pinned by a scenario:**
  - A file, skill or project download or preview that fails before any response answers with no body: `504` for a
    timeout, `502` for an abort or any other network error. Today the promise never settles and the route hangs until
    the platform times it out. The eval downloads keep today's behavior.
  - A failed skill or project manifest read now carries `requestId` (from `traceparent`), as every other SDK-backed
    failure does. Today's hand-built failure omits it.
  - The files listing of a skill or project is sent to `.../files/?recursive=true` (trailing slash) instead of
    `.../files?recursive=true`. The SDK cannot express the URL without the slash.
  - A list or metadata read at the root of a bucket is sent with a trailing `/`, as Phase 4 already accepted for
    prompts and conversations.
  - Bodiless `GET` and `DELETE` requests carry no `Content-Type`.
  - Downloads and previews send `Accept: */*`. Today they send no `Accept` header.
- `ProjectsCoreApi.getProjectArchiveSizes` stays hand-written. It needs its own timeout and a byte-capped read, and the
  SDK has no timeout support.
- The `core-client` requirement "Calls the SDK cannot express stay on the hand-written client" no longer lists
  multipart uploads, file streaming and `v2/skills` as hand-written. It names the file, skill and project operations as
  SDK-backed, and the project archive-size read as hand-written with its reason.

**Non-goals:** C7 streamed query-assistant chat (#5637); the clients no phase names (`CatalogSchemasApi`,
`ConfigFileApi`, `AppRunnerSchemaApi` #5828, `DeploymentConfigurationApi`, `PluginProvidersApi`, `QueryAssistantApi`,
the remaining `CoreUtilityApi` reads); the Core version read (`text/plain`); #5640, #5638. This change makes no UI
change and no change to any server action or API route signature. The eval clients' `streamRequest` behavior does not
change. The PR title ends `(Issue #5636)` and has no `Closes`.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" moves files, skills and projects to
  the SDK-backed list, names the archive-size read as hand-written with its reason, and gains scenarios for the files
  listing URL, multipart uploads, streamed downloads and previews (success, upstream failure, request failure), and the
  raw manifest read. Every existing scenario name is kept.

## Impact

- Code: `src/server/core/complex-resource-core-api.ts`, `skills-core-api.ts`, `projects-core-api.ts` (the archive-size
  read is unchanged), `files-core-api.ts`, `core-api.ts`, `models.ts`; a new per-group operation table under
  `src/server/core/`; `src/utils/api/create-stream-request.ts`.
- Callers (unchanged signatures, specs must stay green): `app/[lang]/skills`, `projects`, `files` and `folders-storage`
  `actions.ts`; `app/api/skills/{download,preview}`, `app/api/projects/download`, `app/api/files/{download,preview,import,stat}`;
  `server/files/export.ts`, `server/folders/folders-core.ts`; the eval clients `datasets-api.ts` and `test-suites-api.ts`.
- Specs: `server/core/tests/complex-resource-core-api.spec.ts`, `skills-core-api.spec.ts`, `projects-core-api.spec.ts`,
  `files-core-api.spec.ts`, `files-core-api-delete.spec.ts`, and the `create-stream-request` spec are re-pointed or extended.
- Dependencies: `@epam/ai-dial-typescript-sdk` `0.3.7` → `0.3.9` (`package.json`, `package-lock.json`).
