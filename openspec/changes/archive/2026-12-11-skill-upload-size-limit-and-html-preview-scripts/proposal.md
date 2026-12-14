# Proposal

## Why

A guard the Skill file explorer needs is missing (GitHub #5833):

- The upload popup accepts a file larger than Core's 1 MiB per-file limit, enables Add, stages it, and the user learns about it only from a "Request error" after Save, with the change still staged.

## What Changes

- The upload popup rejects a file larger than a fixed 1 MiB limit with a per-row error ("Size of file is more than 1 MB", the existing `ImportI18nKey.FileSizeErrorDescription` wording), which keeps Add disabled. The popup also states the maximum file size under the drop zone.
- The `skills` spec states the limit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skills`: "Skill asset upload popup checks each file and resolves clashes" gains the size limit and the shown maximum.

## Impact

- `apps/ai-dial-admin/src/components/Assets/Artifacts/Skills/Explorer/`: `SkillUploadDialog.tsx`, `utils.ts` (`validateUploadCandidates`), `models.ts` (`UploadError`), `constants.ts`, plus their specs; `src/constants/i18n.ts` and `src/locales/en.ts`.
- No dependency change.

## Non-goals

- Reading the size limit from Core or configuration; the constant mirrors Core's default and may drift.
- Changing the CSP, `X-Frame-Options`, or framing the preview route.
- Limits on total upload size, file count, or the 1 MiB text-preview limit.
