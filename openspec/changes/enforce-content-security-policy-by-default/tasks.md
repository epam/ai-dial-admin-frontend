## 1. Mode resolution

- [x] 1.1 In `apps/ai-dial-admin/src/utils/security/csp.ts`, make `resolveCspMode` return report-only only for
  `report-only` after trim and lower-case, and enforce for every other value and for no value (design D1).

## 2. Unit tests

- [x] 2.1 `apps/ai-dial-admin/src/utils/security/tests/csp.spec.ts`: no value and an empty value enforce;
  `report-only`, padded and mixed case, is report-only; `enforce`, `off`, `true` and other unknown values enforce.
- [x] 2.2 `apps/ai-dial-admin/src/tests/proxy.spec.ts`: a page gets the enforcing header when the mode is not set
  and the report-only header when it is `report-only`; the policy passed to the renderer matches in both modes.

## 3. Documentation

- [x] 3.1 In `README.md`, rewrite the `CSP_MODE` row: enforced by default, `report-only` to block nothing.
- [x] 3.2 In `.env.template`, rewrite the comment above the commented `CSP_MODE` entry.
- [x] 3.3 In `docs/INFRA-CHANGELOG.md` under the upcoming release, add a `Changed` entry: the policy is enforced
  by default, `CSP_MODE=report-only` keeps the earlier behaviour, and no other value does.

## 4. Quality checks

- [x] 4.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`,
  and fix what they report.
