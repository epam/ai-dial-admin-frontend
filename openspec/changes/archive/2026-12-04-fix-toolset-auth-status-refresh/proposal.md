# Proposal

## Why

After a successful Log Out (or an API-key Log In) on a toolset, the toast appears but the header button and the
Authentication status keep showing the old state until the page is reloaded (issue #5752). The backend already
returns the correct status; the UI never re-reads it. Both auth-button components finish with `router.push` to the
entity's own detail URL, which is the URL the user is already on, so Next.js does not re-render the server component
and `originalToolset` keeps the stale `logged_in` data.

## What Changes

- Replace the same-URL `router.push` with `router.refresh()` after a successful sign-in or sign-out in
  `Assets/Resources/Auth/ResourceAuthButtons.tsx` and `Toolsets/Auth/AuthButtons.tsx`, matching the existing
  `ExternalServiceAuthButtons` pattern.
- On a multi-level sign-out where at least one level succeeded, refresh even if another level failed (the error toast
  for the failed level still shows), so the UI reflects what really changed.

## Capabilities

### New Capabilities
- `toolset-auth-controls`: how the Log In / Log Out buttons and the Authentication status on toolset views behave
  after an auth action completes.

### Modified Capabilities

## Impact

- `components/Assets/Resources/Auth/ResourceAuthButtons.tsx` — used by Assets > Toolsets, Platform toolsets and
  Publications views; refreshes instead of pushing.
- `components/Toolsets/Auth/AuthButtons.tsx` — AI Gateway > Toolsets view; same change.
- Specs for both button components (one is new) assert `router.refresh` instead of `router.push`.
- No API, server-action, i18n or dependency changes.

## Non-goals

- Merging the two near-duplicate auth-button components into one.
- Changing the OAuth login flow, which already reloads the page.
- Patching `selectedToolset.auth_settings` locally instead of re-reading server data.
- Touching `ExternalServiceAuthButtons`, which already refreshes.
- Adding a disabled state for unsaved edits: every header wrapper already omits these buttons while the form is dirty.
