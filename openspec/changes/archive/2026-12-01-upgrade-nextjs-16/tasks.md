# Tasks

The user declined the optional browser-verification task; the automated regression coverage below remains required.

## 1. Dependency and build setup

- [x] 1.1 Check availability of `next@16.4.6` and the Node, React, Nx, next-auth, next-international and ESLint peer requirements; update `package.json` and `package-lock.json` with a compatible set, and verify a clean dependency installation without bypassing peer conflicts. Stop and report any blocker instead of substituting a version.
- [x] 1.2 Update `openspec/config.yaml`'s Next.js version and adapt `apps/ai-dial-admin/project.json` and `apps/ai-dial-admin/next.config.js` only as necessary; retain webpack for build and serve, Nx output/package generation, SVGR, the `66mb` action limit, redirects, security headers and cache rules. Verify the production build resolves an SVG component import.
- [x] 1.3 Add or update focused unit tests for every changed build/config module, including webpack selection, SVGR, action limit, representative redirects, headers and cache exclusions; run the affected test files.

## 2. Request entry point and security

- [x] 2.1 Exercise `next-auth/middleware` and `next-international/middleware` with Next 16 Node proxy. If both are compatible, migrate `apps/ai-dial-admin/src/middleware.ts` to `src/proxy.ts`; otherwise retain middleware and record the incompatibility and test evidence. Verify there is only one entry point and preserve the matcher and composition.
- [x] 2.2 Update `apps/ai-dial-admin/src/tests/middleware.spec.ts` (renaming it if the entry point changes) and `src/utils/security/tests/csp.spec.ts` as needed. Run focused unit tests for auth enabled/disabled, valid/missing session and redirect, locale redirect/header/cookie, matcher exclusions, both CSP modes, forwarded policy, and unique nonces.
- [x] 2.3 Add or update automated built-server integration coverage for locale redirect followed by a page, API/static exclusions, report-only and enforced CSP, fresh nonces, and matching nonces on rendered scripts. Run the integration tests against the built application.

## 3. Runtime compatibility

- [x] 3.1 Adapt affected `apps/ai-dial-admin/src/app/[lang]/` pages, layouts, route handlers and actions for Next 16 only where necessary; keep dynamic authenticated data and existing response contracts. Add unit tests for all updated code and run affected tests, including auth/session refresh and representative server actions.
- [x] 3.2 Preserve `apps/ai-dial-admin/src/server/themes-api.ts` revalidation and the `src/app/api/` theme route's cache policy. Skip requests when the optional themes URL is absent, malformed, or not HTTP(S), and test fallback and valid/unreachable hosts. Run focused theme tests and a built-server regression with the theme URL unset; test authenticated responses for freshness and isolation between sessions.
- [x] 3.3 Add or update automated built-server regression tests for permanent legacy redirects and preserved query parameters, security/cache headers including theme and API exclusions, and server-action request bodies at the supported 64 MiB payload plus framing and over 66 MiB. Confirm the first reaches the importer and the second does not; run these integration tests.

## 4. Final quality gate

- [x] 4.1 Run `npm run build`, `npm run lint`, `npm run typecheck`, `npm run typecheck:specs`, `npm run format` and `npm run test`; fix failures and report actual results. Both typechecks must finish with zero errors.
