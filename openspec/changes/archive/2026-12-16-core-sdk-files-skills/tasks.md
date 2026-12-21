No browser verification task: every scenario in this change is a server-side Core request or response contract, and no
THEN clause describes UI state.

## 1. Transport

- [x] 1.1 `src/server/core/models.ts` and `core-api.ts`: widen `CoreSdkCallInit.parseAs` to `'text' | 'stream'` and
  let `runSdkCall` take it (default `'text'`); add `sdkText` as a thin wrapper over `runSdkAction(token, call, headers,
  true)`, with no second envelope builder (design D4); add `sdkStream` (`parseAs: 'stream'`, `Accept: */*`; a timeout
  → `504`, any other thrown error and a `null` result from an abort → `502`, all with a null body; timeout detection
  in a pure `isTimeoutError`, design D3); add
  `asSdkMultipartBody(form)` as the single `FormData` cast, conditional headers through `init.headers` (design D5)
- [x] 1.2 `src/utils/api/create-stream-request.ts`: extract `toStreamResponse(response: Response, fileName, isPreview)`
  from `streamRequest` with no behavior change, dropping the dead `res?.` / `res &&` guards (design D3);
  `streamRequest` keeps its signature and never-settling catch for the eval clients (`server/eval/datasets-api.ts`,
  `test-suites-api.ts`)

## 2. Clients

- [x] 2.1 New `src/server/core/complex-resource-sdk-ops.ts`: `SKILL_SDK_OPS` and `PROJECT_SDK_OPS` per design D1, each
  closure splitting the encoded path with `splitBucketPath`; add the `ops` entry to `ComplexResourceGroup` and bind it
  in `skills-core-api.ts` and `projects-core-api.ts`
- [x] 2.2 `src/server/core/complex-resource-core-api.ts`: route every method through `ops` and `sdkGet` / `sdkAction` /
  `sdkDelete` / `sdkText` / `sdkStream`; `getResourceFiles` with file path `''` (design D2); keep `removeTrailingSlash`
  and the required-etag guards; drop the now unused `sendRequest` / `getApiHeaders` path; type the responses with the
  SDK schema aliases named in `design.md` D8, narrowing on `nodeType`
- [x] 2.3 `src/server/core/files-core-api.ts`: metadata through `getFileMetadata`, upload through `uploadFile`, delete
  through `deleteFile` (keep the required-etag guard), download and preview through `downloadFile` with `sdkStream`,
  each path split with `splitBucketPath`; leave `ProjectsCoreApi.getProjectArchiveSizes` unchanged (design D7)
- [x] 2.4 Bump `@epam/ai-dial-typescript-sdk` to exactly `0.3.9` in `package.json` and `package-lock.json` (already in
  the working tree; confirm it and keep it in the change)

## 3. Specs

- [x] 3.1 `server/core/tests/core-api.spec.ts` (or the existing transport spec): `sdkText` returns a JSON-looking body
  as a string, keeps `etag`, normalizes a plain-text and a JSON failure with `requestId`, resolves a cancel to the
  cancelled envelope; `sdkStream` sends `Accept: */*`, passes a 2xx body through, forwards 403/404/500 with a null body,
  and answers `502` on an abort (`null` result) and on a thrown non-timeout error, and `504` on a `TimeoutError` and on
  a `TypeError` with each undici timeout `cause.code`, as separate cases; `isTimeoutError` positive and negative cases
  (another `cause.code`, no `cause`, a non-`Error` value)
- [x] 3.2 `src/utils/api/tests/create-stream-request.spec.ts`: `toStreamResponse` keeps every existing case (file name
  from `Content-Disposition` and the fallback, `.md` preview, octet-stream preview replacement, `attachment` vs
  `inline`, a non-ASCII name); `streamRequest` still never settles on a throw
- [x] 3.3 Re-point `complex-resource-core-api.spec.ts`, `skills-core-api.spec.ts` and `projects-core-api.spec.ts` at
  the SDK `Request`, table-driven in the shape of `asset-api-versioned.spec.ts`: per method and per group, the literal
  URL (including `.../files/?recursive=true` and the bucket-root trailing `/`), the method, the exact header-name set
  with `authorization`, `Content-Type` (none on bodiless calls, `multipart/form-data; boundary=` on uploads), the
  conditional headers, the `FormData` handed to `fetch` (single `file` part, name, type); the platform and a custom
  bucket; a nested path with a space, non-ASCII, `%`, `+`, `?`, `#`, `a/./b`, `a/../b`; 403, 404, 409, 500 and an
  empty 200; streamed download and preview success and failure; a JSON-looking manifest returned as a string; the
  files-listing prefix stripping with an encoded path; `projects-core-api.spec.ts` and `project-archive.spec.ts` keep
  the archive-size read on the hand-written path
- [x] 3.4 Re-point `files-core-api.spec.ts` and `files-core-api-delete.spec.ts` the same way (metadata query order with
  `permissions=false`, upload, delete with `If-Match`, download and preview success, failure, `502` and `504`)
- [x] 3.5 Mutation check: drop and double `encodeCorePath`, and break `splitBucketPath`, in each new path; confirm a
  spec fails each time and record the counts in `design.md`

## 4. Gates

- [x] 4.1 From `apps/ai-dial-admin/`: `npx vitest run src/server/core src/utils/api src/app src/server/files src/server/folders src/server/eval --coverage.enabled=false`, `npm run typecheck`,
  `npm run typecheck:specs`, `npm run lint`, `npm run lint:specs`, `npx prettier --check` on touched code and
  `openspec/`; `git ls-files --eol` shows no `w/crlf` and comments are ASCII
- [x] 4.2 Update `openspec/changes/adopt-analytics-sdk-finish-core-sdk/design.md` C6 open question with the answer
  (one operation per group through a table); `openspec validate core-sdk-files-skills --strict`, and
  `openspec validate --all --strict` against the baseline (`asset-list-rows`, `direct-core-version`,
  `image-create-popup`); then one quiet `npm run test` as the final gate, reading the real `exit code=` and `signal=`
