## Context

See proposal.md for the motivation. Today the eight calls go through `CoreApi.getAction`, `postAction` and
`sendActionRequest`. Phase 4 added `CoreApi.sdkAction`, `sdkGet` and `sdkDelete`, which reproduce those envelopes (a
failure maps to `success: false` with the normalised message, an empty 200 is a success), and `getCoreSdk` gives one SDK
per Core host. The SDK URL builders for these operations interpolate their path parameter without encoding
(`/v1/toolset/${toolset_name}/tools`, `/v1/applications/${appid}/external-services/${id}/consent`).

## Goals / Non-Goals

**Goals:** move all eight calls with byte-identical requests; keep every caller and envelope unchanged.

**Non-Goals:** `AdminConsentApi`, typed sign-in bodies, new SDK operations (`getToolSetMcp`, credentials).

## Decisions

### D1 Pre-encode the single path parameter

`toolset_name` and `appid` are one SDK parameter that can hold `/`. The clients pass `encodeCorePath(id)` (and
`encodeURIComponent(serviceId)` for the consent `id`), as `CoreUtilityApi.checkDeploymentByName` already does for
`getDeploymentInfo`. Alternative: pass the raw id and let the SDK encode; rejected because the SDK does not encode, so a
space or `%` would reach Core raw.

Task 1.2 probes the real SDK through `Request` for `x`, `toolsets/public/f/x__1`, a spaced and non-ASCII nested path,
`a/./b`, `a/../b`, and a literal `%`, `+`, `?`, `#`. For any difference it first runs the same stub fetch against the
hand-written client, so "byte-identical to today" is measured. A call that differs stays hand-written, and only then does
the `core-client` list change. The outcome is recorded here.

**Probe result (SDK 0.3.7; the old clients and the SDK called with the same ids through one stub fetch):** every URL is byte-identical for `x`, `toolsets/public/f/x__1`, a spaced and Cyrillic nested path, `100%/x` (`100%25`) and `a+b/c?d#e` (`a%2Bb/c%3Fd%23e`), for tools, allowed tools, consent grant and consent withdraw. The only difference is `a/./b` and `a/../b`: the SDK builds a `Request`, which resolves dot-segments (`a/b`, `b`), while the old client handed `fetch` a string, which the stub kept raw. A real `fetch` parses a string URL by the same WHATWG rules (`new URL("http://h/a/../b").pathname` is `/b`), so the bytes on the wire are identical and no call stays hand-written; the specs pin the resolved form. Sign-in and sign-out send the same `Content-Type: application/json` and JSON body text; consent grant and withdraw send no body, and the SDK sends no `Content-Type` on them. This is not byte-identical to the old client: its `getAction`, `postAction` and `sendActionRequest` sent `Content-Type: application/json` on every request, bodiless ones included, as the Phase 5 probe output and the `core-sdk-admin-consent` probe show. The SDK sets the header only when there is a body, so the same holds for the tools reads. (Corrected by change `core-sdk-admin-consent`; the original sentence implied the old client also sent none.)

### D2 Envelope mapping

`discoveredTools`, `allowedApplicationTools`, the two sign-in and two sign-out calls and consent `grant` use
`sdkAction`; consent `withdraw` uses `sdkDelete`, the counterpart of the `DELETE` read as raw text. Task 1.1 confirms the
SDK `init` for the consent operations needs no body or params, and that the cast `body as Record<string, unknown>`
compiles for the four sign operations; the SDK request types through `models.ts` are used only if the cast fails.

**Result:** all six `init` shapes compile with `init` alone, and `body: Record<string, unknown>` is assignable to the four sign operations without any cast, so the signatures and callers are unchanged and `models.ts` is untouched. Every caller (`assets-toolsets`, `assets-applications`, `applications` actions) returns the envelope as is, `app/api/api.ts` only constructs the clients, so no caller reads a field the SDK path fails to fill.

### D5 DTO audit

`AdminConsentStatus` (`models/dial/resource-dependency.ts`) is not an SDK duplicate: `consented` is required where the SDK type makes it optional, and `grantedResources` is `ApprovedResource { path, access: ResourceAccess[] }` against the SDK `ConsentResourceEntry { url, access }`. No SDK `ConsentDeployment` counterpart exists in `src/models/`. Nothing is deleted. `AdminConsentApi` keeps using the admin type.

### D3 Platform bare-name rule stays

A platform-bucket id is sent as the bare name, any other as `{RESOURCE_TYPE_PREFIX[type]}{path}`. The existing comment in
`toolset-ops-api.ts` explaining why stays; only the URL constants go.

### D4 AdminConsentApi stays out

It shares the consent area but is not in the issue and has its own response mapping (`CoreAdminConsentStatus`). The
proposal and the `core-client` requirement name it as still hand-written so it is not mistaken for forgotten.

## Risks / Trade-offs

- [`new URL` or `Request` normalises a dot-segment or re-encodes a character] -> the probe in 1.2 and the table cases for
  `a/./b`, `a/../b`, `%`, `+`, `?`, `#`; a differing call stays hand-written.
- [openapi-fetch serialises a body differently from `postAction`, e.g. an empty body or `Content-Type`] -> the spec table
  asserts `Content-Type` and the body text for sign-in and sign-out, and an empty body for consent.
- [a caller reads an envelope field the SDK path no longer fills] -> task 1.1 audits every read of
  `ServerActionResponse` in the three actions files and `app/api/api.ts`, and each client gets one pinned failure case.

## Verification notes

Mutation check on `toolset-ops-api.spec.ts`: dropping the platform bare-name strip fails 4 cases; removing `encodeCorePath` from `getToolSetTools` fails 2 (`%`, `+`, `?`, `#` id for a toolset and an application; a space or non-ASCII letter is encoded by `Request` anyway). Both restored.

Mutation check on the consent spec: replacing `encodeCorePath(appPath)` with `appPath` fails 2 cases (the `%`, `+`, `?`, `#` app, for grant and withdraw), and replacing `encodeURIComponent(serviceId)` with `serviceId` fails 2 (the service id `svc 1/é`, for grant and withdraw). Both restored.

Mutation check on `allowedApplicationTools`: replacing `encodeCorePath(deploymentId)` with `deploymentId` in `getToolSetAllowedTools` fails 6 cases: the four ids containing `&` (which `Request` leaves raw, against the expected `%26`) and the two with `%`, `+`, `?`, `#`. Restored; the spec passes 34 of 34.
