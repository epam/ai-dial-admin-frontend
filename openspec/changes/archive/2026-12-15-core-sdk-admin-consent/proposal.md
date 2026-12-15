## Why

Follow-up to Phase 5 of the Core SDK migration (#5851, parent #5635, epic #5629). Phase 5 (PR #5850, merged) moved the
toolset, external-service and consent calls onto `@epam/ai-dial-typescript-sdk` and left `AdminConsentApi` out: it is
not in #5635 and has its own response mapping. It is now the last hand-written consent client, and the SDK (0.3.7) has
an operation for each of its three calls.

## What Changes

- `AdminConsentApi.getStatus` is sent through `getApplicationAdminConsentStatus`, `grant` through
  `grantApplicationAdminConsent` and `withdraw` through `withdrawApplicationAdminConsent`, using `CoreApi.sdkAction`
  (and `sdkDelete` for the withdraw, as for the external-service consent).
- The application path is passed as the single `deployment_id` parameter the way it is built today: a platform
  application by its bare name, any other as `applications/{path}`, each segment encoded with `encodeCorePath`. A probe
  against the real SDK confirms each URL is byte-identical to the hand-written one; a call that differs stays
  hand-written and is named in `core-client`.
- The private `CoreAdminConsentStatus` interface is replaced by the SDK `AdminConsentStatus` schema type, and the grant
  body is typed with the SDK `GrantAdminConsentRequest` (both through `server/core/models.ts`).
- `ApprovedResource.access` in `models/dial/resource-dependency.ts` is typed with the SDK `ResourceAccessType`
  (`'READ' | 'WRITE' | 'SHARE'`), through a `ResourceAccessType` alias of `components['schemas']['ResourceAccessType']`
  in that file. The SDK does not export the type by name. The interface keeps its shape; only the element type of
  `access` changes. With it, neither direction needs a cast. The grant body takes `ApprovedResource.access` as is, and
  the status read passes Core's values through, `SHARE` included. The dependency grid and form keep the
  `ResourceAccess` enum. Building an `ApprovedResource` from a `ResourceDependency` (`toApprovedResources`) still
  compiles, because an enum member is assignable to its matching literal.
- The SDK makes `consented`, `url` and `access` optional. `toAdminConsentStatus` keeps the admin fields required and
  maps a missing `consented` to `false`, a missing `url` to the path `''`, and a missing `access` to `[]`. The `''`
  default is the rule `toApprovedResources` already uses.
- Caller signatures in `assets-applications/actions.ts`, the `adminConsentApi` wiring in `app/api/api.ts` and the
  consent UI are unchanged. The grant body, the 400 and 409 responses and the failure envelope are unchanged.
- The `core-client` requirement drops "admin consent stays hand-written" and names the three admin-consent operations
  as SDK-backed.

**Deviation from #5851:** the issue says to keep the `CoreAdminConsentStatus` mapping, or to replace it with an SDK
type only if that type is an exact duplicate. It is not one: the SDK has `consented` optional and `SHARE` in the access
union. The SDK types are adopted anyway, for the status and for `ApprovedResource.access`, so that a change to Core's
schema surfaces in typecheck instead of in a hand-copied interface. That brings the only behavior changes in this PR,
which scenarios pin:

- the `consented ?? false` default;
- the `url ?? ''` default (today a missing `url` reaches the UI as an `undefined` path);
- `SHARE` becomes a typed value instead of one hidden behind the enum.

**Non-goals:** the external-service consent (done in Phase 5); the shape of the admin DTOs; the `ResourceAccess` enum
and the dependency grid and form that use it; any UI or behavior change beyond the defaults above; Phase 6 (#5636),
#5828, #5640, #5638. The PR title ends `(Issue #5851)` and has no `Closes`. It follows Phase 5, already merged into
`development`.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" lists the admin-consent operations as
  SDK-backed instead of hand-written; its "Admin consent stays hand-written" scenario becomes "Admin-consent operations
  are SDK-backed" and gains scenarios for a status without `consented` and a granted resource without `url` or `access`.

## Impact

- Code: `src/server/core/admin-consent-api.ts`; `src/server/core/models.ts` (two SDK type aliases);
  `src/models/dial/resource-dependency.ts` (`ResourceAccessType` alias, `ApprovedResource.access`).
- Specs: `src/server/core/tests/admin-consent-api.spec.ts` is re-pointed at the SDK `Request`;
  `assets-applications/actions.spec.ts` must stay green.
- Docs: the archived Phase 5 `design.md` (`2026-12-14-core-sdk-toolset-external-service`) gets a corrected sentence on
  `Content-Type` for the bodiless consent calls, found by this change's probe.
- Dependencies: none; the SDK stays at 0.3.7.
