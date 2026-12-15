# Proposal

## Why

The Permissions page looks different from refreshed asset pages, making folder and unit access harder to scan. Align its layout and role summaries with existing file-manager patterns without changing the access model.

## What Changes

- Rename the visible Folder Permissions page and navigation label to Permissions, keeping its route and links intact.
- Align the tree and details surfaces with asset applications and prompts, removing collapse-all while retaining folder navigation.
- Remove icons beside folder and unit detail names; show the existing public-folder permission message with the provided locker illustration in an empty-state layout.
- Rename the creation action to Add unit with a plus icon, retaining its authorization and placement rules.
- Rename the unit removal action to Delete with a trash icon, retaining its confirmation and deletion safeguards.
- Present roles without individual card backgrounds, using capitalized names and status badges; offer everyone signed in or specified users, with an empty specified selection representing no one.
- Replace the folder and publication rules editors with subject-style claim entry: a free-text claim name, operation, values, Add, and removable assigned values, without a claim-type selector.
- Remove the `PUBLICATION_FILTERS` configuration and its documentation; custom claim names no longer depend on an environment-defined allowlist.
- Replace the shared unit marker with the provided unit SVG in all folder trees and file-manager grids.

## Capabilities

### New Capabilities

- `permissions-page`: The Permissions page shell, details presentation, public-root empty state, and shared rules-entry behavior.

### Modified Capabilities

- `org-units-folders-storage`: Unit role presentation and no-one subject selection behavior.
- `folder-list-tree`: Shared unit marker in folder trees and file-manager grids.

## Impact

- `FoldersStorage`, `RulesList`, publication permissions, `SubjectControl`, `RuleFolderContext`, localized labels, associated tests, and the provided SVG assets.
- Remove `PUBLICATION_FILTERS` from the app provider, `.env.template`, and `README.md`; existing deployment-provided values become unused.
- Asset and prompt file managers share the unit marker; other uses of `SubjectControl` retain their existing semantics and validation.
- Existing Core org-unit assignment APIs and folder rules remain unchanged.

## Non-goals

- Changing permissions semantics, unit lifecycle, API contracts, the existing route, or unrelated asset-page behavior.
- Adding a browser-verification task; the user declined it for this change.
