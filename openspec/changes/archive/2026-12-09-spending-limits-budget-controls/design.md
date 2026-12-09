# Design

## Context

See proposal.md. The tab (`SpendingLimits.tsx`) edits `{ ...effectiveSpendingLimits, <field> }`, where
`effectiveSpendingLimits` is the stored object or `DEFAULT_SPENDING_LIMITS`. The read (`toSettings` in
`settings-api.ts`) is a denylist that keeps unknown fields. By reading alone, `budgetMandatory` should therefore
round-trip, yet issue #5802 reports it reset. `autoBudgetSelection` defaults to `true`, so its loss would look
identical to success in that report; assume both can be lost.

## Goals / Non-Goals

**Goals:**
- Both fields visible and editable, and no field of `spendingLimits` lost on any save.
- The cause of the reset located and fixed at its source, not masked by a workaround in the tab.

**Non-Goals:**
- Reworking how the settings blob is read or merged with Core's configuration file.

## Decisions

**1. Find the drop before fixing it.** The first task compares the read response, the page state and the PUT
body for a save that edits only the default cost object. The candidates, in order of cost to check: the tab or
page state rebuilds `spendingLimits` from known fields; the server action or `updateSystemProperties` narrows the
body; the typed SDK call (`saveGlobalSettings`) serializes through a schema that lacks the two fields; Core
discards them. The fix goes where the field is lost, and a regression test pins it there. If the loss is in
Core, the tab still ships the switches and the finding is reported upstream instead of patched here.

**2. Optional fields on the model.** `SpendingLimits` gains `autoBudgetSelection?` and `budgetMandatory?`, since
an older stored blob may not carry them, and `DEFAULT_SPENDING_LIMITS` gains `true` / `false`. The existing
convention holds: an absent field is displayed at Core's default and stays absent in page state until a control
is edited; the first edit then spreads the effective object, which materializes all four values.
*Alternative:* required fields. Rejected: it would type a read as complete when Core may omit them.

**3. Switch controls from the kit, in the existing tab.** Two switches under the cost object field, each with
helper text via the kit's caption support. The component and its props are confirmed with the `ai-dial-ui-kit`
MCP server when implementing, not assumed. Helper text states the effect in Core's terms (a call that indicates
no budget is refused / a budget is picked by priority). No new component file: the tab stays one component.
*Alternative:* a separate "Budgets" tab. Rejected: they are `spendingLimits` fields and the spec already ties
them to that tab.

**4. Validation.** None. Both are booleans; `isDefaultCostObjectValid` and the save-validation wiring are unchanged.

## Risks / Trade-offs

[The cause is in Core or the SDK, outside this repo] → decision 1; ship the controls regardless and record the
finding.

[Enforcement tab text goes stale when Core adds a mode or flag] → the helper text names behaviour, and the model
spreads unknown fields so a new flag survives a save even before the tab models it.

[A blob written from Core's configuration file shows defaults and a first edit overrides them] → pre-existing and
covered by the tab's override note; out of scope.
