# Proposal

## Why

The `Assets > Skills` detail view splits one skill across two tabs: `Properties` (a flat file grid plus read-only
metadata) and `Skill` (the `SKILL.md` form). Skill Publications repeats the same split with its own copy of the
staging. An operator cannot see a file's content without opening a new browser tab, cannot organise a bundle into
folders, and has to flip tabs to move between the manifest and its supporting files. The DIAL Chat skill editor already
solves this with a files tree beside a detail pane. Matching it makes the two products, and the two admin surfaces,
behave the same way for the same object.

## What Changes

- Replace the Skills detail view's `Properties` and `Skill` tabs with **one two-pane explorer and no tab bar**:
  - **Left, Files panel:** a header with the file count and an **Add** menu, and a folder tree of the skill's bundle
    (`DialFoldersTree` from `@epam/ai-dial-react-file-manager`, already used by `Common/FolderList`).
  - **Right, detail pane:** shows whatever is selected in the tree.
- Selecting `SKILL.md` (the default selection) shows the current `Skill` tab content: disabled Name, editable Description
  and the markdown Instructions editor (`SkillManifestTab`, reused unchanged).
- Selecting any other file shows a **preview** of it, drawn by `@epam/ai-dial-attachment-canvas` (Markdown, JSON, code, images, PDF,
  Office, audio, HTML). A file it has no view for shows a "preview not available" message. A file not saved yet previews if it is
  text, HTML, an image or a PDF.
- Every file except `SKILL.md` has a compact **Remove** action in the tree; a folder's Remove is in its own menu and stages the
  removal of every file under it.
- The Files header **Add** menu offers **Create folder** (inside the selected folder, or the skill root), **Upload files from
  device** and **Add from DIAL files**, and each folder has a menu with the same actions plus Remove. As in the DIAL Chat skill
  editor, upload opens a **popup** (drop zone, one row per file with size and any problem, Replace-or-Duplicate when a path is
  taken) and files picked from DIAL files, or dropped anywhere on the explorer, are listed in that same popup; nothing is staged
  until it is confirmed. The DIAL files popup is the shared `Common/StoredFilesPicker`, lifted from
  `Projects/View/ContextFilesPicker`.
- A selected folder shows its path as breadcrumbs and its entries with item counts.
- Files and folders are **addressed by path inside the bundle**, not by bare file name, so the same name can live in two
  folders. Staging stays local until Save, as today.
- **Skill Publications uses the same explorer.** Its `Properties` and `Skill` tabs become one explorer tab beside
  `Permissions`, which stays because it is a publication concept. The publication's name, folder and comment fields stay
  above the explorer. Both surfaces consume one shared explorer component and one shared staging hook; the Publications
  copy of the staging is retired. A publication still writes its files only after the publication itself saves.
- The read-only metadata block (path, author, created and updated dates) moves out of the Assets tab into the page header
  area so it stays visible beside the explorer.
- The per-file **download action goes away** with the flat grid: saved files are previewed in the pane.
- Stop using `getTabsForAsset` in the Skills `View.tsx`. `SkillHeader` gains an optional `tabs` so the Assets view can omit
  the tab row. `EntityViewTab.Skill` is no longer used by Skills or Skill Publications and goes if nothing else reads it.

**Decisions taken** (confirmed by the user):

1. **A folder exists only while it holds a staged or saved file.** Core has no folder primitive inside a skill bundle
   (`createResourceFolder` makes a grouping folder *above* skills). Create folder adds a temporary draft node that is
   committed by adding a file to it, as chat's `useDraftFolder` does; an empty draft is dropped on Save or Discard.
2. **No archive upload or extraction**, which chat offers.
3. **Preview uses the attachment canvas** over the existing preview route (`ApiRoute.SkillsPreview`) for saved files; staged text
   and images preview from memory. There is no download fallback. The preview route now serves a file's own content type when
   Core returns a generic one, because every response carries `nosniff`.
4. **Skill Publications is in scope** and matches the Assets explorer.

## Capabilities

### New Capabilities

None. The behaviour belongs to the existing `skills` and `skill-publications` capabilities.

### Modified Capabilities

- `skills`: **MODIFIED** "Skill asset detail view shows read-only metadata and a file listing" and "…stages file changes
  and a folder move, applied on Save", which describe the tabs and the flat file grid; **REMOVED** the Skill-tab
  requirement; **ADDED** requirements for the two-pane explorer, manifest editing, file and folder preview, Remove, the Add
  menu and temporary folders. "No Audit tab or Core-sync banner" and the shared-client requirement keep their text.
- `skill-publications`: **MODIFIED** "Skill publication read-only properties view" so its file listing is the explorer;
  **REMOVED** the Skill-tab requirement; **ADDED** a requirement that the publication explorer behaves like the Assets one
  and applies its staged changes when the publication is saved.

## Impact

- `apps/ai-dial-admin/src/components/Assets/Artifacts/Skills/View/`: `View.tsx` is rewritten around the explorer;
  `Properties.tsx` is removed or reduced to the metadata block; `SkillManifestTab.tsx` is reused.
- A new shared `Skills/Explorer/` directory holds the files tree, detail pane, preview pane, Add menu, create-folder modal,
  DIAL-files picker and one staging hook, used by both the Assets view and the publication view.
- `Publications/View/ComplexResourceTabsContent.tsx`, `ComplexResourceView.tsx` and `Properties/SkillProperties.tsx`
  render the explorer; `use-skill-publication-staging.ts` and `Publications/Assets/Skill/SkillDetails.tsx` are retired;
  `utils/tabs/utils.ts` drops the `Skill` tab from the Skill publication tabs; `Publications/View/models.ts` retypes the
  staging.
- `SkillHeader` (`EntityHeaderControls/SkillHeader`) renders without tabs when none are passed.
- `package.json` / `package-lock.json`: `@epam/ai-dial-attachment-canvas` and `@epam/ai-dial-chat-shared` move from
  `1.4.0-dev.176` to the stable `1.4.2`. Their peer range needs `@epam/ai-dial-ui-kit ^0.17.7`, so ui-kit goes from `0.17.3` to
  `0.17.7` (the minimum that satisfies them; `0.17.8` is the latest).
- `utils/api/create-stream-request.ts` (preview responses) and the shared attachment-canvas stub in `test-setup.tsx` change; the
  explorer reuses the Runs extension table (`Runs/Details/RowDetails/utils/run-file-extensions.ts`).
- Reuses `skills/actions.ts` (`uploadSkillFile`, `removeSkillFile`, `getSkillManifest`) with nested file paths. No new
  server action is expected; the nested-path round trip through `ComplexResourceCoreApi` (which already runs
  `encodeCorePath` on `filePath`) needs a test. The file listing drops `FOLDER` nodes, so folders are derived from file
  paths. The `SkillsDownload` route stays but nothing in the UI calls it.
- i18n keys are added to `constants/i18n.ts` and `locales/en.ts`.
- Test updates: `Skills/View/tests/View.spec.tsx`, `Publications/Assets/Skill/tests/SkillDetails.spec.tsx` and the
  publication view specs are rewritten; new specs for the tree, the staging hook and the picker.

## Non-goals

- Archive (zip) upload and extraction.
- Renaming or moving files and folders inside a skill.
- Persisting empty folders, or any new Core endpoint.
- Changing the skill's own folder move (still blocked by Core issue 1861).
- A download action or a download fallback for files.
- Changing the Project publication view or the Projects context-files view.
- Editing the text of non-manifest files; they are preview-only.
