# Proposal

## Why

Issue #5803: when Core's `spendingLimits.budgetMandatory` is `true`, a Try out request without the
`X-DIAL-BUDGET` header is refused with 400 `budget_indication_required`, and the Simple tab has no way to choose
a budget. The only workaround is typing the header by hand under Advanced > Headers, which needs the admin to
know a budget id they hold. Core already answers the question the panel needs: `GET /v1/user/budgets` lists the
budgets the caller holds, their default, and the `budgetMandatory` / `autoBudgetSelection` flags, for any user.

## What Changes

- When the Try out panel opens, it reads the signed-in admin's budgets from Core with the admin's own token.
- When the admin holds at least one budget, Simple mode shows a **Budget** select listing them. The chosen budget
  is sent as `X-DIAL-BUDGET`.
- When the budget is mandatory, a budget is always sent: the admin's default budget is preselected, else the first
  listed. When it is not mandatory, the select offers a "no budget" choice, preselected, so Core resolves the payer
  as it does today — an explicit default on another cost object would be refused with `cost_object_mismatch`,
  where Core skips it when none is indicated.
- A header `X-DIAL-BUDGET` set in Advanced mode takes precedence over the select.
- When the budget is mandatory and the admin holds none, the panel says so, in place of a request Core will
  refuse, and Send is disabled.
- A failed budgets read never blocks Try out: the select is hidden and Core's own answer stays the authority.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `deployment-try-out`: Simple mode offers the budget that pays for the request, sent as `X-DIAL-BUDGET`; the
  panel explains when a mandatory budget cannot be satisfied.

## Impact

- New Core call `GET /v1/user/budgets` in `server/core/` (the typed SDK has no method for it), exposed through a
  server action in `app/actions/try-out.ts` or beside it, with a model in `models/`.
- `components/TryOut/Deployment/` (`DeploymentTryOut.tsx`, `use-deployment-try-out.ts`, a new budget control,
  `utils/to-try-out-request.ts`, `utils/build-request-body.ts`), plus i18n keys.
- The Try out route and `build-core-request.ts` already forward `X-DIAL-BUDGET` (it is not in
  `BLOCKED_REQUEST_HEADERS`; the issue's workaround proves it), so the route is unchanged.
- The Tools and test-suite Try outs are separate flows and are not touched.

## Non-goals

- Reading `spendingLimits` from Core's global settings: it is admin-only configuration and says nothing about
  which budgets the caller holds.
- Setting or changing the user's default budget (`PUT /v1/user/budgets/default`).
- Caching budgets in `AppContext`: the list is per user and carries spend counters, so it is read when the panel
  opens.
- `X-DIAL-COST-OBJECT` selection.
