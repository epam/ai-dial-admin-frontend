# Design

## Context

See proposal.md. Try out sends through the admin server (`app/api/deployments/try-out/route.ts`) with the
admin's token. `build-core-request.ts` filters headers against `BLOCKED_REQUEST_HEADERS`, which does not
include `x-dial-budget`, so a header the client supplies already reaches Core. `useDeploymentTryOut` keeps the
Advanced headers in `template.headers` and builds the request in `toTryOutRequest`. The interface lookup is a
server action (`getTryOutInterfaces`) read in a `useEffect`. The typed SDK has no method for
`GET /v1/user/budgets`; `CoreUtilityApi.getUserRoleAssignments` shows the hand-written `getAction(url, token)`
pattern for such calls.

Core, for reference (`ai-dial-core/docs/dynamic-settings/policies.md`): a budget indicated by header must be on
the call's cost object or the call is refused with 400 `cost_object_mismatch`; a default budget on another cost
object is skipped when nothing is indicated; `budgetMandatory` refuses any call that indicates none, in every
mode.

## Goals / Non-Goals

**Goals:**
- A mandatory budget never makes Simple mode fail for want of a header the panel could have sent.
- No new behaviour when a budget is not mandatory, beyond an opt-in choice.

**Non-Goals:**
- Knowing the call's cost object client-side. It comes from a token claim Core reads; the panel cannot, so a
  mismatched pick is left to Core's 400, which names the cost object.

## Decisions

**1. Read budgets, not settings.** A new `CoreUtilityApi.getUserBudgets(token)` (`GET v1/user/budgets`, via
`getAction`), a typed model in `models/dial/` mirroring the response (`autoBudgetSelection`, `budgetMandatory`,
`defaultBudget`, `budgets[]` with `budget`, `displayName`, `costObject`, `default`), and a server action in
`app/actions/try-out.ts`. Only the fields Try out uses are typed. Works for any caller, so unit-mode admins are
covered, which a settings read would not be.
*Alternative:* global settings. Rejected: admin configuration; it says "mandatory" but not which budgets the
caller holds. *Alternative:* an `AppContext` copy. Rejected: per-user, carries spend counters.

**2. A second effect in `useDeploymentTryOut`, same shape as the interface lookup.** Own state
(`budgets`, a settled flag, a stale-read guard keyed on `deployment`), failure folded to "no budgets" because a
failed read must not block. The hook returns the budget state and `onChangeBudget`. Send additionally requires
the read to have settled, so a mandatory budget cannot be sent before it is known; the form itself still appears
as soon as the interfaces are read.

**3. Header resolved at send, in a pure util.** `utils/resolve-budget-header.ts` takes the selection and the
Advanced headers and returns the headers to send: the Advanced `X-DIAL-BUDGET` (matched case-insensitively) wins,
else the selection, else none. `toTryOutRequest` receives the merged headers. The selection is its own state, not
written into `template.headers`.
*Alternative:* write the selection into `template.headers`. Rejected: it needs two-way syncing between the
select and an editable list, and edits in Advanced would have to move the select. The cost of the chosen
approach is that Simple's budget is not visible in Advanced; the spec says so and the Advanced header, when
present, is plainly what is sent.

**4. Selection state and defaults.** `selectedBudget: string | null | undefined` where `undefined` means untouched.
The effective value is the user's pick if still among the options, else derived: mandatory → default budget →
first listed; not mandatory → none. Deriving it keeps a late-arriving read or a refreshed list from leaving a
stale pick. Not mandatory preselects none on purpose, because an explicit default on another cost object turns a
working call into a 400.

**5. Components.** `components/Budget/…` is not warranted. A small `BudgetSelect.tsx` beside `AdvancedRequest.tsx`
in `TryOut/Deployment/components/`, kit `Select`, labelled, options `"<displayName> (<budget>)"` since display
names are not unique. The mandatory-and-none message reuses the pattern of `TryOutLookupMessage`; strings go
through `DeploymentTryOutI18nKey`. Status changes are announced by the panel's existing live region, so no new one.

**6. Disabled Send.** `canSend` gains "not (mandatory, none held, Simple mode, no Advanced budget header)" and
"budgets settled". Advanced mode with the header present sends, since Core is the judge there.

## Risks / Trade-offs

[A pick on the wrong cost object is refused with 400] → Core's message names the call's cost object and is shown
as the response body; listing the cost object in the option is not added for fear of clutter, reconsider if it
comes up.

[`GET /v1/user/budgets` is absent on an older Core] → the read fails, folds to "no budgets", and the panel behaves
as it does today.

[Budget listing is slow and delays Send] → bounded by one Core call, read in parallel with the interface lookup.

[The panel lists budgets only the admin holds, not ones an API key would] → intended: Try out uses the admin's own
credentials.
