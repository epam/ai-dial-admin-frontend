## Context

See `proposal.md` for motivation. The Core pilot (`archive/2026-11-10-adopt-core-sdk-pilot`, D1–D6) fixed the pattern
this change repeats for a second service: one client per host created without a token, a custom `fetch` that keeps
what `BaseApi` guarantees, bodies read as text and parsed by the adapter, and specs that drive the real SDK against
`vitest-fetch-mock`.

Two things differ from the Core pilot:

- The `analytics` spec requires every call, reads included, to return a `ServerActionResponse`. There is no value
  path (`R | null | undefined`) to reproduce, so one adapter is enough.
- The analytics service answers a failure with a flat `{ error, message }` body, which `BaseApi.parseErrorBody`
  already reads. No error normalizer is needed.

Phase 4 of the Core epic is open in four pull requests. The first rewrites `CoreApi.sdkAction`, adds `sdkDelete`,
extends `src/server/core/models.ts`, and moves the SDK to `^0.3.3`.

## Goals / Non-Goals

**Goals:** the latest SDK, pinned; an SDK path that a caller of the four settings methods cannot tell apart from the
hand-written path; built so later analytics phases only add call sites.

**Non-Goals:** further analytics calls; any edit to the Core adapter files; a shared adapter; replacing domain models.

## Decisions

### D1. The version is pinned exactly
The Core pilot chose a caret on the assumption that a `0.x` patch is safe. Patch releases between `0.3.0` and
`0.3.5` carried breaking type changes, so the range no longer protects anything. The version moves deliberately, in
a change that runs both typecheck gates. Measured here: `0.2.1` → `0.3.5` produces zero errors in the app project
and zero in the spec project.

### D2. The adapter lives on a new `AnalyticsServiceApi`, not on `BaseApi` or `CoreApi`
`sdkAction` needs `parseErrorBody` and the two logging helpers, all `BaseApi` members, so it is a protected method
of a `BaseApi` subclass that the analytics API classes extend — the same shape as `CoreApi`.
*Alternatives rejected:* lifting `CoreApi.sdkAction` into `BaseApi` for both clients — the right end state, but it
edits `core-api.ts` while Phase 4 is rewriting the same method; extending `CoreApi` — it would bring Core's error
normalizer and a Core-typed `sdk` to a service that is not Core.

### D3. What Core exports is imported; what Core keeps private is repeated
The fetch wrapper (`coreFetch`) and the call types (`CoreSdkCall`, `CoreSdkResult`) are exported and service-neutral
in everything but name, so the analytics client imports them. The helpers behind `sdkAction` — the abort-to-`null`
wrapper, error-body serialization, the text-body parse — are module-private in `core-api.ts`; exporting them means
editing that file, so the analytics adapter carries its own copies, about forty lines. The duplication is deliberate
and temporary: #5641 unifies the two pipelines once Phase 4 has landed, and the adapter spec here pins the behaviour
that unification must keep.

### D4. No extra-headers argument, no caller signal yet
The four settings calls send no conditional header and take no abort signal, so `sdkAction(token, call)` has two
parameters. The phase that moves query execution adds the signal; a phase that needs `If-Match` adds headers, with
the "cannot displace authorization" rule from `core-client`.

### D5. The request body is checked by the SDK type; the response is cast once
`replaceSessionsSource` and `replaceAppRoutes` take the body the methods already build, and the SDK's request type
checks it at compile time. The response is read as text, parsed by the adapter and typed by the method's own generic
(`sdkAction<SessionsSourceSettingDto>`), as the Core pilot does. The SDK's response types are too loose to adopt:
every field of `SessionsSourceSettingDto` and `AppRoutesSettingDto` is optional there.

### D6. The host must be absolute, and the error names the variable
The SDK builds a `Request`, which rejects a relative URL with an opaque parse error. `getAnalyticsSdk` checks the
host first and names `DIAL_ANALYTICS_API_URL`. The check runs on first use, not at construction, so importing
`app/api/api.ts` without the variable still works.

## Risks / Trade-offs

- [One-line conflict with the first Phase 4 pull request on the SDK version] → named in the proposal; the later
  merge takes the exact pin if the team accepts D1, otherwise this change drops to the range Phase 4 chose.
- [Two copies of the envelope adapter] → D3; the adapter spec covers the same cases as `core-api-sdk.spec.ts`.
- [A known difference from the hand-written path] → a non-JSON 2xx body that is not `text/plain` resolves to its raw
  text here and to `''` there, exactly as recorded for Core in `core-client`. The settings endpoints answer JSON, so
  no caller can observe it.
- [A spec that reaches an SDK-backed method without an analytics URL throws instead of failing softly] → the full
  suite runs without `DIAL_ANALYTICS_API_URL`; any spec that throws mocks the action module, as Phase 2 did.
- [Not exercised against a live service] → the worktree has no local environment file and the guard forbids copying
  one; verification is the specs that drive the real SDK over a mocked `fetch`.

## Migration Plan

No deployment step. Rollback is a revert of the commit.
