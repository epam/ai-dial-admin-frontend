# Design

## Context

`FoldersStorage` wraps the shared `DialFoldersTree` in a separate `CollapsibleSidebar` with a collapse-all action; asset pages use the file-manager presentation. `RuleFolderContext` supplies selection, controlled expansion, lazy loading, and deep-link handling. Unit-role subjects share `SubjectControl` with policy assignments, whose empty specified selection remains invalid. The two supplied SVG assets are currently untracked workspace files.

Folder permissions and publication permissions share the `RulesItem` editor, whose attribute list comes from `PUBLICATION_FILTERS` via `RuleFolderProvider`. Rules carry source, operation and targets; equal and contain allow multiple values, while regex has one raw expression. Inherited rules and publication comparisons also use the shared rendering components.

## Goals / Non-Goals

**Goals:**
- Reuse asset tree and surface patterns without losing rule-folder behavior or changing permission semantics.
- Derive role badges from the editable subject draft, including all email, role, and custom-claim values.
- Use the shared unit marker consistently wherever the file manager renders a unit folder.

**Non-Goals:**
- A full file-manager grid or file operations on the Permissions page.
- Changes to Core APIs, role names, routes, unit authorization, or policy assignment validation.

## Decisions

### Reuse tree presentation, not asset operations

Reuse the file-manager tree and matching shell/surfaces with the existing `RuleFolderContext` adapter. Remove the sidebar's extra collapse-all action. A wholesale `FileManager` replacement would bring asset grid and file actions into a permission editor and risks changing navigation semantics. Keep the existing route and translate the shared navigation label instead of renaming identifiers or paths.

### Scope the public empty state to the root

Render `locker.svg` and the existing localized message as a centered file-manager-style empty state only for the selected public root. The current `RulesList` single-entry condition can apply to other folders, so do not substitute the empty state for every single-entry rules map. Keep folder/unit header actions and ownership branching intact while removing decorative heading icons.

### Normalize the role editor's empty subject locally

Present no stored assignments as `Specified` with zero tags in the unit-role draft or its adapter. Treat this as equivalent to zero assignments when comparing, saving, reloading, and discarding. Do not globally redefine `Nobody` or the shared control's validation: other consumers use different semantics. Supply role-specific radio labels without changing policy-assignment wording. Preserve read-only rendering of unknown Core predicates and do not assert a badge for an unrepresentable state.

### Derive badges from visible draft state

Calculate status from mode and current tags, not the baseline, so changes and discard update immediately. Count each displayed target tag across all claim sources. Use the design-system badge colors with text as well as color; capitalize role labels for display only, keeping original names for API calls and accessible grouping.

### Replace the shared unit marker

Update `UnitFolderIcon` to use `public/images/unit.svg`, retaining decorative accessibility and expected sizing in `FolderList` and `FileManager` trees/grids. Keep the supplied colors unless theme contrast testing demonstrates a problem. `locker.svg` is also decorative because the existing message supplies its meaning. Include both user-provided untracked assets in the eventual implementation without overwriting unrelated changes.

### Share claim entry without changing rule semantics

Extract or extend the subject control's claim-entry and assigned-values pieces rather than forcing folder rules into its subject-only model: the latter groups by source with `EQUAL` and would lose `CONTAIN` and `REGEX`. Use a free-text claim name, operation selector, values input and Add action, followed by removable assigned entries and Clear all. Match subject-control entry, deduplication, disabled and focus behavior where compatible; keep regex as one raw expression rather than splitting commas inside it. A rule entry's identity must include its operation as well as claim and value. Apply the editor to both folder and publication permissions while keeping inherited rules and compare views read-only.

Preserve existing source strings and targets when loading and saving, including sources that the subject-control custom-claim selector reserves for its own special modes. Do not silently reinterpret or discard existing rules, collapse independent operations, or impose subject-specific reserved names on folder rules. Existing per-folder inheritance, OR grouping, draft/save and publication comparison semantics remain unchanged. Remove the provider's attributes prop and `PUBLICATION_FILTERS` references in the app, `.env.template`, and `README.md`; do not touch local environment files.

### Keep deletion safeguards

Change only the unit detail action's label and icon; reuse its existing destructive styling, authorization checks, confirmation dialog, recursive deletion and error handling rather than substituting generic file deletion.

## Risks / Trade-offs

- [Tree restyling disrupts lazy loading, selection or keyboard support] → Keep the context-driven adapter and cover expansion, deep links and accessibility in focused tests.
- [Empty specified subject accidentally changes a policy or sends incorrect writes] → Scope normalization to unit roles and test no-op, clear, save, discard, reload and other shared-control consumers.
- [Unknown subjects or mixed everyone assignments are misrepresented] → Preserve the read-only foreign branch and existing everyone precedence; never derive an assigned count from unknown rules.
- [Hard-coded SVG colors have insufficient contrast in a theme] → Check the rendered asset against supported theme tokens while implementing; preserve accessible text and use an appropriate theme-compatible variant if needed.
- [Single-entry inherited rules lose their existing behavior] → Restrict the illustration to the public root and test a non-root single-entry rules map.
- [Rules are altered by subject-only normalization or comma splitting] → Preserve source, operation, targets and regex text, and test round trips with mixed operators and inherited/compared rules.
- [Removing a deployment setting silently changes available claims] → Document that the allowlist is removed, not replaced; regression-test unrestricted claim entry in both editors and leave local configuration to its owner.
