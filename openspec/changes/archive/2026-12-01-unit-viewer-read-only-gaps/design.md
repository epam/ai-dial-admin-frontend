# Design

## Context

See proposal.md for the problem. The relevant mechanics:

- `AppContext` derives `isReadOnlyAdmin = isEntityReadOnly || adminAccess === READ_ONLY` and exposes
  `canWriteAt(namespace, path)`. Core never sends `READ_ONLY`, so for a unit viewer the global flag is `false`.
- `useEntityReadOnlyAt(view, path, isReadOnly?)` turns the flag on for as long as a detail view is mounted, using the
  owning unit's `write` on the route's namespace. Every edit control already reads the flag through
  `useIsReadOnlyAdmin`.
- `FileManager` computes a local `isReadOnly` the same way from the open `filePath`, and passes it to the grid, tree
  and handlers, but passes the global `isReadOnlyAdmin` to `getToolbarOptions`.
- Of the detail views, only Prompts and Skills call the hook for public entities. `Platform/Applications` and
  `Platform/Toolsets` call it for config-file sources, but unit roles never reach the platform bucket.

## Goals / Non-Goals

**Goals:**
- Every create/edit/delete control follows the same unit-aware decision, with no new mechanism.

**Non-Goals:**
- A second source of truth for "can write". `canWriteAt` stays the only one.

## Decisions

1. **Pass the file manager's local `isReadOnly` to `getToolbarOptions`.** The parameter keeps its meaning (hide
   everything when true); only the caller's argument changes. Alternative: have `FileManager` call
   `setEntityReadOnly` per folder so every `useIsReadOnlyAdmin` consumer on the list page follows. Rejected: it
   changes a global from a list page, and the list-level consumers (`TabbedAssetList`, `FlatAssetGrid`) only act on
   Platform and flat-Public sources, which unit mode never offers.
2. **Wire the public Applications, Toolsets, Projects and Conversations detail views with `useEntityReadOnlyAt`**.
   The hook is called unconditionally near the top of the view, as `Prompts/View/View.tsx` does. The folder is
   `folderId || _metadata?.folderId` for entities that can carry it only in metadata (Applications, Toolsets,
   Prompts, Conversations); a project's `folderId` is always flat. Alternative: a read-only check inside each header wrapper. Rejected:
   the fields (`Properties`) also read the flag, so only the hook fixes both.
3. **`ConversationButtonsWrapper` reads `useIsReadOnlyAdmin` and renders nothing in the button row when true**,
   matching `SkillButtonsWrapper`. Conversations have no Save, so it hides Delete only. Its `children` are
   dropped with it, as in the Skill wrapper.
4. **Wording only for item 7.** `resolveUserAccess` already requires a unit with `read` on a routable namespace, so
   empty ancestor units cannot grant unit mode. Update the comments in `utils/auth/user-access.ts` and
   `models/user-access.ts` and the spec scenarios; no logic change.
5. **Global "pure viewer" flag deferred.** Deriving read-only from "no unit grants `write` anywhere" would cover
   unaudited consumers, but must count `publications` and `role-assignments` writes too, and leaves mixed-role
   callers on the per-location path anyway. Revisit if further leaks appear.

## Risks / Trade-offs

- [`folderId` empty on a detail page locks a legitimate editor out, since `canWriteAt` is false for `''`] → the
  `_metadata?.folderId` fallback, with a spec per view for a folder known only from metadata.
- [The hook's cleanup resets the flag on unmount, so two read-only views mounted at once could clear each other's
  state] → views are route-exclusive, so no change; covered by the "ends with the view" scenario.
- [`FileManager` is shared by seven listings] → the change narrows only when `isUnitMode` is true; for full admins
  `isReadOnly` equals `isReadOnlyAdmin`, which an existing test pins.

## Open Questions

- Should the create dialog restrict the destination to folders the caller can write? Needs a product answer and a
  browser check; not part of this change.
- Should empty ancestor units be marked in the tree? Currently they open as a read-only folder with only a header.
