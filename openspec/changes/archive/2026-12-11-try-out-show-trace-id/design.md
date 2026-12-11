# Design

## Context

See proposal.md. In `app/api/deployments/try-out/route.ts` the proxy runs `parseTraceparent` on Core's response and,
only when `getGrafanaConfig` returns a config, sets `x-try-out-trace-url` (`TRY_OUT_TRACE_URL_HEADER`).
`send-try-out-request.ts` reads it into `traceUrl`, `use-deployment-try-out.ts` keeps it in state, and
`TryOutTraceLink` renders a button for it, or nothing. The browser never sees the raw id, and `traceparent` is not
among the forwarded response headers.

## Goals / Non-Goals

**Goals:**
- Expose the id to the panel whether or not Grafana is configured.
- Keep one component responsible for everything trace-related in the panel.

**Non-Goals:**
- Parsing `traceparent` in the browser.

## Decisions

- **New header `x-try-out-trace-id`** (`TRY_OUT_TRACE_ID_HEADER` in `Deployment/constants.ts`), set whenever
  `parseTraceparent` succeeds and independent of Grafana; the URL header keeps its current condition. Alternative:
  forward `traceparent` and re-parse in the client. Rejected: it duplicates the parser and the all-zero rule, and
  leaks a header we deliberately do not forward. Alternative: derive the id from the URL header. Rejected: no URL
  exists without Grafana, which is the new case.
- **`sendTryOutRequest` returns `traceId` next to `traceUrl`; the hook holds both** and clears both on a new request
  and on reset, so an old id never sits beside a new response.
- **`TryOutTraceLink` takes `{ url, traceId }`** and renders: nothing without an id; the id alone without a url;
  button then id with the url. Keeping the one component avoids a second element in `DeploymentTryOut` that must
  agree with it. Rename it to `TryOutTrace` only if the name starts to mislead; not required here.
- **The id uses `Common/CopyableText`** (ellipsis tooltip plus copy button), with `dial-code-text` and a short
  visible label "Trace ID". `CopyButton` already reports success through the notification context, so no extra
  live region is added (`a11y.md`). The group is a `role="group"` labelled by the "Trace ID" text, so the id is
  not read as an unlabeled string.
- **Layout:** one wrapping flex row, button first, so the id drops under the button on a narrow panel.
- **New i18n key** `GrafanaLinksI18nKey.TraceId`; reuse nothing from Copy since `CopyButton` composes its own label
  from `valueLabel`.

## Risks / Trade-offs

- [A trace id with no Grafana is only useful with another tool] → It still confirms that Core traced the call, and
  costs one line of UI.
- [Header names are an internal contract between route and client] → Both sides import the constant, and
  `route.spec.ts` covers presence and absence of both headers.
- [The id could be stale during a stream] → State is reset when a request starts, before headers arrive.
