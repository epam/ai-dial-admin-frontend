## Context

See proposal.md for why. `ComplexResourceCoreApi` is constructed once per group (`SkillsCoreApi` binds `v2/skills`,
`ProjectsCoreApi` binds `v2/projects`), and `FilesCoreApi` uses `v1/files`. All of them build URLs from
`encodeCorePath` output. `CoreApi.runSdkCall` always passes `parseAs: 'text'`, and `CoreSdkCallInit.parseAs` is typed
`'text'`. `streamRequest` (`utils/api/create-stream-request.ts`) is also used by `server/eval/datasets-api.ts` and
`test-suites-api.ts`, which talk to the eval backend, not Core.

Probe results (a throwaway stub-`fetch` spec, run on SDK 0.3.7 and again on 0.3.9 with identical output, then deleted):

- The SDK URL builders are plain template strings and encode nothing. Passing `encodeCorePath` output reproduces
  today's URL for nested paths, a space, non-ASCII, `%`, `+`, `?` and `#`. `Request` resolves `a/./b` to `a/b` and
  `a/../b` to `b`.
- `…Folder` operations address the resource bundle (`/v2/{g}/{b}/{p}`, no slash) and match `createResource` and
  `deleteResource`. `…GroupingFolder` operations address the folder marker (`/v2/{g}/{b}/{p}/`) and match
  `createResourceFolder` and `deleteResourceFolder`. Issue #5636 pairs `deleteSkillFolder` with the folder delete; that
  pairing is wrong.
- All list operations take a typed `query` (`recursive`, `token`, `limit`, plus `permissions` on `getFileMetadata`).
  Query order follows the object's key order and matches today's URLs.
- `list{G}FileMetadata(b, p, '')` sends `.../files/?recursive=true`. Today's client sends `.../files?recursive=true`.
  0.3.9 has no list operation without a file path, and it does not reject `''`.
- With a `FormData` body the SDK sends `multipart/form-data; boundary=…` and passes the form untouched. The upload body
  is typed `{ file: string }`. `If-None-Match: *` reaches the wire through `init.headers`.
- With `parseAs: 'stream'`, `data` is `response.body` (unread) and `Content-Disposition`, `Content-Type` and `etag`
  stay on `response.headers`. A non-2xx answer gives `data: undefined` and consumes the body.
- `sdkAction` returns a parsed object for a manifest that is valid JSON and not `text/plain`; `parseAs: 'text'` with
  `data` read directly returns the raw string.
- Header deltas: the SDK adds `accept: application/json` (from `coreFetch`, only when no `Accept` is set) and sends no
  `content-type` on bodiless requests. Today's JSON-path calls send `content-type: application/json`; today's downloads
  send no `Accept`.
- The probe ran under jsdom, where undici does not recognise jsdom's `File`, so the serialized multipart part came out
  empty. Body bytes of a multipart request could not be compared there. The specs pin the form passed to `fetch`
  (its single `file` part, name and type) instead of serialized bytes.

## Goals / Non-Goals

**Goals:**
- Every skill, project and file call except the archive-size read goes through the SDK, with caller signatures and
  return types unchanged.
- The response shaping of a streamed download or preview has one implementation, shared by the Core and eval paths.

**Non-Goals:**
- A timeout option in `runSdkCall`.
- Changing the eval clients' fetch path or their never-settling promise on a throw.
- Removing `BaseApi.postFiles` or `BaseApi.streamRequest`; the eval clients and others still use them.

## Decisions

### D1. Choose the operation per group through a table

`ComplexResourceGroup` gains an `ops` entry: a record of closures keyed by operation (`listMetadata`,
`listFileMetadata`, `uploadFile`, `uploadFolder`, `createGroupingFolder`, `downloadFile`, `deleteFile`, `deleteFolder`,
`deleteGroupingFolder`). `SKILL_SDK_OPS` and `PROJECT_SDK_OPS` live in a new `server/core/complex-resource-sdk-ops.ts`,
shaped like `ASSET_SDK_OPS`. Each closure receives the already-encoded path, splits it with `splitBucketPath`, and calls
the matching SDK operation.
*Alternative:* branch on `group.type` inside every method. Rejected: it repeats the if/else across eleven methods, and
the table already exists as the codebase's pattern.

### D2. Files listing uses an empty file path

`getResourceFiles` calls `listFileMetadata(b, p, '', { query: { recursive: true } })`. The URL becomes
`.../files/?recursive=true`. The prefix stripping on the listing's `item.url` (`{prefix}{encoded path}/files/`) does not
change: it depends on Core's answer, not on the request URL. Accepted risks, chosen by the user:

