# Design

## Context

GitHub #5833 against the Skill file explorer (`Assets/Artifacts/Skills/Explorer/`). The explorer was built in `skill-details-file-explorer`; this change closes a gap in it.

## Decisions

### D1. The size limit is a fixed constant, checked with the other row errors

`SKILL_UPLOAD_MAX_FILE_BYTES = 1024 * 1024` in `Explorer/constants.ts` (not `TEXT_PREVIEW_MAX_BYTES`, which gates previews and merely has the same value today). `validateUploadCandidates` returns a new `UploadError.TooLarge` for a candidate whose `file.size` is above it, so the existing `errors.size > 0` already disables Add and `SkillUploadDialog` renders it through the same `ErrorText` row as the others. Every route into the popup (drop zone, drag onto the explorer, DIAL files) goes through `useSkillUploadCandidates`, so one check covers them all.

- The message reuses `ImportI18nKey.FileSizeErrorDescription` (`Size of file is more than {size} MB`) rather than adding a duplicate string.
- The maximum is shown as a `CaptionText` under the `FileDropzone`, with a new Skill explorer i18n key.
- The limit mirrors Core's default and is **not** read from Core or configuration (agreed; see proposal non-goals). If Core's limit changes, Add stays enabled for a file Core still rejects and the error appears at Save as today, so the failure mode is the present behaviour, not a new one.
- Only the per-file limit is checked. A file Core also refuses for another reason keeps failing at Save.

## Risks / Trade-offs

- Constant drift from Core's limit (D1).
