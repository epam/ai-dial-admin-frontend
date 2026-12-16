## Context

See `proposal.md` for motivation and status. This file records what was found on 2026-12-04, the decisions the
roadmap rests on, the phases, and what is still open. Sizes are estimates from reading the code; no build measured
them.

**The console today.** On `development` the SDK is declared as `^0.2.1` and used for Core only. Phases 1–3 of the epic
(`archive/2026-11-10-adopt-core-sdk-pilot`, `archive/2026-11-18-core-sdk-settings`,
`archive/2026-11-18-core-sdk-deployments`, `archive/2026-11-23-core-sdk-publications`) fixed the pattern: one client
per host from `getCoreSdk`, the `sdkAction` / `sdkGet` adapters on `CoreApi`, bodies read as text and parsed by the
adapter, and specs that drive the real SDK against `vitest-fetch-mock`. `openspec/specs/core-client/spec.md` holds the
transport contract and the list of calls that stay hand-written.

| Service | Calls | Covered by the SDK |
| --- | --- | --- |
| Analytics service (`src/server/analytics/`, five classes) | about 50 | all |
| Enrichment runner (`analytics-runner-api.ts`) | 16 | none — no client exists |
| Core, already SDK-backed (bucket, user info, deployment lookups, settings, publications) | 14 | — |
| Core, still hand-written (14 clients) | about 40 | every address is in the SDK's path list |
| Admin backend, deployment manager, evaluation | — | none — no client exists |

"In the path list" is not "usable through the adapter": the `core-client` spec keeps multipart uploads, file
streaming and plain-text reads hand-written for reasons of shape, not of address. Each Core phase decides per call.

**The SDK.** Both clients are generated: `createSDK` for Core, `createAnalyticsSDK` for the analytics service (61
public operations; internal ones are skipped). What that means for a consumer:

- Types are loose. Only 25 of the 168 analytics schemas declare required fields, so most fields are optional; value
  sets are string unions, not enums.
- No runtime validation, retries, token refresh, or stream parsing.
- Breaking type changes ship in patch releases. Between `0.3.0` and `0.3.5` Core changed, among others: localized
  values (now a string or a map), pricing rates (now a string or an object), the application-type bucket-copy flag
  (boolean to a two-value string), the plugin identifier field, translator references, the user-info claims type, and
  nullability of metadata `name` / `parentPath`. How many of these reach the console's code is not measured.
- The analytics contract is taken from the service's development branch, so it can be ahead of a deployed service.
- Every `/v1/queries` operation is marked preview upstream, as are about 117 Core operations.

## Goals / Non-Goals

**Goals:**
- One SDK version, the latest, pinned.
- Every call to the analytics service goes through the SDK, with behaviour unchanged for callers.
- The SQL editor validates before a run and hints the functions SQL accepts.
- Every Core call the SDK can express goes through it; the rest is listed in `core-client` with the reason.

**Non-Goals:** see `proposal.md`.

## Decisions

### D1. Pin the exact SDK version
The caret range was chosen in Phase 1 on the assumption that a `0.x` patch is safe. The patch releases between
`0.3.0` and `0.3.5` disprove it: they carried breaking type changes. The version is pinned exactly and moved
deliberately, in a PR that runs both typecheck gates.

