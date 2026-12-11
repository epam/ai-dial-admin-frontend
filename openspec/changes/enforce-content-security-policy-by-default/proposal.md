## Why

The console sends its Content-Security-Policy in report-only mode unless a deployment opts in, so by default the
browser blocks nothing and an injected script still runs. Report-only was the first step: it showed what the policy
would break without breaking it. On a running deployment the main paths — list pages, entity icons, the code
editor, the embedded Parameters editor and live streams — produced no violation, so the default can now protect.

## What Changes

- **BREAKING**: with `CSP_MODE` unset, the policy is sent as `Content-Security-Policy` and the browser blocks what
  it forbids. A deployment that upgrades and changes nothing starts enforcing.
- `CSP_MODE=report-only` sends the policy as `Content-Security-Policy-Report-Only`. It is the way back for a
  deployment that hits a violation.
- Any other value, including the earlier `enforce`, enforces. An unknown value no longer weakens the policy.
- `README.md`, `.env.template` and `docs/INFRA-CHANGELOG.md` describe the new default and the way back.

## Non-goals

- No change to any directive or source list.
- No report collection endpoint (`report-uri` / `report-to`).
- No "off" value: a deployment that must not block uses `report-only`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `content-security-policy`: the default mode becomes enforcing; report-only becomes the opt-in value.

## Impact

- `apps/ai-dial-admin/src/utils/security/csp.ts` — `resolveCspMode`.
- `apps/ai-dial-admin/src/utils/security/tests/csp.spec.ts`, `apps/ai-dial-admin/src/tests/proxy.spec.ts`.
- `README.md`, `.env.template`, `docs/INFRA-CHANGELOG.md`.
- Every deployment: an editor URL on a plain `http:` origin, a theme image given as an absolute URL, or a library
  that needs `eval` in production is blocked after the upgrade until `CSP_MODE=report-only` is set.
