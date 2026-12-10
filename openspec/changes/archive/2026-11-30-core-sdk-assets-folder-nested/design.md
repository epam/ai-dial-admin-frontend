## Context

See `proposal.md` and the umbrella `core-sdk-assets/design.md` (D1-D9). `AssetApi` already routes any type that has a row in
`ASSET_SDK_OPS` through the SDK and any other type through the URL maps, so `asset-api.ts` dispatch needs no change. This PR
adds three rows and the bucket split, deletes six URL entries and moves the specs' hand-written reference type.

Facts that shape the work:

- `PROMPT`, `CONVERSATION` and `ALIAS` are in `FOLDER_NESTED_VERSIONLESS_TYPES` and not in `PLATFORM_BUCKET_RESOURCE_TYPES`.
  `RESOURCE_TYPE_PREFIX` is `prompts/`, `conversations/`, `aliases/`, so the caller's path already starts with the bucket
  (`public/...`, a user bucket, `platform/...` for an alias). The hand-written URL is `{prefix}{path}`.
- `resolveListPath` (unchanged) turns an empty list path of a `DEFAULT_LIST_PATH_TYPES` type (`PROMPT`, `CONVERSATION`) into
  `public/`, and `getMetadata` applies the limit default of 100. Only `getMetadata` resolves; content get, save and delete
  encode the raw path.
- `encodeCorePath` leaves `/` alone, so splitting the encoded path on its first `/` equals splitting first and encoding
  each part (umbrella D4).
- Prompt and conversation are in `RESOURCE_CONTROLLER_TYPES`: `getMergedWithEtag` takes the etag from the content `ETag`
  header. Alias is not, so its etag comes from the metadata node. The SDK changes only the transport.
- `withContentId` sets a prompt's `id` from the raw path before the SDK/hand-written branch, so it carries over.
- SDK operations in `^0.3.1`, all `(bucket, path, init)`: `getPrompt`/`getPromptMetadata`/`savePrompt`/`deletePrompt`,
  `getConversation`/`getConversationMetadata`/`saveConversation`/`deleteConversation`,
  `getPublicAlias`/`getPublicAliasMetadata`/`savePublicAlias`/`deletePublicAlias`. The metadata queries take `token`,
  `limit`, `recursive` (alias has no `permissions`), which `AssetMetadataQuery` fits. `getPrompt` and `getConversation`
  declare no `If-None-Match`; `init.headers` still compiles through `SDKRequestInit`.
- `saveConversation` requires `body: Conversation` (required fields). `Prompt` and `Alias` are all-optional.

## Goals / Non-Goals

**Goals:**
- Every verb of the three types reaches Core as the same method, path, query and conditional headers as today, for the
  bucket root, a nested folder and an item, except the bare-bucket URL of D3.
- After this PR only `APPLICATION`, `TOOLSET` and the move-only types stay on the URL maps.

**Non-Goals:** the proposal's non-goals, and a shared row factory (umbrella D1).

## Decisions

### D1. The reference type for old-vs-new equality is `APPLICATION`

`ALIAS` migrates here, so the reference moves again. What remains on the fallback is `APPLICATION`, `TOOLSET` and the
unreachable `FILE`, `SKILL`, `PROJECT`. `APPLICATION` is chosen over `TOOLSET`: it is the type the most specs and callers
already use, and the two differ in nothing the compared requests depend on.

| | `ALIAS` (now SDK) | `APPLICATION` / `TOOLSET` (fallback) |
| --- | --- | --- |
| list path / limit default (`DEFAULT_LIST_PATH_TYPES`) | none | none |
| etag source (`RESOURCE_CONTROLLER_TYPES`) | metadata node | content header |
| `put` rewrites the body (`id` injection) | no | no |
| versioned name | no | yes |
| bucket | `public` or `platform` | `public` or `platform` |

`PROMPT` and `CONVERSATION` metadata reads also differ in one request detail: `getMetadata` always adds `limit=100`
(`DEFAULT_LIST_PATH_TYPES`), which `APPLICATION` does not. The equality cases therefore pass an explicit `limit` so both
sides send the same query, and the implicit `limit=100` is pinned separately against a literal URL.

The pair is built in two ways, because the two groups of specs differ:

- **Re-pointed specs** (`asset-api-platform-config`, `asset-api-policies`, `asset-sdk-ops`): the SDK type is a platform
  type called with the bare path, so the reference keeps PR 3's `platform/` prefix through `contentPath` / `metadataPath`
  (strip on the reference side only). `asReferenceUrl` maps `/${segment}/platform/` to `/applications/platform/`, and
  `asModelUrl` maps `/applications/` to `/models/`.
- **The new folder-nested spec:** the path already names the bucket, so there is no prefix to add. The SDK URL is mapped by
  replacing `/prompts/`, `/conversations/` or `/aliases/` with `/applications/`.

In both, `readPair` keeps its guard that the reference is a hand-written request
(a URL string, not a `Request`), so the day `APPLICATION` migrates (PR 5) the spec fails instead of comparing two SDK
requests. Versioned names do not matter to the compared URLs (the path is passed through), and the etag-source difference
is handled by D2.

Alternative: keep a test-only hand-written client as the reference. Rejected, as in PR 2 and PR 3: it would duplicate the
URL logic PR 5 deletes.

### D2. The etag-from-metadata cases stay on `ALIAS`, through the SDK