- Correctness relies on Core treating a blank file path as the listing (its `isBlank` handling and the optional regex
  group). No Core test pins that. → A spec pins the literal URL, so a change on our side is visible. Asking Core for a
  test on `/files/` is a follow-up outside this repo.
- The SDK does not encode, so the caller must pass an encoded path exactly once. A raw path breaks names with spaces;
  a double-encoded one breaks the prefix stripping. → Special-character cases in the spec.
- The v2 metadata route needs Core 0.51.0 or later; the same holds for today's call.
- A later SDK could validate a required empty path and reject `''`. → The exact pin catches it on the next bump.

### D3. Stream mode and a shared response shaper

`CoreSdkCallInit.parseAs` widens to `'text' | 'stream'`, and `runSdkCall` takes `parseAs` as an argument (default
`'text'`). A new `CoreApi.sdkStream(token, call, fileName, isPreview)`:

1. sends the call with `parseAs: 'stream'` and `Accept: */*` (an extra header, so `coreFetch` adds no
   `application/json`);
2. maps a failure before any response to a null-body `Response`, after logging:
   - **`504`** for a timeout. The error is a `TimeoutError` (from any `AbortSignal.timeout`, which `runSdkCall`
     rethrows), or a `TypeError` whose `cause.code` is `UND_ERR_CONNECT_TIMEOUT`, `UND_ERR_HEADERS_TIMEOUT` or
     `UND_ERR_BODY_TIMEOUT`. Those are undici's own timeouts, which Node's `fetch` reports as `fetch failed`. Today the
     download path sets no timeout signal, so in practice only the undici timeouts reach this branch;
   - **`502`** for every other thrown error (connection refused, DNS failure, a reset socket);
   - **`502`** for a `null` result: `runSdkCall` resolves an `AbortError` (logout or the caller's signal) to `null`
     instead of throwing. The cancellation comes from our side, so no timeout status fits, and nobody is usually
     waiting for the response. The non-standard `499` is not used.

   An implementation that only wraps the call in `try`/`catch` would read `result.response` off `null` after an abort,
   so the `null` branch is required. Each of the three cases has its own spec case. The timeout check is a small pure
   function (`isTimeoutError(error)`) so it can be tested without a network;
3. otherwise passes `result.response` to `toStreamResponse(response, fileName, isPreview)`.

`toStreamResponse` is extracted from today's `streamRequest` body without changing its behavior: forward a non-2xx
status with a null body, pipe the body through `createReadableStream`, resolve the file name, apply the preview
content-type rules, set the disposition. It takes a non-optional `Response`, so today's `res?.` and `res &&` guards
go. They were dead code: `sendRequest` returns the `fetch` promise, which resolves to a `Response` or rejects, never
`undefined`. `streamRequest` becomes `sendRequest` followed by `toStreamResponse`, and it keeps its never-settling
catch for the eval clients.
*Alternatives:* keep downloads hand-written (rejected by the user); return 502 or 504 from `streamRequest` too (out of scope:
the eval backend's behavior is not part of this phase).

### D4. Raw-text mode for the manifest read

The raw-text envelope already exists: `runSdkAction(token, call, headers, true)`, the path behind `sdkDelete`, returns
the success body as text (`''` when empty) and builds failures, `etag`, `requestId` and cancellation exactly as
`sdkAction` does. A new `CoreApi.sdkText(token, call, headers?)` is a thin wrapper over it, named for reads, with no
second envelope builder. `getManifestContent` uses it through `ops.downloadFile` with the manifest file name.
*Alternatives:* reuse `sdkAction` (rejected: the probe showed it returns an object for a JSON-looking manifest); call
`sdkDelete` for a `GET` (rejected: the name would mislead).

One behavior change: a failed manifest read now carries `requestId` (from `traceparent`), which today's hand-built
failure omits. It is additive, and the manifest scenario pins it.

### D5. One multipart cast

`asSdkMultipartBody(form: FormData)` in `server/core/` returns `form as unknown as { file: string }`, with one comment
naming the SDK's typing gap. It is the only cast for every upload call. `uploadResourceFile`, `createResource` and
`FilesCoreApi.uploadFile` go through `sdkAction` with it and the existing `createHeadersForCreate` headers.

The conditional headers travel in `init.headers` (the untyped `SDKHeaders`, which `sdkAction`'s extra-headers argument
fills), never in `params.header`. The typed parameters do not cover them: `upload{G}Folder` declares only `If-Match`,
so `If-None-Match: *` on a create would not type-check there. `upload{G}File` and `uploadFile` declare both, but they
use the same path so that every upload is built one way. The probe confirmed `If-None-Match: *` reaches the wire
through `init.headers`.

### D6. Bucket split and the bucket root

Paths are encoded with `encodeCorePath`, then split with `splitBucketPath`. A path that is only a bucket gives an empty
SDK path, so the request ends in `/{bucket}/`. This is the same exception Phase 4 accepted, still unverified against a
live Core. An empty path throws before any request. `createResourceFolder` and `deleteResourceFolder` keep
`removeTrailingSlash` before encoding. The required-etag guards on `deleteResource`, `deleteResourceFolder` and
`FilesCoreApi.deleteFile` stay ahead of the SDK call.

### D7. The archive-size read stays hand-written

`getProjectArchiveSizes` keeps `sendRequest` with `AbortSignal.timeout(PROJECT_ARCHIVE_READ_TIMEOUT_MS)` and the
byte-capped `readBodyWithin`. SDK 0.3.9 has no timeout option, `runSdkCall` rethrows `TimeoutError`, and whether a
signal passed through `init` reaches `fetch` was not confirmed by the probe. `core-client` names it with this reason.

### D8. SDK schema types

Only the files listing is typed through an SDK schema alias: `SdkMetadataBase = components['schemas']['MetadataBase']`
(`ResourceFolderMetadata | ResourceItemMetadata`) in `server/core/models.ts`, as `SdkTranslator` is. Its mapper reads
only `name`, `url` and `nodeType`. Because the SDK types `name` as optional and nullable, a row with neither `url` nor
`name` is skipped instead of being listed as a file with no name (the hand-written client produced
`{ name: undefined }`). A 200 listing whose body is not JSON (plain text or an HTML page from a proxy) comes back from
`sdkGet` as a string and is read as an empty list, as the hand-written client's `res?.items ?? []` did.

The other reads keep their local types, decided during apply after comparing the schemas with the code that reads
them:

| Operation | SDK response schema | Kept local type | Why the SDK schema does not fit |
|---|---|---|---|
| `list{G}Metadata` | `ResourceFolderMetadata \| ComplexResourceItemMetadata` | `CoreResourceMetadataNode` | `name` is `string \| null \| undefined`, while the asset mappers shared with other types read a required `string` |
| `getFileMetadata` | `FileMetadata` | `DialFile` | `FileMetadata` declares no `items` or `nextToken`, which a folder read returns and the explorer pages through; `DialFile` also carries domain fields Core never sends (`path`) |

These two go through `sdkGet<T>`, the same unchecked parse that `get<T>` performs today, so their typing does not
change. Typing them from the SDK would take mappers plus casts for the fields the schema lacks, which is out of scope.
The metadata responses are unions, so the callers keep narrowing on `nodeType` (`node?.nodeType !== 'ITEM'`, and the
`FOLDER` filter in `getResourceFiles`).

## Risks / Trade-offs

- [Core may treat `/files/` differently from `/files`] → accepted by the user (D2); pinned literally in the spec.
- [The bucket-root trailing slash is unverified on a live Core] → same exception as Phase 4; pinned in the spec.
- [`Accept: */*` instead of no `Accept` on downloads] → closest to today's request. Core treats both as "any type".
- [The 502 or 504 on a failed request changes what the browser sees] → it replaces a hang with an error, so it is the
  intended behavior; pinned in the spec. The eval downloads are unchanged.
- [undici renames its timeout codes in a future Node] → the timeout would then answer `502` instead of `504`, still an
  error rather than a hang. The codes are listed in one function and pinned by its spec.
- [The jsdom `File` does not serialize through undici] → specs assert the `FormData` handed to `fetch`, not its bytes.
- [Mutation coverage of the encoding and the bucket split] → checked during apply against the 241 tests of the
  five client specs plus `asset-sdk-ops.spec.ts`. Every mutant fails at least one test:

  | Mutant | Sites | Failing tests |
  |---|---|---|
  | complex resource: drop `encodeCorePath(path)` | 10 | 15 |
  | complex resource: drop `encodeCorePath(filePath)` | 3 | 10 |
  | complex resource: double `encodeCorePath(path)` | 10 | 15 |
  | complex resource: double `encodeCorePath(filePath)` | 3 | 13 |
  | files: drop the encoding | 1 | 3 |
  | files: double the encoding | 1 | 4 |
  | `splitBucketPath` at the last `/` instead of the first | 1 | 2 |
  | skill bundle delete sent to the grouping-folder operation | 1 | 6 |
  | project files listing with a non-empty file path | 1 | 6 |

  The split mutant first survived. It is equivalent on the wire: the SDK joins `bucket` and `path` with `/`, so the URL
  is the same wherever the split falls. Four direct `splitBucketPath` cases were added to `asset-sdk-ops.spec.ts` to pin
  the bucket itself.

## Migration Plan

No data or configuration migration. Rollback is a revert of the PR, including the SDK pin.
