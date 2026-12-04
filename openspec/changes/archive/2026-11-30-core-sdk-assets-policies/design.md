## Context

See `proposal.md` (Why, What Changes) and the umbrella `core-sdk-assets/design.md` (D1-D9, caller audit, SDK coverage).
PR 1 left `AssetApi` routing any type that has a row in `ASSET_SDK_OPS` through `sdkGet` / `sdkAction` / `sdkDelete` and any
other type through the URL maps; PR 2 added nine rows. `asset-api.ts` therefore needs no change here; this PR adds two
rows, deletes four URL entries and moves the specs' hand-written reference type.

Facts that shape the work:

- Both types are in `PLATFORM_BUCKET_RESOURCE_TYPES` and `FOLDER_NESTED_VERSIONLESS_TYPES`, and `RESOURCE_TYPE_PREFIX` ends in
  `platform/` (`policies/platform/`, `policy_assignments/platform/`). So they take the platform-bucket rules of umbrella D4:
  `getMetadata` strips a leading `platform/` and an empty path lists the root (`resolveListPath`, unchanged); content get,
  save and delete send the path unstripped with bucket `platform`.
- The one folder level is a path segment, not a second bucket: a policy named `cost-a/budget` is `policies/platform/cost-a/budget`,
  so the SDK `path` is `cost-a/budget` (bucket `platform`). `encodeCorePath` keeps the `/`; the SDK's own path handling keeps it
  too (PR 2's probe for `x/y%20z/`). `optionalFolderMetadataFields` / `isOptionalFolderType` read the same path on the way back
  and are untouched.
- Their callers are `platform-policies` and `platform-policy-assignments` (`list`, `put`, `getMergedWithEtag`, `delete`, and
  `bulkDeleteAssets`), plus the shared `server/assets`, `server/folders`, `server/config-entities/read.ts` and
  `server/aliases/name-clash.ts`. A grep of the two actions and those shared modules finds no `=== null` / `!== null` on a read
  result; task 1.1 re-checks, so PR 1's `| null | undefined` widening already covers them.
- Neither is in `RESOURCE_CONTROLLER_TYPES` (`PolicyController`-served, like the other `ConfigResourceController` types),
  so `getMergedWithEtag` keeps taking the etag from the metadata node. The SDK changes only the transport.
- SDK operations in `^0.3.1`, all four verbs for both types, all `(bucket, path)`: `getPolicy`, `getPolicyMetadata`,
  `savePolicy`, `deletePolicy` and the `PolicyAssignment` equivalents. Their `path` docs say "`[<costObject>/]<name>`" for
  content and "empty for the root, a cost object folder (ending with a slash) to list its project policies, or a policy name"
  for metadata, which is the shape `AssetApi` already sends. The save body types are `Policy` / `PolicyAssignment`, all fields
  optional.

## Goals / Non-Goals

**Goals:**
- Every verb of both types reaches Core as the same method, path, query and conditional headers it does today, at the root
  and under a cost object.
- After this PR the only types without a row that `AssetApi` still serves are `PROMPT`, `CONVERSATION`, `ALIAS`,
  `APPLICATION`, `TOOLSET` and the three move-only types, so a mixed state stays safe.

**Non-Goals:**
- Anything the proposal lists as a non-goal, and a shared helper that builds a row from four SDK operations (umbrella D1).

## Decisions

### D1. Two explicit rows, no row factory

Same as PR 2 D1: four closures per type, written out, bucket `PLATFORM_ROOT_FOLDER`, metadata query passed as
`{ ...init, params: { query } }`. The save body is cast per closure: first to `Record<string, unknown>` like the other rows;
if the operation's body type (`Policy`, all-optional) rejects that at the call site, the closure casts to the SDK's own type,
aliased in `server/core/models.ts` beside `SdkApplicationTypeSchema` (PR 2 D2), so a tighter SDK schema fails `typecheck`
instead of passing a stale local copy. Result (task 1.2): the plain `body as Record<string, unknown>` compiles for `savePolicy` and `savePolicyAssignment` on SDK 0.3.1, so both rows use it and no alias was added to `models.ts`.

### D2. Paths and queries are byte-identical, pinned by the PR 1 / PR 2 fixture shape

Rows pass `encodeCorePath(path)` unchanged (umbrella D3). The new spec runs the PR 1 fixture cases (`100%`, `a+b`, `q?x#y`, an
existing `%20`, a space, non-ASCII, empty path, trailing `/`) per verb against the hand-written URL of the reference type, plus
the cases specific to this group: a **cost-object path** (`cost a/budget 1`, `cost%20a/b+c`: the `/` between cost object and
name stays a separator, each segment encoded once) and a **cost-object folder listing** (`cost-a/`, trailing `/` kept; a
leading `platform/` stripped for a listing and not for content, save or delete).

### D3. Probe result

Probed on SDK 0.3.1 (task 1.2): for both rows, content get, one resource's metadata get, the root
listing (empty path and `platform/`), a cost-object folder listing, save and delete send the same method, path and query as
the hand-written request for the same path, and an empty path and a trailing `/` survive, so no metadata closure needs to
restore either. The `put` graft for a cost-object policy gives `folderId` with a trailing slash (`cost-a/`), as it did before; the
SDK does not change it.

### D4. The reference type for old-vs-new equality is `ALIAS`, and the comparison is built per bucket

PR 2 D4 used `POLICY` and said the next change records how a comparison against a bucketed type is built. The types still on
the fallback are `PROMPT`, `CONVERSATION`, `ALIAS`, `APPLICATION`, `TOOLSET` (and the unreachable `FILE`, `SKILL`, `PROJECT`).
`ALIAS` is the reference because it differs from a policy in the fewest ways the compared requests and the
specs' other assertions depend on:

| | `POLICY` (SDK) | `ALIAS` (fallback) | `PROMPT` / `CONVERSATION` | `APPLICATION` / `TOOLSET` |
| --- | --- | --- | --- | --- |
| list path / limit default (`DEFAULT_LIST_PATH_TYPES`) | none | none | `public/`, limit 100 | none |
| etag source (`RESOURCE_CONTROLLER_TYPES`) | metadata node | metadata node | content header | content header |
| `put` rewrites the body (`id` injection) | no | no | prompt yes | no |
| versioned name | no | no | no | yes |

`getMergedWithEtag` etag-from-metadata and the metadata-403/404/500 table keep their meaning on `ALIAS`; they would not on
`PROMPT` or `APPLICATION`. PR 4 migrates `ALIAS` next, so PR 4 moves the reference again (to `APPLICATION` or `TOOLSET`,
whichever it judges closer) and records it in its own D4; PR 5 drops the equality half (umbrella decision 11).

**How the comparison is built.** A bucketed type's hand-written URL is `{prefix}{bucket}/{path}`, so a policy with bucket
`platform` and path `{name}` is the same request as the alias whose caller path is `platform/{name}`. The specs build the
pair like this:

- The SDK type is called with the bare path (`{name}`, `{cost}/{name}`, `''` for the root), as `AssetApi` callers do.
- The reference is called with the path `platform/` + that path, so its URL reads `v1/aliases/platform/{name}`. Its metadata
  read is not stripped (`ALIAS` is not in `PLATFORM_BUCKET_RESOURCE_TYPES`), so the root listing becomes
  `platform/` -> `v1/metadata/aliases/platform/`, which equals the policy root listing `v1/metadata/policies/platform/`.
- The SDK URL is mapped into the reference's terms by replacing its type segment (`/policies/platform/` or
  `/policy_assignments/platform/`) with `/aliases/platform/`, then compared; the existing `asModelUrl` helper in
  `asset-sdk-ops.spec.ts` becomes the same one-line mapping. The pair is built in one shared helper per spec file, so the
  `platform/` convention appears once.
