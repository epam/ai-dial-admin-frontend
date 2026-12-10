## Context

See `proposal.md` for motivation. The Core pilot (`archive/2026-11-10-adopt-core-sdk-pilot`, D1–D6) fixed the pattern
this change repeats for a second service: one client per host created without a token, a custom `fetch` that keeps
what `BaseApi` guarantees, bodies read as text and parsed by the adapter, and specs that drive the real SDK against
`vitest-fetch-mock`.

Two things differ from the Core pilot:

- The `analytics` spec requires every call, reads included, to return a `ServerActionResponse`. One method is the
  exception: the activity list a page render reads returns the bare value (`R | null`), so the value path exists
  here too, for that one caller.
- The analytics service answers a failure with a flat `{ error, message }` body, which `BaseApi.parseErrorBody`
  already reads. No error normalizer is needed.

Phase 4 of the Core epic is open in four pull requests. The first rewrites `CoreApi.sdkAction`, adds `sdkDelete`,
extends `src/server/core/models.ts`, and moves the SDK to `^0.3.3`.

## Goals / Non-Goals

**Goals:** the latest SDK, pinned; every call to the analytics service that the SDK can express sent by the SDK; an
SDK path a caller cannot tell apart from the hand-written path.

**Non-Goals:** the revision snapshot read and the enrichment runner (D10); any edit to the Core adapter files; a
shared adapter; replacing domain models; boundary type checks.

## Decisions

### D1. The version is pinned exactly
The Core pilot chose a caret on the assumption that a `0.x` patch is safe. Patch releases between `0.3.0` and
`0.3.5` carried breaking type changes, so the range no longer protects anything. The version moves deliberately, in
a change that runs both typecheck gates. Measured here: `0.2.1` → `0.3.5` produces zero errors in the app project
and zero in the spec project, and so do `0.3.5` → `0.3.6` and `0.3.6` → `0.3.7`. The change ends on `0.3.7`, the version the base branch
resolved to once the Core asset calls landed; it adds Core operations only and leaves the analytics types as they
were in `0.3.6`.

### D2. The adapter lives on a new `AnalyticsServiceApi`, not on `BaseApi` or `CoreApi`
`sdkAction` needs `parseErrorBody` and the two logging helpers, all `BaseApi` members, so it is a protected method
of a `BaseApi` subclass that the analytics API classes extend — the same shape as `CoreApi`.
*Alternatives rejected:* lifting `CoreApi.sdkAction` into `BaseApi` for both clients — the right end state, but it
edits `core-api.ts` while Phase 4 is rewriting the same method; extending `CoreApi` — it would bring Core's error
normalizer and a Core-typed `sdk` to a service that is not Core.

### D3. Only the fetch wrapper is shared with Core
The fetch wrapper (`coreFetch`) is exported and service-neutral in everything but name, so the analytics client
imports it. Nothing else is shared. The call types are the analytics client's own (`src/server/analytics/models.ts`):
its call init carries the response mode and the caller's signal, which Core's does not. The helpers behind the
adapters — the abort-to-`null` wrapper, error-body serialization, the text-body parse — are module-private in
`core-api.ts`; exporting them means editing that file, so the analytics adapter carries its own copies. The
duplication is deliberate and temporary: #5641 unifies the two pipelines once Phase 4 has landed, and the adapter
spec here pins the behaviour that unification must keep.

### D4. A caller's signal, no extra headers
Query execution and the CSV exports are cancellable from the UI, so `sdkAction` and `sdkDownload` take an optional
signal and put it on the call init; the fetch wrapper already joins a request's own signal with the logout one. No
analytics call sends a conditional header, so there is no extra-headers argument; a phase that needs `If-Match` adds
it with the "cannot displace authorization" rule from `core-client`.

### D5. The request body is checked by the SDK type; the response is cast once
`replaceSessionsSource` and `replaceAppRoutes` take the body the methods already build, and the SDK's request type
checks it at compile time. The response is read as text, parsed by the adapter and typed by the method's own generic
(`sdkAction<SessionsSourceSettingDto>`), as the Core pilot does. The SDK's response types are too loose to adopt:
every field of `SessionsSourceSettingDto` and `AppRoutesSettingDto` is optional there.

