# Tasks

## 1. Decode the route segment

- [x] 1.1 In `platform-roles/[id]/page.tsx` replace the raw `params.id` with `decodeURIComponent((await params.params).id)` and drop the "already decoded" comment. Verify with `npm run typecheck`.
- [x] 1.2 Update `platform-roles/tests/detail-page.spec.tsx`: pass `encodeURIComponent(name)` as `params.id`, keep the existing assertions on the decoded name, and add a `team:admin` case asserting `getRole` receives `team:admin`. Verify with `npx vitest run src/app/[lang]/platform-roles` from `apps/ai-dial-admin/`.

## 2. Quality gate

- [x] 2.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, Prettier and ESLint on the changed files; verify all exit 0.

## Workflow follow-up

- The browser-verification task was offered and declined; coverage is unit and component tests only.
- After merge, re-check that Duplicate opens for a colon-named role; if not, file it separately (non-goal here).
- Archive after review.