- `readPair` keeps its guard that the reference request is a hand-written one (a URL string, not a `Request`), so the day
  `ALIAS` migrates the spec fails instead of comparing two SDK requests.

Cases that assert a *platform-bucket* concern with the hand-written client as a vehicle (the two `platform/` strip cases in
`asset-api.spec.ts`) are not about the reference at all: they stay on `POLICY` and move to `CORE_TEST_URL` and the sent
`Request`'s `url`, as the PR 2 listing specs did. Alternative: keep a test-only hand-written client as the reference.
Rejected, as in PR 2: it would duplicate the URL logic PR 5 deletes and outlive the migration.

### D5. Admin DTO cleanup follows the PR 1 test

A `Dial*Resource` DTO is deleted only if it duplicates its SDK content type one to one with no admin-only field.
`DialPolicyResource` and `DialPolicyAssignmentResource` (`models/dial/resource.ts`) extend `DialPolicy` /
`DialPolicyAssignment` and `NamedCoreResource`, which carries `_metadata`; `DialPolicy` also holds the validity fields
`mergePolicyResource` splits out. Task 1.3 compares both with the SDK `Policy` / `PolicyAssignment` and writes the result
here.

Result (task 1.3): nothing is deleted. Both DTOs carry `_metadata`, and `DialPolicy` / `DialPolicyAssignment` are admin models
with their own enums (`PolicyKind`, `PolicySubjectFunction`) and a required `source` on subject rules, not copies of the SDK
types. Task 1.1 found no `=== null` on a read result in the callers (the one hit, `server/aliases/payload.ts`, filters
writable fields, not a read).

## Risks / Trade-offs

- [`Policy`'s all-optional body type rejects `Record<string, unknown>`] -> D1: cast to the aliased SDK type at that closure;
  `npm run typecheck` is a gate.
- [The SDK treats the `/` between cost object and name differently from `encodeCorePath`] -> D2's cost-object cases assert the
  exact URL per verb; a change fails a spec instead of reaching Core as `%2F`.
- [The `ALIAS` reference differs from `POLICY` in a way an assertion depends on] -> D4's table; the re-pointed
  `getMergedWithEtag` and 403/404/500 cases run on `ALIAS` paths of the form `platform/{name}` and assert the same
  envelopes they did.
- [The reference silently stops being hand-written when PR 4 lands] -> the `readPair` guard fails loudly; PR 4 re-points.
- [Behavior hidden in a policy listing, such as the cost-object folder rows `toResourceInfoList` builds] -> the regression net
  runs `platform-policies`, `platform-policy-assignments`, `server/assets`, `server/folders` and `server/config-entities`.

## Migration Plan

One PR. A type with a row routes through the SDK from the first request; rollback is reverting the PR, because each type's URL
entries come back with it and `AssetApi` falls back to them.
