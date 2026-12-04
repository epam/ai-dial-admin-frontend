## Context

See `proposal.md` and the umbrella `core-sdk-assets/design.md` (D1-D9). `AssetApi` routes a type with an `ASSET_SDK_OPS` row
through the SDK and any other type through the URL maps. After this PR every type that `AssetApi` reads, writes or lists has
a row, so the maps and the fallback have no reader.

Facts that shape the work:

- `RESOURCE_TYPE_PREFIX` is `applications/` and `toolsets/`; the caller's path already starts with the bucket (`public/...`,
  a user bucket, or `platform/...`). The hand-written URL is `v1/{prefix}{path}` and `v1/metadata/{prefix}{path}`.
- Both are in `RESOURCE_CONTROLLER_TYPES`, so `getMergedWithEtag` takes the etag from the content `ETag` header; the SDK
  changes only the transport.
- A platform application or toolset is flat and unversioned: `createPlatformApplication` pins `folderId: 'platform/'` and
  clears the version, giving `platform/{name}` (`app/[lang]/assets-applications/actions.ts`, "flat (no folders, no
  versioning)"). A custom-bucket one is `bucket/folder/name__version`.
- The listing paths the UI sends are `platform/` (`components/Assets/FlatAssetGrid/readers.ts`, platform view) and `public/`
  (the public view). Neither type is in `DEFAULT_LIST_PATH_TYPES`, so an omitted path is not defaulted.
- SDK operations in `^0.3.1` (see the proposal table). Platform operations take `(path, init)`; custom ones take
  `(bucket, path, init)`. All four metadata operations take `token`, `limit`, `recursive`, which `AssetMetadataQuery` fits.
  The four saves take `Application` or `ToolSet` as the body and accept `If-Match` and `If-None-Match`.
- `moveResource(init)` takes a JSON body `{ sourceUrl?: string; destinationUrl?: string; overwrite?: boolean }` and returns an
  empty `200`.
- `AssetApi` is reached with `FILE`, `SKILL` and `PROJECT` only by `move`: `app/[lang]/files/actions.ts` calls
  `assetApi.move` directly, while `projects/actions.ts` and `skills/actions.ts` go through `moveAssets`. No content or
  metadata call passes them.
