# Tasks

## 1. Assets / Platform / Publications toolset auth buttons

- [x] 1.1 In `Assets/Resources/Auth/ResourceAuthButtons.tsx`, replace the same-URL `router.push` with `router.refresh()` after sign-out and after non-OAuth sign-in, refreshing once all levels settle when at least one succeeded. Verify with the component spec: success, one-level-fails and all-fail cases assert `refresh` called or not called and no `push`.

## 2. AI Gateway > Toolsets auth buttons

- [x] 2.1 In `Toolsets/Auth/AuthButtons.tsx`, make the same refresh change as 1.1 for sign-out and non-OAuth sign-in. Verify with the new component spec using the same cases.

## 3. Gates

- [x] 3.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, `node .claude/skills/ui-kit-review/scan-diff.mjs`, then the two affected spec files with `npx vitest run` from `apps/ai-dial-admin/`; all must pass with zero new type errors.

## Workflow follow-up

- Archive the change after review so `toolset-auth-controls` becomes a main spec.
