# Proposal

## Why

Issue #5822: when Core refuses a Try out request with 403 for a reason other than access (for example
`no_budget`), the banner says "You do not have access to this deployment. (403)" while the Response pane
carries Core's own `display_message` ("You have no budget for this model"). The banner names the wrong
cause, and the right one is already in hand.

## What Changes

- When Core's failure body carries a non-empty string `display_message`, the failure banner shows that text
  (followed by the status, as today) instead of the fixed message for the failure kind.
- Without a usable `display_message` the banner is unchanged: the fixed message per kind.
- Failure classification (kind, status) is unchanged; only the banner text is affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `deployment-try-out`: the "Access problems are reported clearly" requirement gains the rule that Core's
  `display_message` takes precedence over the fixed message, including for 403 and 404.

## Impact

- `components/TryOut/Deployment`: `models.ts` (`TryOutFailure.message`), a new pure util that reads
  `display_message` from the parsed body, `use-deployment-try-out.ts` (fills `message` when classifying),
  `components/TryOutFailureMessage.tsx` (prefers `failure.message`).
- Specs: `deployment-try-out`. Tests: `try-out-utils.spec.ts`, `DeploymentTryOut.spec.tsx`.
- No API, dependency, i18n or server change.

## Non-goals

- Branching on Core's `code`, or localizing Core's messages.
- The interface lookup path (`resolve-lookup.ts`, `TryOutLookupMessage`): a 403 there stays "no access".
- Proxy-made errors (`isProxyError`): they keep their fixed messages.