The same holds for the rest of the calls, with two helpers for the places where the domain type and the SDK type
cannot meet. `toWire` re-types a value whose only difference is a string enum where the SDK has a literal union — the
values are equal, so the SDK type still checks the shape. `toUncheckedBody` switches the check off for one body, and
is used only where the SDK contract disagrees with what the service accepts (D9).

### D6. The host must be absolute, and the error names the variable
The SDK builds a `Request`, which rejects a relative URL with an opaque parse error. `getAnalyticsSdk` checks the
host first and names `DIAL_ANALYTICS_API_URL`. The check runs on first use, not at construction, so importing
`app/api/api.ts` without the variable still works.

### D7. One adapter per result shape
The hand-written path returns four shapes, and callers depend on each, so the SDK path has one adapter for each
instead of one adapter with flags:

- `sdkAction` — the envelope with a parsed body.
- `sdkDelete` — the envelope with the success body left as text, as `BaseApi` does for a delete.
- `sdkDownload` — the body read as a blob, with the file name from `content-disposition` and the total from the
  total-count header when the service reports one.
- `sdkGet` — the bare value: `undefined` on 403, `null` on any other failure or on cancellation.

All four share one step that runs the call and turns a failure or a cancellation into the envelope.

### D8. The calling method encodes a path parameter
The analytics client interpolates a path parameter as given, so a name with a slash or a space would change the
address. Every method that takes a table, pipeline, saved-query or dashboard identifier encodes it before the call,
as the URL builders did. An activity id is passed as given, as before. Query parameters are encoded by the SDK.

### D9. Where the SDK contract disagrees with the service
Typechecking the moved calls against the SDK types found bodies the console sends today that the SDK type refuses.
Each is sent exactly as before, through `toUncheckedBody`; none is reported upstream by this change.

`0.3.5` had six such places. `0.3.6` synced a corrected service contract and closed most of them: expression kinds
are the lower-case words the service reads, the transform preset is lower case, an unset chart axis and "all
columns" may be `null`, a dashboard generation is a number, and the catalog import body is required. The pipeline
bodies are now checked by the SDK type, and the catalog import passes its multipart form as the body directly.

What is left on `0.3.6`, and unchanged on `0.3.7`:

| Call | Console sends | SDK type says |
| --- | --- | --- |
| Run, export and translate a structured query; create and replace a saved query | a literal of the null kind with its value as `null` | the value absent or a string |
| Replace a table access entry | "no row policy" as `null` | absent or an object |
| Create and replace a dashboard | settings as an object with members | an object with no members |
| Catalog export preview and export, the activity list | a body | no body: an operation whose request body is optional is typed as taking none |

The last row is a defect of the SDK's typing, not of the contract. The first row has a second cause on the console's
side: its query type also carries the builder's own "engine default" null ordering, which the wire type does not
have; narrowing that is part of the boundary checks in phase A4.

### D10. Two calls stay hand-written
The read of a revision snapshot takes a service-relative URL from an activity record; turning that into an operation
with parameters means parsing a URL the service composed, for no gain. The enrichment runner is a different service
with no SDK client.

## Risks / Trade-offs

- [One-line conflict with the first Phase 4 pull request on the SDK version] → named in the proposal; the later
  merge takes the exact pin if the team accepts D1, otherwise this change drops to the range Phase 4 chose.
- [Two copies of the envelope adapter] → D3; the adapter spec covers the same cases as `core-api-sdk.spec.ts`.
- [A known difference from the hand-written path] → a non-JSON 2xx body that is not `text/plain` resolves to its raw
  text here and to `''` there, exactly as recorded for Core in `core-client`. The service answers JSON, so no caller
  can observe it.
- [A space in a query parameter is sent as `%20`, where the hand-written path sent `+`] → both decode to a space; the
  spec for the table access role was updated to the new form.
- [`toUncheckedBody` hides a real drift in the bodies of D9] → their shape is pinned by the specs, which assert
  the body the SDK actually sends; phase A4 replaces the escape with a boundary check as the SDK types are fixed.
- [A spec that reaches an SDK-backed method without an analytics URL throws instead of failing softly] → the full
  suite runs without `DIAL_ANALYTICS_API_URL`; any spec that throws mocks the action module, as Phase 2 did.
- [Not exercised against a live service] → the worktree has no local environment file and the guard forbids copying
  one; verification is the specs that drive the real SDK over a mocked `fetch`.

## Migration Plan

No deployment step. Rollback is a revert of the commit.
