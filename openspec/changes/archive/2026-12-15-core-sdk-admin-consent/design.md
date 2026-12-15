## Context

See proposal.md. Today `AdminConsentApi` calls `getAction`, `postAction` and `sendActionRequest(..., 'DELETE')` against
`v1/admin-consent/{name}` (platform application) or `v1/admin-consent/applications/{path}`. The SDK builds its
`/v1/admin-consent/${deployment_id}` URL by plain interpolation, so `deployment_id` is `{name}` or
`applications/{path}`. Phase 5 established the pattern: pre-encode with `encodeCorePath`, send through `sdkAction` /
`sdkDelete`, and verify with a probe. This change follows Phase 5, already merged into `development`, and edits the
`core-client` requirement as Phase 5 left it.

## Goals / Non-Goals

**Goals:** move the three calls with byte-identical requests; type the status and grant body from the SDK.
**Non-Goals:** the admin DTO shape, the consent UI, the external-service consent.

## Decisions

### D1 Single `deployment_id` built as today

`getAdminConsentUrl` becomes `getAdminConsentId`, returning the platform bare name or `applications/{path}`, each
segment through `encodeCorePath`. Alternative: raw id and SDK encoding, rejected because the SDK does not encode.
Task 1.2 probes both id forms with a space, non-ASCII, `%`, `+`, `?`, `#`, `a/./b` and `a/../b` through the old client
and the SDK in one stub fetch. A dot-segment difference caused only by `Request` normalization is accepted as in Phase 5,
because a real `fetch` resolves a string URL the same way. Any accepted exception is written into the "Admin-consent
operations are SDK-backed" scenario with its exact case (for example `applications/public/a/../b` sent as
`applications/public/b`), so it is part of the spec and not only of this design. Any other difference keeps that call
hand-written.

**Probe result (task 1.2; SDK 0.3.7, the current client and the SDK through one stub fetch):**

- **URLs:** identical for both id forms (`platform/{name}` sent as `{name}`, `public/{path}` as
  `applications/public/{path}`) with `x`, a spaced Cyrillic nested path (`a%20b/%D0%BA%D0%BB%D1%8E%D1%87/x`) and
  `100%/a+b/c?d#e` (`100%25/a%2Bb/c%3Fd%23e`), for all three calls.
- **Dot-segments, accepted:** the SDK's `Request` resolves them (`a/./b` to `a/b`, `a/../b` to `b`) where the old
  client handed `fetch` the raw string. This is the accepted exception, now named in the scenario.
- **Grant body:** method, `Content-Type: application/json` and body bytes
  (`{"resources":[{"url":"skills/{current-user}/","access":["READ","WRITE"]}]}`) are identical.
- **`Content-Type` on bodiless calls, accepted:** the old client's `getAction` and `sendActionRequest` send
  `Content-Type: application/json` on the bodiless GET and DELETE. The SDK sends no `Content-Type` there, because it
  sets the header only with a body. The user accepted this. It is the SDK's behavior for every bodiless call migrated
  in Phase 4 and Phase 5, and the `core-client` requirement asks only for an `Accept` default. The scenario names it,
  and the spec asserts it. The probe file is deleted.

No call stays hand-written.

`getStatus` maps only a successful, non-empty read. A failure, or a `200` with an empty body (which both paths return as
`success: true, response: ''`), is returned unchanged, as the hand-written client did. That branch casts the envelope
to `ServerActionResponse<AdminConsentStatus>`, the type the `any`-typed old envelope had. This is the only cast in the
client, and it is on the envelope, not on an access value.

### D2 Envelope mapping

`getStatus` uses `sdkAction`; `grant` uses `sdkAction`; `withdraw` uses `sdkDelete`. The 400, 403, 404 and 409 bodies
reach `normalizeCoreError` as before. Task 1.1 confirms `getApplicationAdminConsentStatus` and
`withdrawApplicationAdminConsent` compile with `init` alone and that `grantApplicationAdminConsent` takes the typed body.

**Result (task 1.1):**

- **SDK calls:** a scratch file with the three calls, the grant body typed `SdkGrantAdminConsentRequest` and the status
  mapped from `SdkAdminConsentStatus` passed `npm run typecheck` with no cast. With `ApprovedResource.access` retyped,
  `typecheck:specs` passes too.
