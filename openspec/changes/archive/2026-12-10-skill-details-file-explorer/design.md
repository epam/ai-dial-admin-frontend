# Design

## Context

See `proposal.md` for the motivation. Today `Skills/View/View.tsx` owns all staging: `addedFiles: File[]`, `removedFileNames: string[]`, the `SKILL.md` state (`manifestContent`, `manifest`, `stagedManifest`) and the folder move. `Properties.tsx` renders the flat `SkillDetails` grid; `SkillManifestTab` renders the manifest form. Both are keyed by bare file name.

Constraints that shape the approach:

- Core lists a bundle with `recursive=true` but `listResourceFiles` drops `FOLDER` nodes, so the client only ever sees file paths (`DialComplexResourceFile { name }`, where `name` may contain `/`). Core has no folder primitive inside a bundle.
- Upload, delete, preview and download already take a `filePath` and run it through `encodeCorePath`, so nested paths should work end to end. That needs a test, not new server code.
- Skill Publications has its own copy of the staging (`Publications/View/use-skill-publication-staging.ts`, flat `File[]` / names, manifest fetched when the `Skill` tab opens) and renders the shared `SkillDetails` grid under `BaseProperties`. Its tabs are `Properties` / `Skill` / `Permissions` and its files are written after `updatePublication` succeeds. `SkillHeader` always renders `Tabs`.
- The reference is DIAL Chat's `SkillEditor`: a tree (`DialFoldersTree`), a header Add menu, a draft folder (`useDraftFolder`) and a selection-driven detail pane.

## Goals / Non-Goals

**Goals:** one explorer and one staging hook over path-addressed state, used by both the Assets view and the Skill Publications view; both match their specs.

**Non-Goals:** archive upload; rename/move inside a bundle; a general-purpose file editor; download of files; the Project publication view.

## Decisions

### D1. Path-addressed staging model

Replace the two flat arrays with a hook `use-skill-files-staging.ts` that exposes the merged tree and the operations. State:

- `addedFiles: StagedFile[]` where `StagedFile { path: string; file: File }` (`path` is relative to the bundle root).
- `removedPaths: string[]` (saved files to delete).
- `draftFolders: string[]` (folder paths that exist only locally).

The tree is **derived**, not stored: saved `files` minus `removedPaths`, plus `addedFiles`, plus `draftFolders`, folded into nodes by a pure `buildSkillFileTree(paths, draftFolders)` in `utils/`. A folder node is implied by the paths under it, so removing the last file of an implied folder removes the folder, and removing a folder is "stage every path with this prefix".

*Why:* a derived tree has no way to drift out of sync with the staged lists, and Save and Discard stay the two simple loops they are today. *Alternative:* storing a tree and mutating it. Rejected: Discard and "remove a folder" both turn into tree surgery.

Adding a file at an existing path: if the path is a saved file, Save re-uploads over it (the upload already overwrites); if it is already staged, the new `File` replaces the staged one. Both go through a confirm ("replace?") per the spec; the confirm uses the existing confirmation modal pattern.

### D2. Folders are local drafts that persist only through files

Create folder appends to `draftFolders` after validation (no `/`, non-empty, unique among siblings, length limit — reuse the limits `Common/FileManager` already enforces so the two surfaces agree). Save uploads files only; a draft folder with no file under it is not written and is dropped when the staging state resets after Save. This is a Core constraint, not a choice: `createResourceFolder` makes a *grouping folder above skills* and must not be used here.

*Alternative:* write a placeholder file (`.keep`) to make an empty folder real. Rejected: it pollutes the bundle that agents consume.

### D3. Component structure

Shared pieces live in `Assets/Artifacts/Skills/Explorer/` (imported by Assets and Publications, as `SkillManifestTab` is today), one component per file (`components.md` §3):

| File | Role |
|---|---|
| `SkillExplorer.tsx` | composes the panel and the detail pane; owns selection; takes the staging object and `isReadOnly` as props |
| `SkillFilesPanel.tsx` | header (count, Add menu) and `DialFoldersTree`, with `renderItemActions` for Remove |
| `SkillAddMenu.tsx` | the Add dropdown (kit `ButtonDropdown`) |
| `SkillDetailPane.tsx` | switches on selection: manifest, file preview, folder listing |
| `SkillFilePreview.tsx` | text / image / download-fallback preview |
| `SkillFolderListing.tsx` | entries of the selected folder |
| `SkillCreateFolderModal.tsx` | name input with validation |
| `SkillDialFilesPicker.tsx` | popup over the shared file browser |
| `use-skill-files-staging.ts` | D1 |
| `use-skill-manifest.ts` | the manifest fetch/stage state |
| `use-skill-staging.ts` | composes the two hooks above into one object: `isChanged`, `discard`, `reset`, `apply(path)` (manifest, removals, uploads) |
| `utils.ts`, `models.ts`, `constants.ts` | pure tree helpers, types, `SKILL_MANIFEST_PATH` |

