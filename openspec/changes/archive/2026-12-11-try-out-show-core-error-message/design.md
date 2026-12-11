# Design

## Context

`classifyTryOutFailure(status, isProxyError)` sorts a failed answer into a `TryOutFailureKind`; the banner
(`TryOutFailureMessage`) maps the kind to a fixed i18n string. The hook already parses the failure body with
`readJson` for the Response pane, but the body never reaches classification or the banner. A 403 therefore
always reads "no access", whatever Core said.

## Goals / Non-Goals

**Goals:**
- The banner names Core's own reason when Core gave one.

**Non-Goals:**
- Branching on `code`, localizing Core's text, the lookup path, proxy-made errors.

## Decisions

- **`TryOutFailure.message?: string`** carries Core's reason; kind and status are unchanged. The banner shows
  `failure.message ?? t(kind message)`, then ` (status)` as today. Kind stays the machine-readable fact,
  the message is display text only.
- **A pure util `getCoreFailureMessage(body: unknown): string | undefined`** in `Deployment/utils/` returns
  `body.display_message` when the body is an object and the value is a non-blank string, else `undefined`.
  Only that field is read; `{error:{message}}` and other shapes are ignored (the proxy's own errors use that
  shape and are excluded below).
- **Applied only to non-proxy failures** in `use-deployment-try-out.ts`, where the failed response is handled:
  `{ ...classifyTryOutFailure(status, isProxyError), message: isProxyError ? undefined : getCoreFailureMessage(body) }`.
  The body is read once and reused for `setResponse` and the message.
- The text renders as plain React text inside `Notification`, never as HTML.

## Risks / Trade-offs

- Core's message is English-only and unlocalized; the Response pane already shows it, so no new exposure.
- An arbitrarily long message lengthens the banner; accepted, as `Notification` wraps.
