# Proposal

## Why

Two guards the Skill file explorer is specified to have are missing or only hold by accident (GitHub #5833, #5834):

- The upload popup accepts a file larger than Core's 1 MiB per-file limit, enables Add, stages it, and the user learns about it only from a "Request error" after Save, with the change still staged.
- A previewed HTML file runs its `<script>`. The explorer's design (D5) said scripts do not run, but that rested on the page's CSP blocking them in the `srcdoc` frame. The CSP was report-only until #5825 (enforced by default, 2026-12-11), and an operator can still run it report-only, so nothing in this repo guarantees the behaviour.

## What Changes

- The upload popup rejects a file larger than a fixed 1 MiB limit with a per-row error ("Size of file is more than 1 MB", the existing `ImportI18nKey.FileSizeErrorDescription` wording), which keeps Add disabled. The popup also states the maximum file size under the drop zone.
- The HTML preview no longer depends on the CSP to keep scripts from running. The attachment canvas renders `srcdoc` in an iframe with `sandbox="allow-scripts allow-same-origin"` (same origin as the admin), and has no option to change that. The skill preview draws HTML in its own iframe with an empty `sandbox` instead, so no script runs and the page gets an opaque origin.
- The `skills` spec states both behaviours; the archived explorer design's D5 claim is superseded by this change's design.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skills`: "Skill asset upload popup checks each file and resolves clashes" gains the size limit and the shown maximum; "Skill asset detail view previews the selected file or folder" states that an HTML page's scripts never run, whatever the CSP mode.

## Impact

- `apps/ai-dial-admin/src/components/Assets/Artifacts/Skills/Explorer/`: `SkillUploadDialog.tsx`, `utils.ts` (`validateUploadCandidates`, `buildTextCanvasContent`), `models.ts` (`UploadError`), `constants.ts`, plus their specs; `src/constants/i18n.ts` and `src/locales/en.ts`.
- No dependency change. The Runs file popup uses the canvas HTML branch (`Runs/Details/RowDetails/utils/file-content.ts`) and keeps its same-origin, script-enabled frame; that is out of scope and worth its own issue.

## Non-goals

- Reading the size limit from Core or configuration; the constant mirrors Core's default and may drift.
- Changing the CSP, `X-Frame-Options`, or framing the preview route.
- Sanitizing or stripping script out of HTML in this repo.
- Changing HTML behaviour in the Runs file popup, or a canvas upstream change.
- Limits on total upload size, file count, or the 1 MiB text-preview limit.