- **Scratch file was really compiled:** passing the grant `init` without its body made the typecheck fail on that line
  (`TS2345`, body required). The scratch file is deleted.
- **Callers:**
  - `assets-applications/actions.ts` returns the three envelopes as is.
  - `app/api/api.ts` only constructs `adminConsentApi` and is unchanged.
  - The one reader is `ResourceDependencies/use-admin-consent.ts`. It reads `success`, `response`, `errorHeader`,
    `errorMessage` and `requestId`, which `sdkAction` and `sdkDelete` fill exactly as the hand-written path did.

### D3 SDK types, admin DTO shape kept

`CoreAdminConsentStatus` is deleted. `toAdminConsentStatus` takes the SDK `AdminConsentStatus` schema type and returns
the admin `AdminConsentStatus`: `consented ?? false`, `url ?? ''` to `path`, `access ?? []`. The SDK declares all three
optional (`AdminConsentStatus.consented`, `ConsentResourceEntry.url` and `.access`). `''` is the rule
`toApprovedResources` already applies to a dependency without a target. Alternative: make the admin fields optional,
rejected because it widens every consumer in `components/Assets/Entities/Apps/ResourceDependencies/`.

`ApprovedResource.access` is typed with the SDK `ResourceAccessType`, aliased in `models/dial/resource-dependency.ts` as
`components['schemas']['ResourceAccessType']`, because the SDK exports no named type for it. This is the first
`src/models/` file to import an SDK type. Components (`Assets/Artifacts/Conversations/View/Properties.tsx`,
`Assets/utils.ts`) and `server/publications/models.ts` already do. The alias lives in the domain model rather than in
`server/core/models.ts`, so a client component never imports a server module for a type.

With the union on both sides, neither direction needs a cast. `tsc --strict` on a scratch file showed what each
direction would need:

- **Grant (admin to SDK):** the grant body takes `ApprovedResource.access` as is. Even the enum would have been
  assignable, since a string enum member is assignable to its matching literal.
- **Status read (SDK to admin):** values pass straight through. With the enum, this direction would have needed a cast,
  because a literal is never assignable to an enum and `SHARE` has no member.
- **`toApprovedResources`:** it builds `ApprovedResource` from `ResourceDependency.access` (still `ResourceAccess[]`)
  and stays assignable for the same reason as the grant.

Consumers of the consent access values are `ResourceList` and `ConsentDialog`, through `formatResource`, which joins
the strings. A `SHARE` displays as text and breaks nothing. The dependency grid's `Record<ResourceAccess, ...>` label
map in `utils/columns.tsx` reads `ResourceDependency`, not the consent status, so it is untouched.

`code-standards.md` prefers enums over string-literal unions for value sets. This union is an accepted exception: it
is the SDK's own type, aliased rather than hand-written, and an enum would reintroduce the cast this decision removes.
The `ResourceAccess` enum stays for the dependency grid and form.

This deviates from #5851, which allows an SDK type only as an exact duplicate. The SDK types are not exact duplicates
(optional fields, `SHARE`), and they are adopted by the user's decision so that a schema change in Core surfaces in
typecheck. The behavior changes are the `consented` and `url` defaults; scenarios pin both.

## Risks / Trade-offs

- [`Request` normalises a dot-segment or re-encodes a character] -> the probe in 1.2, the spec table cases, and any
  accepted exception named in the scenario (D1).
- [`consented ?? false` or `url ?? ''` changes the result for a response without the field] -> pinned by specs and
  scenarios. Whether Core ever omits these fields has not been checked against a live Core: the SDK schema only marks
  them optional. The defaults fix what the UI receives either way, and today a missing `url` reaches the UI as an
  `undefined` path.
- [a consumer of `ApprovedResource.access` relied on the enum type] -> task 1.1 runs both typechecks after the type
  change; the grep shows only `formatResource`, `ResourceList`, `ConsentDialog`, `toApprovedResources`, `actions.ts`
  and `admin-consent-api.ts` touch it, and no spec names `ApprovedResource`.

## Verification notes

Mutation check on `admin-consent-api.spec.ts` (43 cases):

- Dropping `encodeCorePath` from both id forms fails 6. These are the two `%`, `+`, `?`, `#` ids across the three calls;
  a space or non-ASCII letter is encoded by `Request` anyway.
- Disabling the platform bare-name branch fails 9, which is the three platform ids across the three calls.

Both were restored, and the spec passes 43 of 43.
