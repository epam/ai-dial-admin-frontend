# Tasks

## 1. Show Core's reason in the failure banner

- [x] 1.1 Add `message?: string` to `TryOutFailure` and a pure `getCoreFailureMessage` util that reads a non-blank string `display_message` from a parsed body, with unit tests in `try-out-utils.spec.ts`
- [x] 1.2 In `use-deployment-try-out.ts`, set `failure.message` from the failed non-proxy response body, reusing the body already read for the Response pane
- [x] 1.3 In `TryOutFailureMessage`, prefer `failure.message` over the fixed message, keeping the ` (status)` suffix; extend `DeploymentTryOut.spec.tsx` with 403 + `display_message` (shows Core's text), 403 without it (no access), and a proxy error (fixed message)
