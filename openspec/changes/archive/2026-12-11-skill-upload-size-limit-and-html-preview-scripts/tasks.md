## 1. Upload size limit

- [x] 1.1 Add `SKILL_UPLOAD_MAX_FILE_BYTES` to `Explorer/constants.ts` and `UploadError.TooLarge` to `Explorer/models.ts`; make `validateUploadCandidates` in `Explorer/utils.ts` flag a candidate over the limit (exactly 1048576 bytes is accepted).
- [x] 1.2 In `SkillUploadDialog.tsx`, map `UploadError.TooLarge` to `ImportI18nKey.FileSizeErrorDescription` with the limit in MB, and add a `CaptionText` under the `FileDropzone` showing the maximum, with a new key in `SkillExplorerI18nKey` and `en.ts`.
- [x] 1.3 Unit tests in `Explorer/tests/utils.spec.ts` (over, exactly at, and under the limit) and `SkillUploadDialog.spec.tsx` (row error, Add disabled, caption, other rows unaffected, removing the row re-enables Add).

## 2. Docs and quality checks

- [x] 2.1 Fold the delta into `openspec/specs/skills/spec.md` at archive;
- [x] 2.2 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `node .claude/skills/ui-kit-review/scan-diff.mjs`, and the full `npm run test`; resolve every failure.
