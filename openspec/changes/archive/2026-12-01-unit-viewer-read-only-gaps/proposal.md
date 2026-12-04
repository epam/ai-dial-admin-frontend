# Proposal

## Why

A unit user whose role is `viewer` (`read` on content namespaces, no `write`) still sees Create/Add, Save and Delete
controls in some views. Core refuses every write with a 403, so the buttons only lead to errors. The per-unit
read-only model already exists (`canWriteAt`, `useEntityReadOnlyAt`, the file manager's local `isReadOnly`); three
places simply bypass it. Core never reports `adminAccess: READ_ONLY`, so the fix has to follow the owning unit of the
open folder or entity, not a global role flag.

## What Changes

- **File-manager toolbar**: the Create/Add menu follows the unit-aware `isReadOnly`, like the grid, tree and
  create/delete/move/upload handlers next to it. It currently takes the global `isReadOnlyAdmin`
  (`FileManager.tsx` → `getToolbarOptions`).
- **Public Applications, Toolsets, Projects and Conversations detail views**
  (`Assets/Entities/Apps/View.tsx`, `Assets/Entities/Toolsets/View/View.tsx`, `Projects/View/View.tsx`,
  `Conversations/View/View.tsx`): none of them calls `useEntityReadOnlyAt`, so each gets the call with its route
  and folder and a viewer sees disabled fields and no Save/Discard/Delete. The `Platform/*` views already call it for
  config-file sources; unit roles never reach the platform bucket, so they are not touched.
- **Folder resolution**: a merged detail entity may carry its folder only under `_metadata.folderId`, so the view
  passes `folderId || _metadata?.folderId` (Applications, Toolsets, Prompts, Conversations), as the same views do
  elsewhere. Without it a legitimate editor would be locked out.
- **`ConversationButtonsWrapper`** hides Delete when the view is read-only, as `SkillButtonsWrapper` does.
- **Org-units wording (report item 7, low)**: the built-in `member` role is gone in Core. Comments and the
  `user-org-units-access` scenarios that name it are reworded to "a unit seen only as an ancestor or through
  `read org-units/**`". Behavior is unchanged: `resolveUserAccess` already needs a unit with `read` on a routable
  namespace.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `user-org-units-access`: the "create, edit and delete follow write at the owning unit" requirement also covers the
  file-manager Create/Add menu and the Applications, Toolsets, Projects and Conversations detail views; the `member`-based scenarios are
  reworded.

## Impact

- `components/Common/FileManager/FileManager.tsx` (toolbar options input).
- `components/Assets/Entities/Apps/View.tsx`, `components/Assets/Entities/Toolsets/View/View.tsx`,
  `components/Assets/Artifacts/Projects/View/View.tsx`, `components/Assets/Artifacts/Conversations/View/View.tsx`,
  `components/Assets/Artifacts/Prompts/View/View.tsx` (folder fallback only).
- `components/EntityHeaderControls/Wrappers/ConversationButtonsWrapper.tsx`.
- Comments in `utils/auth/user-access.ts` and `models/user-access.ts`.
- Shared component: `FileManager` serves Files, Prompts, Skills, Projects, Conversations and the Applications and
  Toolsets Public trees. Full admins are unaffected (`isReadOnly` equals `isReadOnlyAdmin` for them).
- No Core or backend API change.

## Non-goals

- A global "pure viewer" flag derived from the caller's units. It would leave callers with mixed roles unfixed and
  duplicate `canWriteAt`; it can follow later if more leaks appear.
- Waiting for Core to emit `adminAccess: READ_ONLY`.
- Filtering destination folders in the create dialog, or hiding empty ancestor units in the tree. Both need a
  product decision or a browser check first.
- Report items 1–6 and 8 (plugins, policies, packages, spending limits, deployments `fields`); none touch org units.
