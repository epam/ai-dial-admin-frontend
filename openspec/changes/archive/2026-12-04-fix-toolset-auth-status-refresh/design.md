# Design

## Context

See proposal.md - Why. Two components own the toolset Log In / Log Out flow and are near-copies:
`Assets/Resources/Auth/ResourceAuthButtons.tsx` (snake_case `DialToolsetResource`; Assets > Toolsets, Platform
toolsets, Publications) and `Toolsets/Auth/AuthButtons.tsx` (camelCase `Toolset`; AI Gateway > Toolsets).

Each detail page is `force-dynamic` and passes the entity to a client `View` as `originalToolset`. The View copies it
into `selectedToolset` state and resyncs on every `originalToolset` change, so the buttons and `AuthHeader` only
change when the server component re-renders. `router.refresh()` is the call that does that for the current route;
`ExternalServiceAuthButtons`, each toolset `View.tsx` after save, and the platform toolset View already use it.

The resync replaces local form state, which would lose unsaved edits. That cannot happen through these buttons:
`AssetButtonsWrapper` and `SimpleButtonsWrapper` render their `children` (the auth buttons) only when the form is not
changed, and the Publications view guards with `!isChanged &&`. A refresh is therefore only ever reachable from a
clean form.

## Goals / Non-Goals

**Goals:**
- After an auth action settles, the screen shows the server's current state.

**Non-Goals:**
- Unifying the two button components.
- Any change to the server actions, OAuth redirect flow or `AuthHeader`.
- A disabled state for the buttons; the headers already omit them while the form is dirty.

## Decisions

**1. `router.refresh()` instead of `router.push(sameUrl)`.** The pushed URL is the entity's own detail URL, so it is
the current URL and the cached server payload is reused. `replace(sameUrl)` has the same problem. `refresh()` is
explicit, adds no history entry, and keeps the URL and the active tab state. Alternative considered: locally patching
`selectedToolset.auth_settings` — rejected because it invents a second source of truth for the status and drifts
from what Core reports.

**2. Refresh once, after all levels settle, if at least one succeeded.** The existing completion counter stays; the
condition changes from "no error" to "at least one success". Error toasts per failed level are unchanged. The
success toast still appears only when nothing failed.

**3. OAuth callback keeps its `router.push`.** After the provider redirect the URL carries `?code=`, so pushing the
entity URL really changes it and strips the code. Only the non-OAuth paths pushed to the current URL.

## Risks / Trade-offs

- [`refresh()` is asynchronous, so the toast can appear a moment before the status flips] → acceptable; it is far
  shorter than the page reload it replaces.
- [Two near-duplicate components need the same edit] → covered by a spec for each; deduplication stays out of scope.
