## 1. Checks that gate the work

- [x] 1.1 SDK type compile check, before any other work: in a scratch edit confirm `getToolSetTools`, `getToolSetAllowedTools`, `grantExternalServiceConsent` and `withdrawExternalServiceConsent` compile with `init` only (no body or params required), and that `{ ...init, body: body as Record<string, unknown> }` compiles for `toolsetSignin`, `toolSetSignout`, `externalServiceSignIn` and `externalServiceSignOut`; if a cast fails use the SDK request type through `server/core/models.ts`; also audit every read of `ServerActionResponse` (`status`, `errorMessage`, `errorHeader`, `response`) from these clients in `assets-toolsets/actions.ts`, `assets-applications/actions.ts`, `applications/actions.ts` and the `app/api/api.ts` wiring (expected unchanged, say so); record the outcome in `design.md` D2
- [x] 1.2 Probe the installed SDK (0.3.7) through a throwaway stub-`fetch` file (delete it afterwards): URL, method, `Content-Type` and body text of the eight operations for ids `x`, `toolsets/public/f/x__1`, a spaced and non-ASCII nested path, `a/./b`, `a/../b`, and a name with `%`, `+`, `?`, `#`; compare with `encodeCorePath` output and, for any difference, with the current hand-written client run through the same stub; record the result in `design.md` D1 and name any call that stays hand-written in the `core-client` delta
- [x] 1.3 DTO audit: compare `AdminConsentStatus` (`src/models/dial/resource-dependency.ts`) and any consent DTO under `src/models/dial/` with the SDK `ConsentResourceEntry`, `ConsentDeployment` and `AdminConsentStatus`; delete only an exact duplicate with no admin-only field; record the finding in `design.md`

## 2. Clients

- [x] 2.1 `server/core/toolset-ops-api.ts`: `discoveredTools`, `allowedApplicationTools`, `signIn`, `signOut` through `sdkAction` with `encodeCorePath(id)` as the path parameter and the platform bare-name strip unchanged; delete the three URL constants; keep the class comment
- [x] 2.2 `server/core/external-service-ops-api.ts` and `external-service-consent-api.ts`: sign-in and sign-out through `sdkAction`, consent `grant` through `sdkAction` and `withdraw` through `sdkDelete`, `encodeCorePath(appPath)` and `encodeURIComponent(serviceId)` as before; delete the URL constants and `getConsentUrl`

## 3. Specs

- [x] 3.1 Re-point `server/core/tests/toolset-ops-api.spec.ts` at the SDK `Request` (the client is built with `new ToolsetOpsApi({ host: CORE_TEST_URL })`; no env stub is needed), table-driven in the shape of `asset-api-versioned.spec.ts`: literal URL, method, `Content-Type` and body text; platform and custom ids for tools and allowed tools, each with a space, non-ASCII, nested folder, `a/./b`, `a/../b`, `%`, `+`, `?`, `#` cases as the probe allows; 403, 404, 500 and empty-200 outcomes; one failure case pinned
- [x] 3.2 Re-point `server/tests/external-service-consent-api.spec.ts` (consent, keeping its text-body and 404 cases) and add `server/core/tests/external-service-ops-api.spec.ts` in the same shape: sign-in and sign-out URL, method, `Content-Type` and body; consent grant and withdraw with a nested spaced app path (no `%2F`) and an empty body; one failure case each; keep `assets-applications/actions.spec.ts` "URL-encodes each path segment" green
- [x] 3.3 Mutation check: break the platform bare-name strip and then the encoding and confirm the specs fail (the table holds both a platform and a custom id); record the failing counts in `design.md`, then restore

## 4. OpenSpec bookkeeping and gates

- [ ] 4.1 After archive, confirm `core-client` lists the toolset and external-service operations as SDK-backed, names `AdminConsentApi` as hand-written, and has the three new scenarios
- [x] 4.2 From `apps/ai-dial-admin/`: `npx vitest run src/server/core src/app` for the touched specs, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint`, `npm run lint:specs`, `npx prettier --check` on touched code and `openspec/`; `git ls-files --eol` shows no `w/crlf`, comments ASCII
- [x] 4.3 `openspec validate core-sdk-toolset-external-service --strict`, and `openspec validate --all --strict` against the baseline recorded on `development` (`asset-list-rows`, `direct-core-version`, `image-create-popup`); then one quiet `npm run test` as the final gate, reading the real `exit code=` and `signal=`
