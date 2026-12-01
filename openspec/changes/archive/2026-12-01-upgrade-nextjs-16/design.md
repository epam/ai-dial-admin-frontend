# Design

## Context

`package.json` pins Next.js 15.5.29; Node's declared minimum is 24.12.0. `apps/ai-dial-admin/src/middleware.ts` composes next-auth v4, next-international and per-request CSP. `apps/ai-dial-admin/next.config.js` supplies redirects, security/cache headers, a 66 MB action limit and SVGR; `apps/ai-dial-admin/project.json` explicitly selects webpack for build and serve. Theme fetches use explicit revalidation in `src/server/themes-api.ts`. See the existing CSP, session-token-refresh and asset-import-limits specs for their contracts.

## Goals / Non-Goals

**Goals:** Upgrade without weakening those contracts or changing backend request/response semantics; prove the runtime-sensitive boundaries with automated tests.

**Non-Goals:** Replacing auth or i18n libraries, enabling Cache Components, changing CSP directives or switching bundlers.

## Decisions

1. **Upgrade as a coherent dependency set.** Verify that `next@16.4.6` exists and that its Node, React, Nx, next-auth, next-international and ESLint peer requirements are compatible; upgrade only necessary related packages and regenerate `package-lock.json`. Do not mask peer conflicts. Update the Next version in `openspec/config.yaml` during implementation. A version override without resolving peers was rejected because installation alone would not establish runtime compatibility.
2. **Choose the request entry point by compatibility.** Test next-auth's `withAuth` and next-international's middleware on Next 16's Node proxy, including redirects, cookies, headers and both auth-toggle states. If both dependencies work, migrate `src/middleware.ts` to `src/proxy.ts` and adapt its tests. If either does not, retain supported middleware and document the incompatible dependency and evidence in the implementation result. Do not run both entry points or replace auth to force migration. Preserve exclusions for API and static assets, redirect-before-CSP behavior, and the request and response policy headers.
3. **Keep webpack explicitly selected.** Preserve the Nx build and serve webpack options and the SVGR rule, rather than accepting Next 16's default bundler. Preserve the current dist output and package generation. Verify an actual build resolves an SVG component import; config inspection alone cannot prove loader operation.
4. **Preserve caching and configuration behavior deliberately.** Keep dynamic authenticated pages and existing fetch policies, including theme revalidation and theme-route cache headers; don't rely on changed Next defaults. Preserve all redirects, query parameters, security headers and the `66mb` server-action body-size setting. Exercise representative real HTTP responses, including a boundary action request and an over-limit request, in automated integration tests; unit tests alone cannot establish Next's request-body enforcement or response caching.
5. **Retain CSP's request-to-renderer path.** In each mode the response policy and forwarded request policy must agree, with fresh nonces; tests cover page scripts, locale redirects, matcher exclusions and the existing CSP directive rules. This avoids relying solely on middleware mocks that cannot prove rendered script nonces.

6. **Skip invalid optional theme service URLs.** Next 16's cached fetches can stall when concurrent requests use a missing or malformed theme URL. Validate the configured base URL before fetching, returning the existing fallbacks when it is absent or not an absolute HTTP(S) URL. Keep the existing timeout and revalidation for valid URLs, including unreachable services.

7. **Raise the proxy body buffer above the action limit.** Next 16 buffers proxied requests to 10 MiB by default, truncating larger server-action imports before they reach the configured 66 MiB action limit. Set `experimental.proxyClientMaxBodySize` to `67mb` so the action limit can reject oversized requests before proxy truncation. The limit is per request and Next buffers the body, so concurrent large imports require corresponding server memory.

## Risks / Trade-offs

- [The target version or a dependency combination is unavailable] → Stop and report the blocker; do not silently substitute a version or bypass peer resolution.
- [Proxy moves execution to Node and dependency behavior differs] → Gate migration on automated auth and i18n compatibility; retain middleware when incompatible.
- [Changed rendering/cache defaults expose stale or cross-user data] → Test authenticated dynamic responses and theme-specific revalidation/header behavior; retain explicit existing cache policies.
- [Middleware unit tests miss framework behavior] → Cover real built-server responses and server-action size enforcement, in addition to focused unit tests.

## Migration Plan

Install the compatible dependency set, update the entry point and configuration only as needed, add focused tests, then run the complete quality gate. Deploy with the existing runtime configuration; if a regression appears, roll back the image and its matching lockfile/configuration together to the previous release. No backend migration or data migration is required.