`getMergedWithEtag` etag-from-metadata and the metadata 403/404/500 table keep their meaning only on a type whose etag is
read from the metadata node; `APPLICATION` takes it from the content header. They keep `ALIAS` paths (`platform/my-alias`)
and assertions, but build their `AssetApi` with `CORE_TEST_URL` and read the sent `Request`'s `url`. The same applies to
the 304 cases of `asset-sdk-ops.spec.ts`, whose hand-written side moves to `APPLICATION` for the equality.

### D3. A bare bucket lists `bucket/`

A path with no `/` (`public`) splits to bucket `public` and an empty path, and the SDK sends `.../public/`. The
hand-written URL was `.../public` with no trailing slash. This **deviates from umbrella D4**, which said the joined URL is
unchanged; the umbrella `design.md` and `tasks.md` 2.4 are updated in this change. It applies to every verb (get, put and
delete of a bare bucket gain the trailing `/`), not only listing. It is accepted because `loadFolderHierarchy` always adds a
trailing `/` and the flat readers pass `public/` / `platform/`, so a bare bucket is not reachable from the UI. That Core
treats `.../public/` as the bucket root is an assumption (the SDK always emits the slash); a spec pins the new URL
explicitly rather than by equality with the old one.

### D4. An empty bucket throws

`splitBucketPath(encodedPath, type)` throws `No bucket in path for resource type: <type>` when the first segment is empty
(an empty path, or one starting with `/`). `type` is a parameter so the message can name it; each row passes its own. The
throw surfaces as a rejected promise from `getMetadata`, `getContent`, `put` and `delete` (`runSdkCall` rethrows anything
that is not an `AbortError`), not as `null`. The test uses `await expect(...).rejects.toThrow(...)`. If a caller ever hit
it, the alias folder would show "fetch failed" instead of an empty list; that is acceptable because it is reachable only
through `Aliases/View/View.tsx` (`?? ''`) and a fetched alias always has `_metadata.folderId`.

### D5. `SdkConversation` is the SDK's `Conversation`

`saveConversation` requires `body: Conversation`, which the `Record<string, unknown>` cast cannot satisfy. `models.ts`
exports `SdkConversation` (the SDK's top-level `Conversation`) beside `SdkApplicationTypeSchema` and the `saveConversation`
closure casts to it, so a tighter SDK type fails `typecheck`. `savePrompt` and `savePublicAlias` use the plain cast
because their bodies are all-optional; task 2.2 keeps the fallback of aliasing the SDK type if it does not compile.

### D6. Admin DTOs and `=== null` callers

A `Dial*` DTO is deleted only if it duplicates its SDK type one to one with no admin-only field. `DialAliasResource`
(client-only `name`/`folderId`, plain-string localized fields, `_metadata`), `DialPrompt` (extends `DialFile` and
`BaseEntity`, carries `items` and `_metadata`) and `DialConversation` (`descriptionKeywords`, `endpoint`, `iconUrl`,
`author`, `_metadata`) all carry admin-only fields, so none is expected to be deleted; task 1.1 confirms and records it
here. A grep of the callers finds no `=== null` on a read result (the one hit, `server/aliases/payload.ts`, filters
writable fields, not a read); task 1.1 re-checks. `listStrict` already uses `== null`.

## Risks / Trade-offs

- [The SDK validates or rewrites the alias `platform` bucket despite its doc] -> the spec asserts the exact `platform/`
  alias URL per verb.
- [`splitBucketPath` and `resolveListPath` interact wrongly for an omitted path] -> the omitted-path case is pinned as
  `/v1/metadata/{prompts|conversations}/public/?recursive=false&limit=100`, and a mutation check breaks each function to
  prove the specs fail.
- [`getPrompt` / `getConversation` do not declare `If-None-Match`] -> a 304 case per type asserts the header is sent and
  the result is `null`.
- [A spec helper that normalizes the input for every type hides the code under test] -> the mutation check in task 4.6.
- [The bare-bucket URL change reaches Core] -> D3; not reachable from the UI.

## Migration Plan

One PR. A type with a row routes through the SDK from the first request; rollback is reverting the PR, because each type's
URL entries come back with it and `AssetApi` falls back to them.

## Results

- **Audit (task 1.1):** no caller of the three types tells `null` from `undefined` on a read result; the one `=== null` hit,
  `server/aliases/payload.ts`, filters writable fields. No DTO is deleted: `DialAliasResource`, `DialPrompt` and
  `DialConversation` each carry admin-only fields (D6).
- **Probe (task 1.2):** on SDK 0.3.1 every row's four operations emit the same method, path and query as the hand-written
  request for an item, a nested folder, the bucket root and an omitted list path, and a `platform/` alias is not rewritten.
  The SDK keeps an empty path and a trailing `/`. `body as Record<string, unknown>` compiles for `savePrompt` and
  `savePublicAlias`; `saveConversation` needs `SdkConversation`, and the `Conversation` type must come from the SDK's
  top-level export (`components['schemas']['Conversation']` is a different, looser type and does not compile).
- **Mutation check (task 4.6):** the split position is not observable in any URL (bucket and path are joined back with
  `/`), so moving the split to the last `/` fails only the direct `splitBucketPath` unit cases (3 failures) and no
  URL-equality case; the unit cases are therefore part of the pin. Dropping the `public/` default in `resolveListPath`
  fails 3 tests across the specs.
- **Path shapes (task 1.1):** the flat readers pass `platform/` and `public/`, and `loadFolderHierarchy` always adds a
  trailing `/`, so a bare bucket is never sent by them. The one `''` source is the Aliases view
  (`Aliases/View/View.tsx`, `?? ''`), which a fetched alias never reaches because it always has `_metadata.folderId`.
  This backs D3 (bare bucket not reachable from the UI) and D4 (empty bucket only theoretically reachable).