### D2. Analytics reuses the Core transport, envelope path only
The analytics client gets the same shape as Core: one instance per host, no stored token, the shared fetch wrapper
(request registry, `no-store`, caller's signal), `authorization` added per call, bodies read as text. The
envelope adapter covers almost every call — the `analytics` spec requires reads to return a `ServerActionResponse`
too — and A2 added three more for a delete, a file download and the one bare-value read. Error text goes through `BaseApi`'s own parser, not Core's normalizer. The pilot keeps its
own copy of the adapter rather than sharing Core's, because Phase 4 is rewriting that method; the epic's follow-up
#5641 (a shared helper for the SDK call pipelines) unifies the two once Phase 4 has landed.

### D3. Domain models stay; the SDK types are checked at the boundary
`src/models/analytics/` is imported by more than 400 source files and its types are stricter than the SDK's
(required fields, enums per the code standards). Replacing them would push optional-field handling into every
consumer. Each API method maps the SDK type to the domain model at one point, as Phase 3 did in `mappers.ts`, and a
compile-time assignability check there makes a contract drift a type error. What goes is only what restates the
contract: URL builders, request bodies that equal an SDK schema, list wrappers.
*Alternative rejected:* SDK types end to end — smaller server layer, but hundreds of call sites would handle
`undefined` the service never sends.

### D4. Behaviour that is not transport stays in the classes
The hand-written classes do more than send requests, and the SDK does none of it: unwrapping the two list envelopes,
the two-step pipeline read with its fallback, a missing access entry treated as a successful delete, CSV and catalog
downloads, the multipart catalog import, the abort signal on execute. Each is pinned by a spec before its call moves.

### D5. Shims for older response shapes stay
The contract tracks the service's development branch, so the console keeps the shims it has for shapes a deployed
service may still return. A shim is removed only when the oldest supported service version no longer needs it.

### D6. Preview operations are used as they are
The console already depends on the query operations; the preview mark changes nothing for it. D1 is the protection.

### D7. SQL hints come from the SQL catalog; the builder keeps its own
The two catalogs differ on purpose — the builder's describes the structured query, the SQL one what the SQL endpoint
accepts. The SQL view reads the SQL catalog; the builder is untouched. The hand-written keyword list shrinks to what
the catalog does not provide.

### D8. Core follows the epic; the gap list is re-checked once
Phases 4–7 run as written in #5634–#5637, one OpenSpec change each. Phase 4 is in four open pull requests, the first
of which moves the SDK to `^0.3.3` and rewrites the envelope adapter in `core-api.ts`; nothing in the analytics
track edits the Core adapter files until that lands. The generator has changed since `0.2.1` (a
fallback for responses declared as `*/*`, operations that return text), so it may now express calls it could not. The
`core-client` list of calls that stay hand-written is re-checked against the pinned version in the first Core phase
after the version move, instead of being assumed.

## Phases

Each phase is its own OpenSpec change with its own deltas and tasks, proposed when it starts. Order within a track is
fixed; the tracks are independent after phase 0.

| # | Phase | Size (estimate) |
| --- | --- | --- |
| 0 | Version move: exact pin, Core type fixes | **done** in `adopt-analytics-sdk-pilot`: pinned at `0.3.7`, zero type errors, nothing to fix |
| A1 | Analytics client, envelope adapter, four pilot calls (the two settings) | **done** in `adopt-analytics-sdk-pilot` |
| A2 | Move the calls: queries and saved queries; tables, catalog and data sync; pipelines; dashboards, setting, routes and audit | **done** in `adopt-analytics-sdk-pilot`, in one pull request; the revision snapshot read stays hand-written |
| A3 | Server specs rewritten to drive the real SDK | **done** in `adopt-analytics-sdk-pilot` |
| A4 | Boundary type checks and cleanup of URL builders, request and list-wrapper types | 2–3 days, 1–2 PRs |
| S1 | SQL editor: validate without running, error at line and column | with S2: 2–3 days, about 150–250 lines |
| S2 | SQL editor: function hints from the SQL catalog | — |
| C4 | Platform entities via `AssetApi` (#5634) | per the epic; in open pull requests |
| C5 | Toolset and external-service operations (#5635) | per the epic |
| C6 | Files and skills where the SDK fits (#5636) | per the epic |
| C7 | Streamed query-assistant chat completion (#5637) | per the epic |
| C8 | Core clients no phase names: org units, consents, catalog schemas, config file, app-runner schema, deployment configuration, remaining utility reads | new; needs an issue under the epic |

Totals: the analytics track is about two weeks, the SQL track two to three days, the Core track about one more week
across at least five changes. S1 and S2 need A1 only. A browser-verification task is a question for S1 and S2 when
they are proposed; every other phase changes no UI.

## Risks / Trade-offs

- [The version move breaks more Core types than expected] → measured in phase 0: both typecheck gates pass with no
  source change.
- [The version line collides with Phase 4, which moves to a caret range] → a one-line conflict; the team settles
  pin against range once, in whichever pull request merges second.
- [Loose SDK types hide a contract change] → D3: the boundary check fails the typecheck instead.
- [A deployed service is behind the contract] → D5, and no operation is adopted merely because the SDK has it.
- [The SDK contract disagrees with the service in places] → found in A2 and listed in the pilot's `design.md` D9;
  those bodies bypass the SDK type until A4 puts a boundary check in its place.
- [SDK-backed specs throw when the service URL is unset] → the epic's rule applies to analytics too: specs pass with
  `DIAL_ANALYTICS_API_URL` unset, and component specs that reach an SDK-backed action mock the action module.
- [A validation request on every keystroke] → S1 must debounce or validate on demand; see the open question.
- [The roadmap goes stale while parked] → the numbers above are dated; phase 0 re-reads the SDK changelog first.

## Open Questions

- S1: when does the editor validate — on demand, on pause, or before a run only — and is the error a marker in the
  editor, the existing line under it, or both?
- C4 / C6: the console has one generic "resource of any type" request where the SDK has one operation per type.
  Branch by type, or keep the generic request hand-written as #5636 already says for generic metadata?
  Answered for C6 by change `core-sdk-files-skills`: one SDK operation table per complex-resource group (skills,
  projects), in the shape of `ASSET_SDK_OPS`, chosen once when the group's client is built.
- C7: whether the SDK's streaming path is usable is for Phase 7 to decide; until then streamed answers stay
  hand-written.
- Order of the tracks: analytics first, or the epic's Core phases first.
- Whether Core serves anything the console needs outside its OpenAPI document — not checked.