Assets `View/View.tsx` keeps only the folder move, notifications and navigation around `apply`; it is ~300 lines of mixed concerns today and shrinks to wiring. `SkillManifestTab` keeps its props. `SkillDetails` (Publications grid) is deleted.

### D4. Selection and the manifest fetch

`selectedPath` is `View` state, default `SKILL.md`. The manifest is fetched on mount (it is the default pane, so the old "lazy on first activation" no longer saves anything) and its staged edits live in `View`, so selecting another file and coming back does not lose them (spec scenario). Removing the selected entry resets the selection to `SKILL.md`. Selection is **not** part of the staged state and is not reset by staging operations.

### D5. Preview through the attachment canvas

The detail pane draws a file with `AttachmentCanvasBody` from `@epam/ai-dial-attachment-canvas`, as `RunFilesModal` does. That gives Markdown, JSON, highlighted code, images, PDFs, Office files, audio and HTML for free, instead of a hand-rolled `<pre>` and `<img>`. How a file is shown comes from its extension, using the existing `RUN_FILE_EXTENSIONS` table of the Runs feature plus a short list of extra code extensions a skill bundle holds (`.sh`, `.yaml`, …) in `Explorer/constants.ts`. Pure builders in `Explorer/utils.ts` turn that into canvas content.

- **Text types — Markdown, JSON, code, plain text and HTML — are read** in `use-skill-file-preview.ts` (saved: the preview route; staged: `File.text()`) and handed over as text. A file over the size limit, or an extension with no view, is `isUnavailable` and shows "preview not available". A failed read becomes canvas error content with a retry that reads it again.
- **HTML is shown from its source** (`srcdoc`), not by framing the preview route. `next.config.js` sends `X-Frame-Options: DENY` on every `/api` response except `v1` and `themes`, and the middleware CSP sets `frame-ancestors 'none'`, so the page cannot frame its own route. Loosening either for one route was rejected as a security change out of scope here. The cost: scripts in a previewed page do not run, because the `srcdoc` frame inherits the page's `script-src`.
- **URL types** (image, PDF, Office, audio) are handed the preview-route URL; a retry appends `&retry=n` so the canvas loads it again.
- **Staged files** work without fetching a `blob:` URL, which the CSP's `connect-src 'self'` forbids: text and HTML from memory, an image through an object URL (`img-src` allows `blob:`), and a PDF as the `File` itself through the canvas's `loadPdf` callback. Office files and audio need that fetch (or `media-src`), so they say "preview not available" until saved. Widening the CSP was rejected.
- **The object URL is created and revoked by a single effect** and held in state. The first version made it in `useMemo` and revoked it in a cleanup effect; React Strict Mode runs that cleanup once straight after mount, so a staged image's `blob:` URL was dead before it loaded ("Could not load the file").
- **No download action** anywhere, as decided; `ApiRoute.SkillsDownload` stays unused by the UI.

*Why the canvas rather than `<img>`/`<iframe>`:* the first version rendered images with a bare `<img>` and they did not appear. Every response carries `X-Content-Type-Options: nosniff`, and Core can return an upload as `application/octet-stream`, which the browser then refuses to draw. The route is fixed too (D10); the canvas also gives one preview behaviour across the admin.

### D6. "Add from DIAL files" feeds the upload popup

`Common/StoredFilesPicker` (lifted from `Projects/View/ContextFilesPicker`, which is now a thin wrapper) lets the user multi-select stored files and downloads each into a `File`. The explorer does not stage them directly: they open the upload popup (D11) with the files already listed, as the chat editor does, so the same checks and the replace-or-duplicate step apply and the user confirms once.

### D7. Header and tabs

`SkillHeader` gains an optional `tabs` (omitted means no `Tabs` row); Assets passes none. `getTabsForAsset(t, ApplicationRoute.Skills)` is no longer called from `View.tsx`; its Skills branch in `utils/tabs/utils.ts` is deleted if nothing else reads it. `getSkillPublicationTabs` drops the `Skill` tab, leaving `Properties` and `Permissions`; `EntityViewTab.Skill` is deleted if nothing else reads it afterwards. The read-only metadata block (`ResourceInfoHeader`) renders above the two panes.

### D8. Skill Publications on the same explorer

`ComplexResourceView` swaps `useSkillPublicationStaging` for the shared `useSkillStaging({ skillPath })`; `ComplexResourceTabsContent` renders `PublicationInfoHeader`, `BaseProperties` and then `SkillExplorer` in the `Properties` tab, and no `Skill` tab. The manifest now loads on mount instead of on first tab activation (the explorer shows it by default). Save order stays: `updatePublication` first, then `apply(path)` with the path the publication had when loaded (the existing rule, so the JSON editor cannot redirect a write). `isChanged` and `discard` keep their current wiring through `activeStaging`. `SkillProperties` shrinks to `BaseProperties` plus the explorer.

*Alternative:* keep a thin publication-specific staging hook over the shared pieces. Rejected: the two hooks already have the same shape and diverge only in `apply`'s caller.

