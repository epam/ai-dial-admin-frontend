## Context

`resolveCspMode` in `src/utils/security/csp.ts` returns `enforce` only for the value `enforce` and report-only for
everything else. The proxy reads `CSP_MODE` per request and passes the result to `buildContentSecurityPolicy`; the
directives are the same in both modes. The archived change `add-content-security-policy` shipped report-only as the
default and left "the criterion for flipping the default" open.

## Goals / Non-Goals

**Goals:**

- A deployment that sets nothing is protected.
- One documented value returns a deployment to report-only without a rebuild.

**Non-Goals:**

- See proposal.md, Non-goals. At design level: the proxy, the builder and the directive table do not change.

## Decisions

### D1. Enforce is the default; `report-only` is the opt-in value

`resolveCspMode` returns report-only only for `report-only`, compared after trim and lower-case, and `enforce` for
everything else.

- *Keep report-only as the default and set `CSP_MODE=enforce` per deployment* — rejected: every deployment that
  does not know the variable stays unprotected, which is the state this change exists to end.
- *Keep `enforce` as a recognised value and treat other unknown values as report-only* — rejected: a typo would
  silently switch protection off. An unknown value now fails closed.

### D2. No new value names

The two values are the existing `CspMode` enum members. `enforce` keeps working because every value other than
`report-only` enforces, so a deployment that already set it needs no change.

## Risks / Trade-offs

- [A deployment has content the policy forbids — an editor on an `http:` origin, an absolute-URL theme image, a
  library that needs `eval`] → It is blocked after the upgrade. `CSP_MODE=report-only` restores the earlier
  behaviour on restart; the infra changelog names it.
- [A deployment had set `off`, `true` or another unknown value expecting report-only] → It now enforces. The
  changelog states that only `report-only` keeps report-only mode.
- [The check behind this change covered the main paths of one deployment, not every screen] → A missed screen
  shows as a blocked resource and a console error; the way back is the same variable.

## Migration Plan

Deploy as any release. To keep the earlier behaviour, set `CSP_MODE=report-only`. Rollback is the same variable or
a redeploy of the previous image; nothing is stored.

## Open Questions

- Where violation reports should be collected once more than a developer's console needs to see them.
