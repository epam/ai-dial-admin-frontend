# Proposal

## Why

Issue #5802: with `spendingLimits.budgetMandatory` set to `true` in Core, editing the default cost object on the
Spending Limits tab and saving leaves `budgetMandatory` `false`. The tab models only `mode` and
`defaultCostObject`, although Core's `SpendingLimits` also carries `autoBudgetSelection` and `budgetMandatory`,
so an admin cannot see or change either of them, and a save drops `budgetMandatory`. Core defaults make this easy
to miss for `autoBudgetSelection` (`true`) and silent for `budgetMandatory` (`false`).

## What Changes

- The Spending Limits tab gains two switches: **Auto budget selection** (`autoBudgetSelection`, Core default
  `true`) and **Budget mandatory** (`budgetMandatory`, Core default `false`), each with helper text.
- The `SpendingLimits` model and the displayed defaults gain both fields, so an absent `spendingLimits` shows
  Core's defaults without making the page dirty, and the first edit materializes all four values, as it does for
  the existing two.
- A save carries every `spendingLimits` field the read returned. The cause of the reported reset is not yet
  located: it is found first during implementation, by comparing the read response with the update request body,
  and fixed at its source.
- Both switches are disabled for a read-only admin and are addressable by label.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `system-properties`: the Spending Limits tab exposes `autoBudgetSelection` and `budgetMandatory`; a save
  preserves every `spendingLimits` field, including ones the tab did not edit.

## Impact

- `apps/ai-dial-admin/src/models/system-properties.ts`, `components/SystemProperties/SpendingLimits.tsx`,
  `components/SystemProperties/constants.ts` (`DEFAULT_SPENDING_LIMITS`), `SystemProperties.tsx`, i18n keys in
  `constants/i18n.ts` and `locales/en.ts`.
- Possibly `server/core/settings-api.ts` or the typed SDK call, depending on where the field is lost.
- No new endpoint. Other readers of `spendingLimits` (`platform-keys/actions.ts` reads only `mode`) are
  unaffected.

## Non-goals

- Reading Core's configuration-file value of `spendingLimits`. The page still sees only the API-written blob, and
  the existing override note on the tab stays.
- Changing how Try out copes with `budgetMandatory` — that is `try-out-budget-selection`.
- Moving global settings into `AppContext`.
