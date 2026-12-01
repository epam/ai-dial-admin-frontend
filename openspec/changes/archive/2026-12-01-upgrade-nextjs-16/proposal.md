# Proposal

## Why

The app is pinned to Next.js 15.5.29. Upgrade to 16.4.6 while preserving the request, security and build contracts on which the console depends.

## What Changes

- Upgrade Next.js and the compatible framework tooling and lockfile; adapt only the APIs and build configuration required by the major-version change.
- Preserve authentication, locale routing, nonce-based CSP, caching, redirects, SVG imports and server-action payload limits. Use the Node proxy only if the current authentication and i18n dependencies work with it; otherwise retain middleware.
- Add automated regression coverage for these contracts without changing backend API behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `content-security-policy`: specify that default-locale redirects carry no page policy and their destination receives one.
- `asset-import-limits`: specify the existing request-body allowance that supports boundary-size imports.
- `initial-theme-rendering`: keep an unset or invalid optional theme URL from blocking page rendering.

## Impact

The root dependency manifest and lockfile, Nx/Next build configuration, `apps/ai-dial-admin/next.config.js`, request middleware and related tests may change. All locale pages, authentication, server actions and API routes can be affected; Core admin and deployment-manager API contracts remain unchanged.

## Non-goals

Changing user-facing workflows, replacing next-auth or next-international, enabling a new caching model, switching to Turbopack, changing CSP policy, or changing import limits.