### D9. Accessibility and read-only

Follow `a11y.md`: the tree has `role="tree"` and an `aria-label` (the kit tree provides item semantics); icon-only Remove buttons carry `aria-label` with `aria-hidden` icons, and are reachable on focus not just hover; Add-menu actions are real menu items; the preview pane is a labelled region. A read-only admin (`useIsReadOnlyAdmin`) gets no Add menu and no Remove actions, and the manifest fields stay `disabled`, as now. Use `Common/RemoveButton`, not a hand-rolled trash button. Layout is a `flex` split with the tree fixed-width and scrolling independently; on narrow screens the panes stack.

### D10. The preview route serves the file's own content type

`streamRequest` (`utils/api/create-stream-request.ts`) now replaces a missing or generic (`application/octet-stream`) upstream type with the one for the file's extension, for previews only. Downloads and specific upstream types are untouched. Without it, `nosniff` makes the browser refuse an image Core returned as octet-stream.

### D11. Upload popup, drop zone and folder menu, as in the chat editor

The chat's `SkillEditor` (`libs/skill-editor`) was re-read after the first version, and its behaviour is matched:

- **Upload popup** (`SkillUploadDialog`, state in `use-skill-upload-candidates`): a kit `FileDropzone`, one `FileName` row per file with size, problem and a remove button, and Add / Cancel. Nothing is staged until Add. Validation is a pure `validateUploadCandidates` (the forbidden characters percent, semicolon and backslash, name length, repeated path, root `SKILL.md`). A file whose path exists waits for a Replace / Duplicate question (`buildDuplicatePath` numbers the copy), one at a time.
- **Drop zone** (`use-skill-file-drop-zone`, `SkillFileDropOverlay`): dragging files over the explorer shows an overlay; dropping opens the popup with them listed, targeting the selected folder or the root. Ignored for a read-only admin.
- **Folder menu**: each folder gets a menu (the three Add items from `add-menu-items.tsx`, shared with the header Add menu, plus Remove), targeting that folder. Files keep only the inline Remove, as in chat.
- **Folder view**: breadcrumbs (kit `Breadcrumbs`), `FileName` rows and a per-subfolder item count.
- **Layout**: the Files panel is separated from the detail pane by a border and both headings use the kit `dial-body-semi-text`.

Not taken from chat: archive upload (out of scope) and the collapsible mobile files summary (the panes stack below the `lg` breakpoint instead).

## Risks / Trade-offs

- **Nested paths may not round-trip through Core's bundle routes** → add a test at the `ComplexResourceCoreApi` seam for a nested `filePath`; if Core rejects nesting, the Create folder and nested-upload parts degrade to a documented limit and the spec is amended before apply.
- **`DialFoldersTree` expects `DialFile` nodes with `nodeType`, `path`, `items`** → map our tree to that shape in one place (`utils.ts`), as `FolderList` does with a cast today; do not leak the cast.
- **A folder disappears after Save if empty** may surprise users → say so in the Create folder modal's helper text; it is in the spec.
- **Preview of large or binary files** could stall the pane → text over the size limit is not fetched, and binary types are loaded by the canvas from a URL, never read as text.
- **Save ordering with mixed operations** → keep the existing order (manifest, removals, uploads, move). With paths, uploads that replace a saved path must not also be deleted: drop a path from `removedPaths` when it is re-added.
- **Larger blast radius than a tab swap** → both views are replaced, not patched, so `View.spec.tsx`, `SkillDetails.spec.tsx` and the publication view specs are rewritten. The publication Save ordering and its Project branch are the regression checks.
- **Publication `Properties` gets tall** (info header, `BaseProperties`, then the explorer) → give the explorer a fixed minimum height with its own scrolling rather than letting the page stretch.
- **Dropping download is a visible regression** for operators who used it → recorded as a decision in the proposal; the route stays so it can return as a preview-header action.

- **The Runs extension table is reused across features** (`Skills/Explorer` imports `Runs/Details/RowDetails/utils/run-file-extensions`) → it is a pure lookup; lifting it to `Common/` is a follow-up if a third feature needs it.
- **A staged Office or audio file cannot be previewed before Save** (CSP, D5) → stated in the spec; it previews normally once saved.
- **A previewed HTML page does not run its scripts** (D5) → a preview shows layout and content, which is what a reviewer needs; opening the file elsewhere is out of scope.
- **`autoFocus` is lint-forbidden**, so the create-folder field is not focused on open; the kit popup focuses its dialog and the user clicks or tabs to the field.

## Migration Plan

No data or API migration. One PR replaces both views; rollback is a revert. The shared-code touches are the optional `tabs` on `SkillHeader`, the Skill publication tab list, the Publications staging model and a possible lift of `downloadStoredFile` into a shared util.

## Open Questions

- Maximum folder-name length and nesting depth: reuse `Common/FileManager`'s limits unless Core's skill bundle documents different ones.
- Text preview size limit: pick at apply time and record it as a constant.
