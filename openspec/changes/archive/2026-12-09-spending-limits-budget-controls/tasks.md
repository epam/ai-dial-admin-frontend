# Tasks

No verification task is added: the user declined one for this change. Test tasks sit with the work they cover.

## 1. Locate the lost field

- [x] 1.1 Reproduce #5802 in a unit test through the real read-to-save path: stored `spendingLimits` with `budgetMandatory: true` and `autoBudgetSelection: false`, edit only the default cost object, assert on the body passed to `updateProperties`. In `components/SystemProperties/tests/SystemProperties.spec.tsx` (and `server/core/tests/settings-api.spec.ts` if the body is narrowed on the server). Verify by running it and recording which layer drops the fields (page state, server action, `SettingsApi.updateSystemProperties`, or the SDK call). — Done: page test (real tab and page state) and server test (real SDK against a mocked `fetch`) both pass, so neither layer drops the fields. Core's `GlobalSettings` POJO also models both.
- [x] 1.2 Fix the drop at that layer, keeping 1.1 as its regression test. Verify 1.1 passes. If the loss is inside Core or the SDK, leave 1.1 as a skipped-with-reason note in the PR description instead and continue with group 2. — Nothing in this repo drops the fields, so there is nothing to fix here; the two tests stay as passing regressions and the finding goes in the PR description.

## 2. Model and defaults

- [x] 2.1 Add `autoBudgetSelection?: boolean` and `budgetMandatory?: boolean` to `SpendingLimits` in `models/system-properties.ts`, and `true` / `false` to `DEFAULT_SPENDING_LIMITS` in `components/SystemProperties/constants.ts`. Verify `npm run typecheck` and `npm run typecheck:specs` are at zero.

## 3. Spending Limits tab switches

- [x] 3.1 Query `ai-dial-ui-kit` (`searchEntity`, `getEntityDetails`) for the switch component and its caption support, then add the two labelled, helper-texted switches to `components/SystemProperties/SpendingLimits.tsx`, disabled for a read-only admin, editing through `onChangeSpendingLimits` with `...effectiveSpendingLimits`. Add the i18n keys to `SystemPropertiesI18nKey` in `constants/i18n.ts` and `locales/en.ts`, reusing shared labels where one exists. Verify the component test in 3.2 passes.
- [x] 3.2 Extend `components/SystemProperties/tests/SpendingLimits.spec.tsx` for: stored values shown, absent fields shown at defaults without a change callback, toggling emits all four values, switches found by label (`getByRole`), disabled for a read-only admin. Verify `npx vitest run src/components/SystemProperties/tests/SpendingLimits.spec.tsx` passes (from `apps/ai-dial-admin/`).
- [x] 3.3 Extend `components/SystemProperties/tests/SystemProperties.spec.tsx`: the first edit on a blob without `spendingLimits` sends all four values; saving from another tab keeps `budgetMandatory` and `autoBudgetSelection`; Discard restores them. Verify the file passes.

## 4. Spec and final checks

- [x] 4.1 Run `openspec validate spending-limits-budget-controls --strict` and fix findings. Verify it reports the change valid.
- [x] 4.2 Run `node .claude/skills/ui-kit-review/scan-diff.mjs` and resolve or justify every hit; run lint, format, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`. Verify all pass at zero errors.
