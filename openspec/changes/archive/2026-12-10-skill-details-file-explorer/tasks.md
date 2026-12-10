# Tasks

All paths are under `apps/ai-dial-admin/src/`. `X/` is `components/Assets/Artifacts/Skills/Explorer/` (shared by Assets and
Publications) and `V/` is `components/Assets/Artifacts/Skills/View/`. No browser-verification task: the user chose unit
tests only for this change.

## 1. Path model and tree helpers

- [x] 1.1 Add `X/models.ts` (`StagedFile`, `SkillTreeNode`, selection types) and `X/constants.ts` (`SKILL_MANIFEST_PATH = 'SKILL.md'`, folder-name limits reusing `Common/FileManager`'s, text-preview size limit); verify `npm run typecheck` passes.
- [x] 1.2 Add `X/utils.ts` with `buildSkillFileTree(paths, draftFolders)`, `getChildEntries(tree, folderPath)`, `getPathsUnder(folderPath, paths)`, `validateFolderName(name, siblings)` and the map to `DialFile` nodes for `DialFoldersTree`; verify `X/tests/utils.spec.ts` covers nesting, implied folders, draft folders, `SKILL.md` first, prefix removal and each validation error, and passes.

## 2. Shared staging hooks

- [x] 2.1 Add `X/use-skill-files-staging.ts` (`addedFiles`, `removedPaths`, `draftFolders`; add, replace, remove file, remove folder, create folder, reset; a re-added removed path leaves `removedPaths`); verify `X/tests/use-skill-files-staging.spec.ts` covers each operation, folder removal dropping staged files and staging saved ones, and reset.
- [x] 2.2 Add `X/use-skill-manifest.ts` (fetch `SKILL.md` on mount via `getSkillManifest`, `manifest`, `stagedManifest`, `isManifestChanged`, setters, reset); verify `X/tests/use-skill-manifest.spec.ts` covers the load, a failed load notification, a staged edit and a reset.
- [x] 2.3 Add `X/use-skill-staging.ts` composing 2.1 and 2.2 into `isChanged`, `discard`, `reset` and `apply(path)` (manifest, then removals by path, then uploads at their paths; draft folders without files are not written; stops at the first failure and returns its result); verify `X/tests/use-skill-staging.spec.ts` covers the request order and paths, a mid-save failure, discard making no request, and an empty draft folder making no request.

## 3. Panes

- [x] 3.1 Add `X/SkillFilePreview.tsx` (text through `ApiRoute.SkillsPreview`, image, PDF, "preview not available" message with no download action; staged files through an object URL revoked on change; size guard); verify `X/tests/SkillFilePreview.spec.tsx` covers each type, the staged file and the unavailable message, and asserts no download control.
- [x] 3.2 Add `X/SkillFolderListing.tsx` (direct entries, activate to select, empty state); verify `X/tests/SkillFolderListing.spec.tsx`.
- [x] 3.3 Add `X/SkillDetailPane.tsx` switching on selection between the existing `SkillManifestTab`, the file preview and the folder listing; verify `X/tests/SkillDetailPane.spec.tsx` asserts the right child for `SKILL.md`, a file and a folder.

## 4. Files panel and Add actions

- [x] 4.1 Add `X/SkillFilesPanel.tsx` (header with file count, `DialFoldersTree` with `renderItemActions`, selection, Remove via `Common/RemoveButton` on every entry except `SKILL.md`, none for a read-only admin, `aria-hidden` icons and a labelled tree); verify `X/tests/SkillFilesPanel.spec.tsx` queries by role and covers Remove presence per row type and read-only.
- [x] 4.2 Add `X/SkillAddMenu.tsx` (kit `ButtonDropdown`: Create folder, Upload files from device, Add from DIAL files; targets the selected folder or the root; hidden for a read-only admin); verify `X/tests/SkillAddMenu.spec.tsx` covers the three items and the target rule.
- [x] 4.3 Add `X/SkillCreateFolderModal.tsx` with name validation and the helper text that an empty folder is not saved; verify `X/tests/SkillCreateFolderModal.spec.tsx` covers empty, `/`, duplicate and a valid name.
- [x] 4.4 Lift `Projects/View/ContextFilesPicker.tsx` into a shared `components/Common/StoredFilesPicker/` (picker plus `downloadStoredFile`), keep `ContextFilesPicker` as a thin wrapper with the project labels, and use the shared picker from the explorer instead of a separate Skills picker; verify `StoredFilesPicker.spec.tsx` covers confirm handing over the downloaded copies, cancel forgetting the selection and a download error notification, and the Projects picker and context-files specs still pass.
- [x] 4.5 Superseded by 8.4: replacing an existing path is asked in the upload popup (Replace or Duplicate).
- [x] 4.6 Add `X/SkillExplorer.tsx` composing the panel, Add menu, modals and detail pane with selection state defaulting to `SKILL.md` and reset to `SKILL.md` when the selected entry is removed; verify `X/tests/SkillExplorer.spec.tsx` covers default selection, selection surviving a staged change, manifest edits surviving a selection change, and read-only.

## 5. Assets view

- [x] 5.1 Make `tabs` optional on `EntityHeaderControls/SkillHeader.tsx` so omitting it renders no `Tabs` row; verify its spec covers both cases.
- [x] 5.2 Rewrite `V/View.tsx` around `SkillExplorer` and `useSkillStaging`: no tabs, the metadata block above the panes, `apply` followed by the folder move, notifications and navigation as today; delete `V/Properties.tsx` if nothing else imports it.
- [x] 5.3 Verify `V/tests/View.spec.tsx` (rewritten) covers the `skills` delta: no tab bar, default selection, staged remove, add, folder create with and without a file, Save request order and paths, Discard making no request, a rejected manifest save, and the folder move still working.
- [x] 5.4 Verify a nested `filePath` upload, delete and preview reach Core encoded per segment through `ComplexResourceCoreApi` (extend its existing spec); if Core cannot take nested paths, stop and amend both spec deltas before continuing.

## 6. Skill Publications view

- [x] 6.1 In `Publications/View/ComplexResourceView.tsx` replace `useSkillPublicationStaging` with `useSkillStaging({ skillPath })`, keeping `updatePublication` first and `apply(path)` second with the path the publication had when loaded; retype `Publications/View/models.ts`; delete `use-skill-publication-staging.ts`.
- [x] 6.2 In `Publications/View/ComplexResourceTabsContent.tsx` and `Publications/Properties/SkillProperties.tsx` render `BaseProperties` above `SkillExplorer` in the `Properties` tab and remove the `Skill` tab content; drop the `Skill` tab from `getSkillPublicationTabs` in `utils/tabs/utils.ts`, and delete `EntityViewTab.Skill` and the Skills branch of `getTabsForAsset` if nothing reads them; give the explorer a minimum height with its own scroll.
- [x] 6.3 Delete `Publications/Assets/Skill/SkillDetails.tsx` and its spec; verify a grep finds no remaining import.
- [x] 6.4 Verify the rewritten Publications specs (`ComplexResourceView`, `ComplexResourceTabsContent`, `SkillProperties`, tab utils) cover the `skill-publications` delta: tabs are `Properties` and `Permissions`, `SKILL.md` selected on open, staged files and folders written after `updatePublication`, an empty folder not written, discard making no request, and read-only; and that the Project publication specs pass unchanged.

## 7. i18n and docs

- [x] 7.1 Add the new keys to `constants/i18n.ts` and `locales/en.ts`, reusing shared keys first (Add, Remove, Cancel, Confirm, NoFiles); verify `npm run typecheck` and the key-coverage specs pass.
- [x] 7.2 Run `node .claude/skills/ui-kit-review/scan-diff.mjs` and resolve or justify every hit; update `docs/` pages that describe the Skills or Skill Publications tabs, if any, and verify with a grep that none still mentions the `Skill` tab.

## 8. Chat parity and preview fixes

Added after the first version was tried against the DIAL Chat skill editor and a real Core.

- [x] 8.1 Make the preview route serve a file's own content type when Core's is missing or generic (`utils/api/create-stream-request.ts`); verify `create-stream-request.spec.ts` covers images and PDFs with a generic or missing type, a specific type kept, an unknown extension, and downloads untouched.
- [x] 8.2 Replace the hand-rolled preview with `AttachmentCanvasBody`: `Explorer/utils.ts` content builders over the Runs extension table plus extra code extensions, `use-skill-file-preview.ts` and `SkillFilePreview.tsx`; staged previews limited to text and images (CSP); extend the shared canvas stub in `test-setup.tsx`; verify `SkillFilePreview.spec.tsx` and `utils.spec.ts` cover each content type, size limit, error and retry, and the Runs specs still pass.
- [x] 8.3 Give the preview host a definite height at every width (`h-[max(320px,60dvh)]`), as the chat does, so the canvas cannot collapse in the stacked layout.
- [x] 8.4 Replace the native file picker and replace-confirmation with `SkillUploadDialog` (drop zone, rows, validation, Replace/Duplicate) over `use-skill-upload-candidates.ts`, with `resolveCandidatePath`, `buildDuplicatePath` and `validateUploadCandidates`; route files picked from DIAL files through it; verify its specs.
- [x] 8.5 Add drag-and-drop onto the explorer (`use-skill-file-drop-zone.ts`, `SkillFileDropOverlay.tsx`) and a menu per folder (shared `add-menu-items.tsx` plus Remove); verify their specs and the explorer spec.
- [x] 8.6 Folder view with breadcrumbs, `FileName` rows and item counts; panel separated from the detail pane; headings in the kit typography; inline Remove on files only and compact (`ElementSize.Small`), a folder's Remove in its menu; verify `SkillFolderListing.spec.tsx` and `SkillFilesPanel.spec.tsx`.

- [x] 8.7 Move `@epam/ai-dial-attachment-canvas` and `@epam/ai-dial-chat-shared` to stable `1.4.2` and `@epam/ai-dial-ui-kit` to `0.17.7` (the canvas's peer range); drop the stale `@epam` lock entries so npm re-resolves them; verify `npm run typecheck`, `npm run typecheck:specs` and the Common, Assets, Runs, Publications, header, API and server specs pass on the new versions.
- [x] 8.8 Fix staged previews: create and revoke the object URL in one effect (Strict Mode), show HTML from its source instead of framing the route, and give a staged PDF to the viewer through `loadPdf`; verify `SkillFilePreview.spec.tsx` covers each, including a Strict Mode render, and `utils.spec.ts` the HTML and PDF classification.

## 9. Quality gates

- [x] 9.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs` and `npm run test`, and verify all pass with zero type errors; run `openspec validate skill-details-file-explorer --strict`.

## Workflow follow-up

- Archive the change after review; the `skills` and `skill-publications` deltas then fold into their consolidated specs.