- Today an empty path for an application or toolset is sent: `getMetadata(APPLICATION, '')` requests
  `v1/metadata/applications/?recursive=false`, and `asset-api.spec.ts` ("does not default path for application-resource when
  omitted") pins that a request is made. `components/Assets/Entities/Apps/View.tsx` calls
  `fetchFiles(folderId || _metadata?.folderId || '')`.
- `splitBucketPath` and the PR 4 path facts apply unchanged: `encodeCorePath` runs first, the SDK keeps an empty path and a
  trailing `/`, and a bare bucket is sent as `.../{bucket}/`.

## Goals / Non-Goals

**Goals:**
- Every verb of both types reaches Core as the same method, path, query and conditional headers as today, for a platform
  item, the platform root, a custom item, a nested folder and the public root. The two exceptions are decided in D1: a
  bare bucket is sent with a trailing `/`, and an empty path is rejected without a request.
- `move` returns the same envelope for success and failure as before.
- After this PR no code reads a Core URL map; a type with no row fails loudly.

**Non-Goals:** the proposal's non-goals, a shared row factory (umbrella D1), and a change to `ResourceType`.

## Decisions

### D1. Platform versus custom is decided per call, with the dedicated platform operation

The row closure receives the encoded path and calls a helper that returns either `{ isPlatform: true, path }` (first segment
`=== PLATFORM_ROOT_FOLDER`, path = the rest) or the `splitBucketPath` result. The closure then calls the platform or the custom
operation. `platform/` gives `getPlatform*Metadata('')`, which sends `/v1/metadata/{prefix}platform/`, byte-identical to
today's request; `platform/x` gives `getPlatform*('x')`.

The first segment is compared as-is, so `platformx/...` is a custom bucket. A bare `platform` (no `/`) is a platform path with
an empty path: the SDK sends it with a trailing `/`, the same accepted deviation as PR 4's D3, and it is not reachable from
the UI.

**An empty path is rejected.** Both types now reach `splitBucketPath` for any path that is not under `platform`, so an empty
path throws `No bucket in path for resource type: APPLICATION` (or `TOOLSET`) and sends no request, as PR 4 did for `ALIAS`.
Today the same call sends `v1/metadata/applications/?recursive=false`. This is a deliberate behavior change: an empty path
has no bucket, and a request for it was never a meaningful listing. The only UI call sites that could pass one are the
`|| ''` fallbacks in `Apps/View.tsx` (`fetchFiles(folderId || _metadata?.folderId || '')`); task 1.1 checks whether an entity
can reach them without a `folderId`, and the result is recorded here. A bare slashless path such as `publict` is not empty:
it is a bucket with an empty path and gets the trailing `/` described above, which the toolset save in
`asset-api.spec.ts` ("put does not throw on a slashless path") now sees as `toolsets/publict/`.

Alternative: always call the custom operation with bucket `platform`. The URL is identical, and it would remove the reserved
bucket assumption from our code. Rejected: it departs from umbrella D7, and the SDK models the platform bucket as its own
route.

### D2. `move` goes through `sdkAction`, and the envelope is pinned

`AssetApi.move` keeps its signature and builds the same body, then calls
`this.sdkAction(token, (init) => this.sdk.moveResource({ ...init, body }))`. Today's `postAction` returns `success: true`
with the parsed (empty) body and the response etag. The first task probes what `sdkAction` returns for an empty `200` both
with `Content-Length: 0` and with no length (these take different paths in openapi-fetch), and for `400`/`403`/`404`/`409`
bodies. The expected literal envelope, which the probe confirms, is `{ success: true, response: '', etag: undefined }`, with
`etag` set when the response carries an `ETag` header. Because the hand-written `move` is deleted in this PR, the specs pin
that literal, not a comparison. If the probe shows a different envelope, `core-api.ts` is fixed in this PR, as PR 1 did for
`DELETE`; the difference is not accepted. Callers (`server/assets/move.ts`, `server/folders/folders-core.ts`, `app/[lang]/files/actions.ts`)
read `success` and the error fields only.

### D3. The URL maps and the fallback are deleted; a missing row throws

`CORE_RESOURCE_URL`, `CORE_RESOURCE_METADATA_URL`, `CORE_RESOURCE_MOVE_URL` and `resourceUrl()` go. `getMetadata`,
`getContent`, `getMergedWithEtag`, `put` and `delete` share one private lookup that returns the row or throws
`No SDK operation for resource type: <type>`. `getContent`, `getMetadata` and `delete` are not `async`, so they throw
synchronously, as `resourceUrl` did; `put`, `getMergedWithEtag` and `list` reject. `FILE`, `SKILL` and `PROJECT` now throw
on those verbs; the caller audit above shows only `move` reaches them. The `ResourceType` parameter is not narrowed: that
would spread into `getAsset`, the publication resolver and every caller. The existing guard spec asserts the old text
`No Core URL or SDK operation for resource type: unknown-type` and is updated to the new one.

### D4. Specs assert explicit literals; the equality half is dropped

PR 2-4 compared each SDK request with the hand-written `APPLICATION` request. `APPLICATION` migrates here, so there is no
hand-written reference left, and the `readPair` guard fails by design the day it does. The seam archive's `design.md` D5
("The `304` equivalence pin", line 130) is where this was decided: only the equality half is dropped, and the 304
literal-envelope pin stays. Each of the six specs replaces the
comparison with explicit expected values per case: method, URL (built from `CORE_TEST_URL` and a literal path), conditional
headers and body. No shared expected-URL table: a helper that derives the expectation from the same rules as the code can hide
a regression. The `splitBucketPath` direct cases stay (the split position is invisible in joined URLs).

The expected URLs are the ones the equality cases passed on before, so a regression is still caught. The tasks mutation-check
the new specs: breaking the platform dispatch and `splitBucketPath` must fail them.

### D5. Caller audit and DTO check

- No caller of `getContent`, `getMetadata`, `list`, `listStrict`, `getMerged` or `getMergedWithEtag` for an application or a
  toolset tells `null` from `undefined`: the grep for an explicit `=== null` found none on an asset read (the only hit,
  `app/actions.ts` `checkIsUniqueDeploymentName`, is a deployment lookup that already documents `undefined`). The apply
  re-runs the audit over `app/[lang]/assets-applications`, `assets-toolsets`, `server/applications/exim.ts`,
  `server/toolsets/exim.ts`, `server/folders`, `server/aliases/name-clash.ts` and `server/publications/*` and records it.
- `DialApplicationResource` and the toolset resource model carry admin-only fields and merged `_metadata`, so none is expected
  to duplicate `Application` / `ToolSet` one to one. The apply compares them and deletes a DTO only on an exact duplicate.

## Risks / Trade-offs

- [A custom bucket literally named `platform` is routed to the platform operation] -> The data flows keep the name reserved:
  `createPlatformApplication` pins `folderId: 'platform/'`, `createApp` treats a path under the platform bucket as platform
  (`isPlatformBucketPath`), and `readers.ts` lists `platform/` as the flat bucket. A spec pins that `platform/...` reaches the
  platform operation and any other first segment the custom one. No validation guard is added; D7 of the umbrella records the
  assumption.
- [An empty application or toolset path now rejects instead of listing the root] -> D1 rejects it explicitly with a spec
  scenario and a rewritten `asset-api.spec.ts` case; task 1.1 checks the `|| ''` fallbacks in `Apps/View.tsx`. Not verified at
  runtime: if an entity without a `folderId` can reach them, the server action rejects instead of resolving an empty list.
- [A bare slashless path gains a trailing `/`] -> accepted as in PR 4's D3; pinned by an explicit URL assertion in the
  toolset save case, and not reachable from the UI.
- [`move` envelope differs through the SDK] -> D2 probes first and fixes the adapter instead of accepting it.
- [A caller reaches `AssetApi` with `FILE`, `SKILL` or `PROJECT` content calls] -> the audit finds only `move`; the guard throws
  a named error, and a spec pins it.
- [Core treats `.../public/` as the bucket root] -> unchanged assumption from PR 4's D3, not verified against a live Core.
- [The SDK changes path handling again] -> the PR 1 encoding fixture spec fails first; the versioned spec reuses it per verb.

## Findings from apply

- **D1 (`|| ''` fallbacks):** `folderId` of an application is always set by the metadata parse (`parseVersionedPath` and the dual-bucket
  branch give `folderId: 'platform/'` for a platform path), so `fetchFiles(folderId || _metadata?.folderId || '')` in
  `Apps/View.tsx` does not reach the empty string for a loaded entity. A rejection from the server action would also be
  caught: `fetchFolder` wraps its fetch in its own `try`/`catch` (`AssetsFolderContext.tsx`) and dispatches `FetchFailed`, so the
  `void` in `fetchFiles` is not what keeps it from being unhandled. Not exercised at runtime.
- **D2 (probe):** against `vitest-fetch-mock` the eight operations send the same method, path, query and conditional headers
  the hand-written client sent, for `platform/x`, `platform/x__1`, `platform/`, `public/`, `public/f/x__1` and a nested folder.
  `moveResource` resolves an empty `200` (with `Content-Length: 0` and with no length) to `{ success: true, response: '',
  etag: undefined }` and a `400` / `403` / `404` / `409` JSON body to `{ success: false, status }`, so `core-api.ts` needed no fix.
- **D4 (mutation check):** three breaks were tried and restored. Routing every path to the custom operation fails 8 tests under
  `server/core`, all of them the direct `ASSET_SDK_OPS` dispatch cases: the custom operation with bucket `platform` builds the same
  URL as the platform operation, so no URL spec can see this break, and the direct dispatch block is the only thing that pins
  platform versus custom. Routing every path to the platform operation (inverting the `platform` test) fails 79, because
  `public/f/x__1` then goes to `/v1/applications/platform/f/x__1`. Splitting on the last `/` in `splitBucketPath` fails 7.
- **D5 (audit):** no caller of `getContent`, `getMetadata`, `list`, `listStrict`, `getMerged` or `getMergedWithEtag` for an
  application or toolset tells `null` from `undefined`; only `move` reaches `AssetApi` with `FILE`, `SKILL` and `PROJECT`.
  `DialApplicationResource` carries admin-only fields (localized text, snake-case role-catalog fields, `_metadata`), so no DTO
  duplicates its SDK type one to one and none is deleted.
