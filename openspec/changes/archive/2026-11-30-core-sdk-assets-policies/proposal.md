## Why

PR 3 of the Phase 4 umbrella `core-sdk-assets` (#5634, epic #5629; decisions D1-D9 live in the umbrella `design.md`).
PR 1 (`core-sdk-assets-seam`) built the `AssetApi` op table and PR 2 (`core-sdk-assets-platform-config`) moved nine flat
platform-bucket types onto it. The two policy records, `POLICY` and `POLICY_ASSIGNMENT`, are the last platform-bucket types
on the hand-written URL fallback. Core serves them under bucket `platform` like the rest, with one folder level (the cost
object), and the SDK has one `(bucket, path)` operation per verb for each, so they move as table rows with no new mechanism.

## What Changes

- Two rows in `ASSET_SDK_OPS` (`server/core/asset-sdk-ops.ts`), each four closures over the SDK operations below, bucket
  `platform`, the path passed already encoded with `encodeCorePath` (its `/` between cost object and name is kept):

  | Type | Content get | Metadata get | Save | Delete |
  | --- | --- | --- | --- | --- |
  | `POLICY` | `getPolicy` | `getPolicyMetadata` | `savePolicy` | `deletePolicy` |
  | `POLICY_ASSIGNMENT` | `getPolicyAssignment` | `getPolicyAssignmentMetadata` | `savePolicyAssignment` | `deletePolicyAssignment` |

  The SDK operations are `/v1/policies/{bucket}/{path}`, `/v1/metadata/policies/{bucket}/{path}` and the
  `policy_assignments` equivalents, the URLs `AssetApi` sends today. The design records the probe.
- The two entries of each URL map (`CORE_RESOURCE_URL`, `CORE_RESOURCE_METADATA_URL`) in `constants/assets-core.ts` are
  deleted; the map comments that name policies are updated. No admin DTO is deleted unless it merely duplicates its SDK
  content type (the design records the check; both extend `NamedCoreResource`, which carries `_metadata`).
- URLs, methods, query strings, conditional headers, merge functions (`mergePolicyResource`, `mergePolicyAssignmentResource`,
  optional-folder metadata), listing, pagination, the `put` `_metadata` graft, bulk delete and the etag source (metadata
  node, as for the other `ConfigResourceController`-served types) are byte-identical to today. No caller changes.
- **The reference type of the old-vs-new equality specs moves from `POLICY` to `ALIAS`**, the type still on the fallback
  that is closest to a policy (versionless, folder-nested, no list default, etag from the metadata node). A bucketed
  type sends `{prefix}{bucket}/{path}`, so the comparison is no longer a plain prefix swap: the reference request passes
  `platform/{name}` as its path, so that its URL reads `v1/aliases/platform/{name}`, and the SDK request for a policy
  (bare `{name}`, bucket `platform`) is compared with `policies` swapped for `aliases`. Four specs change reference
  (`asset-api-platform-config.spec.ts`, `asset-sdk-ops.spec.ts`, `asset-api.spec.ts`, `asset-api-model.spec.ts`); the
  design (D4) records how the comparison is built, for PR 4 to follow.
- The `asset-api.spec.ts` cases that read a policy through the hand-written client for a platform-bucket concern (the two
  `platform/` strip cases) keep `POLICY` but now go through the SDK: they move to `CORE_TEST_URL` and read the sent
  `Request`'s `url`.

**Non-goals:** `PROMPT`, `CONVERSATION`, `ALIAS`, `APPLICATION`, `TOOLSET` and `moveResource` (PRs 4-5); `list`, `getMerged`
and merge changes; the policy UI or its validity, cost-object or budget behavior; `ConfigFileApi`, `CatalogSchemasApi`,
`AppRunnerSchemaApi` and `ComplexResourceCoreApi` (the follow-up issue the user files); any behavior change.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" names the policy and policy-assignment asset
  operations as SDK-backed, gains a scenario for them, and its "not yet routed" scenario now names an alias instead of a
  policy.

`platform-policies` and `platform-policy-assignments` describe the same requests and responses and need no delta.

## Impact

- Code: `src/server/core/asset-sdk-ops.ts` (two rows), `src/constants/assets-core.ts` (four entries deleted, comments),
  and the four core specs re-pointed to `ALIAS`. `asset-api.ts` needs no change: it already routes any type that has a row.
- Specs: new `core/tests/asset-api-policies.spec.ts` (both types, every verb, old-vs-new URL equality, the cost-object
  folder); the `platform-policies`, `platform-policy-assignments`, `publications-enrichment`, `server/assets`,
  `server/folders` and `server/config-entities` specs as the regression net.
- Dependencies: none (SDK `^0.3.1` is already in place).
