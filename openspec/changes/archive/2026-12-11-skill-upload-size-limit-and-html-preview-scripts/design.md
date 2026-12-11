# Design

## Context

GitHub #5833 and #5834 against the Skill file explorer (`Assets/Artifacts/Skills/Explorer/`). The explorer was built in `skill-details-file-explorer`; this change closes two gaps in it.

## Decisions

### D1. The size limit is a fixed constant, checked with the other row errors

`SKILL_UPLOAD_MAX_FILE_BYTES = 1024 * 1024` in `Explorer/constants.ts` (not `TEXT_PREVIEW_MAX_BYTES`, which gates previews and merely has the same value today). `validateUploadCandidates` returns a new `UploadError.TooLarge` for a candidate whose `file.size` is above it, so the existing `errors.size > 0` already disables Add and `SkillUploadDialog` renders it through the same `ErrorText` row as the others. Every route into the popup (drop zone, drag onto the explorer, DIAL files) goes through `useSkillUploadCandidates`, so one check covers them all.

- The message reuses `ImportI18nKey.FileSizeErrorDescription` (`Size of file is more than {size} MB`) rather than adding a duplicate string.
- The maximum is shown as a `CaptionText` under the `FileDropzone`, with a new Skill explorer i18n key.
- The limit mirrors Core's default and is **not** read from Core or configuration (agreed; see proposal non-goals). If Core's limit changes, Add stays enabled for a file Core still rejects and the error appears at Save as today, so the failure mode is the present behaviour, not a new one.
- Only the per-file limit is checked. A file Core also refuses for another reason keeps failing at Save.

### D2. HTML is drawn in the preview's own sandboxed frame

The archived explorer design (D5) relied on the page's `script-src` blocking scripts in the canvas's `srcdoc` frame, which only held while the CSP was enforced. Reading `@epam/ai-dial-attachment-canvas` 1.4.2 shows the frame is worse than that: for `srcdoc` without `srcdocHostUrl` it sets `sandbox="allow-scripts allow-same-origin"`, so the previewed file is same-origin with the admin. The canvas has no option to change it.

**Chosen:** `SkillFilePreview` draws HTML itself. `buildTextCanvasContent` still returns the `Html` content (the text read path is unchanged); when the content is HTML, `SkillFilePreview` renders a new `SkillHtmlPreview` (one component, own file) — `<iframe sandbox="" srcDoc={html} title=…>` — and every other type stays on `AttachmentCanvasBody`. An empty `sandbox` allows no scripts, forms, popups or same-origin access.

Rejected:
- A CSP `<meta>` prepended to the source: changes the rendering mode when it lands before a doctype and leaves `allow-same-origin`.
- Stripping `<script>`/handlers: bypassable, wrong layer.
- Relying on the enforced CSP: report-only is a supported setting.
- Framing the preview route, or an upstream canvas option: the first is a security change out of scope, the second delays the fix on a release.

Lost against the canvas: its loading overlay, "View source" toggle and iframe load-error handling for HTML. The text is already in memory when the frame mounts, so the loading overlay is not needed; a source toggle is not added.

The Runs file popup keeps the canvas frame; its same-origin exposure is a separate issue.

## Risks / Trade-offs

- Constant drift from Core's limit (D1).
- A sandbox with no tokens renders a page that needs script to show content as it looks without it; a preview is for layout and content review, as the explorer design already accepted.
