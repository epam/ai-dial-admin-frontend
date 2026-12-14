## Why

Phase 5 of the Core SDK migration (#5635, epic #5629). Phase 4 moved the asset operations, `APPLICATION`, `TOOLSET` and
`moveResource` onto `@epam/ai-dial-typescript-sdk` and deleted the hand-written asset fallback. Three small Core clients
still send eight calls through `getAction`, `postAction` and `sendActionRequest`: the toolset operations, the
external-service sign-in and sign-out, and the external-service consent. The archived umbrella `core-sdk-assets` named
them as the non-goal this phase picks up. The installed SDK (0.3.7) has an operation for each.

## What Changes

- `ToolsetOpsApi` sends `discoveredTools` through `getToolSetTools`, `allowedApplicationTools` through
  `getToolSetAllowedTools`, `signIn` through `toolsetSignin` and `signOut` through `toolSetSignout`.
- `ExternalServiceOpsApi` sends `signIn` through `externalServiceSignIn` and `signOut` through `externalServiceSignOut`.
- `ExternalServiceConsentApi` sends `grant` through `grantExternalServiceConsent` and `withdraw` through
  `withdrawExternalServiceConsent`.
- The SDK builds these URLs by plain interpolation of a single path parameter, so the clients pass the same
  `encodeCorePath` / `encodeURIComponent` strings as today and `/` stays a `/`. A probe against the real SDK confirms
  each URL is byte-identical to the hand-written one before the call moves; a call whose URL differs stays hand-written
  and is named in `core-client`.
- URLs, methods, bodies, the platform bare-name rule for discovered and allowed tools, and the returned
  `ServerActionResponse` envelope are unchanged. Caller signatures in `assets-toolsets`, `assets-applications` and
  `applications` actions are unchanged. Sign-in and sign-out bodies stay `Record<string, unknown>` and are cast at the
  SDK call.
- The Admin DTOs in `src/models/dial/` are audited against the SDK consent types (`ConsentResourceEntry`,
  `ConsentDeployment`, `AdminConsentStatus`); only an exact duplicate is deleted and the finding is recorded either way.

**Non-goals:** `AdminConsentApi` (admin-consent get, grant and withdraw; stays hand-written, the SDK has
`grantApplicationAdminConsent` for a later phase), `getToolSetMcp` and the external-service credential routes (unused
here), `ComplexResourceCoreApi` (Phase 6, #5636), `ConfigFileApi`, `CatalogSchemasApi` and `AppRunnerSchemaApi` (#5828),
the `GlobalSettings` DTO cleanup (#5640), the `BaseApi` non-JSON 2xx fix (#5638), and any UI or behavior change. The PR
title carries `(Issue #5635)` and no `Closes`.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `core-client`: "Calls the SDK cannot express stay on the hand-written client" names the toolset and external-service
  operations as SDK-backed, names `AdminConsentApi` as still hand-written, and gains a scenario for each of the three
  groups.

## Impact

- Code: `src/server/core/toolset-ops-api.ts`, `external-service-ops-api.ts`, `external-service-consent-api.ts`;
  `src/server/core/models.ts` only if a body needs the SDK schema type. `app/api/api.ts` wiring and the actions files
  are expected unchanged.
- Specs: `toolset-ops-api.spec.ts` is re-pointed at the SDK `Request`; `server/tests/external-service-consent-api.spec.ts` is re-pointed the same way, and a new
  `external-service-ops-api.spec.ts` covers sign-in and sign-out. `assets-applications/actions.spec.ts` ("URL-encodes each path segment") must stay green.
- Dependencies: none; the SDK stays at 0.3.7.
