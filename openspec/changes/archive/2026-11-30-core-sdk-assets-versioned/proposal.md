## Why

PR 5 of the Phase 4 umbrella `core-sdk-assets` (#5634, epic #5629; decisions D1-D9 live in the umbrella `design.md`), the last
group. PR 1-4 moved every type but two onto the `AssetApi` op table. `APPLICATION` and `TOOLSET` are the versioned,
dual-bucket types (`platform/...` or a custom bucket), and `AssetApi.move` is the one `AssetApi` call still sent by the
hand-written client. The SDK has a dedicated platform operation and a `(bucket, path)` custom operation per verb for each
type, plus the type-independent `moveResource`. With these migrated nothing reads the two URL maps, so this PR also deletes
them and the hand-written fallback (umbrella D6), and drops the equality half of the specs (the seam archive's `design.md`
D5 note, line 130, called "umbrella decision 11" by the PR 2 and PR 3 designs; the 304 literal-envelope pin stays). #5634 closes with this PR; the title carries no
`Closes`.

## What Changes

- Two rows in `ASSET_SDK_OPS` (`server/core/asset-sdk-ops.ts`), each four closures. A new helper decides platform versus
  custom per call: a path whose first segment is `platform` calls the dedicated platform operation with the rest as the
  path; any other path goes through `splitBucketPath` to the custom operation.

  | Type | Content get | Metadata get | Save | Delete |
  | --- | --- | --- | --- | --- |
  | `APPLICATION`, platform | `getPlatformApplication` | `getPlatformApplicationMetadata` | `savePlatformApplication` | `deletePlatformApplication` |
  | `APPLICATION`, custom | `getCustomApplication` | `getApplicationMetadata` | `saveCustomApplication` | `deleteCustomApplication` |
  | `TOOLSET`, platform | `getPlatformToolSet` | `getPlatformToolSetMetadata` | `savePlatformToolSet` | `deletePlatformToolSet` |
  | `TOOLSET`, custom | `getCustomToolSet` | `getToolSetMetadata` | `saveToolSet` | `deleteToolSet` |

  The name-only `getToolset(toolset_name)` is a different endpoint and is not used.
- `AssetApi.move` is sent through `moveResource` with the same body (`sourceUrl`, `destinationUrl`, `overwrite`), the
  per-type prefix and `encodeCorePath`, and the same returned envelope for every type, including `FILE`, `PROJECT` and
  `SKILL`, which reach `AssetApi` only through `move`.
- `CORE_RESOURCE_URL`, `CORE_RESOURCE_METADATA_URL` and `CORE_RESOURCE_MOVE_URL` in `constants/assets-core.ts`, the
  `resourceUrl` helper and every fallback branch in `asset-api.ts` are deleted. A content, metadata, save or delete call for
  a type with no SDK row throws `No SDK operation for resource type: <type>` instead of requesting a URL. The comments that
  describe the maps and the fallback are updated.
- URLs, methods, query strings, conditional headers, merge functions, the etag source (content header for both types), the
  `put` `_metadata` graft, bulk delete and the listing calls are unchanged, with two accepted exceptions: a bare bucket path
  (no `/`) is sent with a trailing `/`, and an empty path is rejected before any request (as PR 4 did for `ALIAS`) instead
  of requesting `v1/metadata/applications/`. A platform application or toolset is flat and
  unversioned (`platform/{name}`); a custom-bucket one carries `__<version>` in its name, which is passed through.
- The specs stop using `APPLICATION` as the hand-written reference and assert explicit expected requests instead.

**Non-goals:** the other `AssetApi`-adjacent Core clients (`toolset-ops-api.ts`: discovered tools, sign-in, repair, MCP;
deployment, consent and `ComplexResourceCoreApi`), which stay hand-written; any UI or behavior change; narrowing the
`ResourceType` parameter; a validation guard against a custom bucket named `platform`; `ConfigFileApi`,
`CatalogSchemasApi`, `AppRunnerSchemaApi` (the follow-up issue the user files).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" no longer lists a generic `v1/metadata/{type}`
  read as hand-written, names the application and toolset asset operations and the resource move as SDK-backed, gains
  scenarios for them, and its "not yet routed" scenario becomes "a type with no SDK operation is rejected".

## Impact

- Code: `src/server/core/asset-sdk-ops.ts` (two rows, dispatch helper, header comment), `src/server/core/asset-api.ts`
  (fallback branches and `resourceUrl` deleted, `move` through the SDK, class doc), `src/constants/assets-core.ts` (three
  constants deleted, comments), `src/server/core/models.ts` only if a save body needs the SDK schema type.
- Specs: six core specs lose their hand-written reference (`asset-api-platform-config`, `asset-api-policies`,
  `asset-sdk-ops`, `asset-api-folder-nested`, `asset-api-model`, `asset-api`), a new `asset-api-versioned.spec.ts`, and the
  application, toolset and files actions, `server/assets`, `server/folders` and `app/api/tests/publications-enrichment.spec.ts`
  specs as the regression net.
- Dependencies: none (SDK `^0.3.1`). Umbrella `core-sdk-assets`: tick 2.5 after the merge; 3.2 stays blocked on the
  follow-up issue.
