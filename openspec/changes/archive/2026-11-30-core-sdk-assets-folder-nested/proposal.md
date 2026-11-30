## Why

PR 4 of the Phase 4 umbrella `core-sdk-assets` (#5634, epic #5629; decisions D1-D9 live in the umbrella `design.md`).
PR 1-3 moved the platform-bucket types (models, routers, roles, routes, keys, interceptors, translators, plugins, schemas,
policies) onto the `AssetApi` op table. `PROMPT`, `CONVERSATION` and `ALIAS` are the next group: versionless and
folder-nested like policies, but **bucketed** (`public/...`, a user bucket, or `platform/...` for an alias) instead of
fixed to `platform`. The SDK has one `(bucket, path)` operation per verb for each, so they move as table rows plus one
new mechanism: splitting the caller's path into bucket and path (umbrella D4).

## What Changes

- Three rows in `ASSET_SDK_OPS` (`server/core/asset-sdk-ops.ts`), each four closures over these SDK operations. A new
  helper `splitBucketPath(encodedPath, type)` splits the already-encoded path on its first `/`: the first segment is the
  bucket, the rest is the path.

  | Type | Content get | Metadata get | Save | Delete |
  | --- | --- | --- | --- | --- |
  | `PROMPT` | `getPrompt` | `getPromptMetadata` | `savePrompt` | `deletePrompt` |
  | `CONVERSATION` | `getConversation` | `getConversationMetadata` | `saveConversation` | `deleteConversation` |
  | `ALIAS` | `getPublicAlias` | `getPublicAliasMetadata` | `savePublicAlias` | `deletePublicAlias` |

  The SDK builds `/v1/{prompts|conversations|aliases}/{bucket}/{path}` and the `/v1/metadata/...` equivalents, the URLs
  `AssetApi` sends today. The SDK documents the alias `bucket` as "Must be public", but it does not validate it, so
  `platform/` aliases keep working; a spec pins that.
- `SdkConversation` (the SDK's `Conversation`) is exported from `server/core/models.ts` and used for the
  `saveConversation` body, whose type has required fields; the prompt and alias saves use the plain
  `Record<string, unknown>` cast (both bodies are all-optional).
- The three entries of each URL map (`CORE_RESOURCE_URL`, `CORE_RESOURCE_METADATA_URL`) in `constants/assets-core.ts` are
  deleted and the comments that name these types are updated. No admin DTO is deleted unless it duplicates its SDK type
  one to one (the design records the check).
- URLs, methods, query strings, conditional headers, listing defaults (`public/` and limit 100 for prompts and
  conversations), prompt `id` injection (`withContentId`), merge functions, the `put` `_metadata` graft, bulk delete and
  the etag source are unchanged. **One accepted URL change:** a bare bucket path (`public`, no `/`) is now sent as
  `.../public/` instead of `.../public`; callers pass a trailing `/` in practice, and a spec pins the new URL.
- An empty bucket (an empty ALIAS path) is a programming error: `splitBucketPath` throws, which the SDK-backed methods
  surface as a rejected promise.
- **The reference type of the old-vs-new equality specs moves from `ALIAS` to `APPLICATION`**, the nearest type still on
  the fallback. Five specs change reference (`asset-api-platform-config`, `asset-api-policies`, `asset-sdk-ops`,
  `asset-api-model`, `asset-api`); the `getMergedWithEtag` etag-from-metadata cases stay on `ALIAS`, now read through the
  SDK.

**Non-goals:** `APPLICATION`, `TOOLSET` and `moveResource` (PR 5); `list`, `getMerged` and merge changes; any UI or
behavior change; `ConfigFileApi`, `CatalogSchemasApi`, `AppRunnerSchemaApi` and `ComplexResourceCoreApi` (the follow-up
issue the user files).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" names the prompt, conversation and alias
  asset operations as SDK-backed, gains a scenario for them and one for an empty bucket being rejected, and its "not yet routed" scenario now names an application
  instead of an alias.

## Impact

- Code: `src/server/core/asset-sdk-ops.ts` (three rows, `splitBucketPath`, header comment), `src/server/core/models.ts`
  (`SdkConversation`, `BucketPath`), `src/constants/assets-core.ts` (six entries deleted, comments) and `asset-api.ts`
  (class doc only). `constants/publications-core.ts` was checked and needs no change. `asset-api.ts` dispatch needs no change.
- Specs: five core specs re-pointed to `APPLICATION`, the prompt/conversation cases of `asset-api.spec.ts` moved to the
  SDK, and a new `core/tests/asset-api-folder-nested.spec.ts`; the prompts, conversations and aliases actions, `server/assets`,
  `server/folders`, `server/publications` and `server/aliases` specs as the regression net.
- Dependencies: none (SDK `^0.3.1`).
