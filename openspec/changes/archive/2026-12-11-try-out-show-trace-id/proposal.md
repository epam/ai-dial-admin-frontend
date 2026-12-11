# Proposal

## Why

After a Try out request on a model or application, the panel offers an "Open trace" button when Grafana is
configured and Core returned a `traceparent`. The trace id itself is never shown, so an admin cannot quote it in a
ticket, search for it in another tool, or see that Core did produce one when Grafana is not configured (today the
panel then shows nothing at all).

## What Changes

- The Try out panel shows the trace id, with a copy control, after the "Open trace" button.
- When Core returned a valid `traceparent` but Grafana is not configured, the panel still shows the trace id (and
  copy control) without the button.
- When there is no valid `traceparent`, nothing is shown, as today.
- The Try out proxy forwards the trace id to the browser in a new response header, independent of Grafana.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-grafana-trace-links`: "Trace link for a single Try out request" gains the trace id display, and "No
  trace link without Grafana or a trace id" now distinguishes the missing link from the missing id.

## Impact

- `app/api/deployments/try-out/route.ts` (new header), `components/TryOut/Deployment/constants.ts`,
  `send-try-out-request.ts`, `use-deployment-try-out.ts`, `DeploymentTryOut.tsx`.
- `components/TryOut/components/TryOutTraceLink.tsx` and its spec; `route.spec.ts`.
- New i18n key under `GrafanaLinksI18nKey` and `locales/en.ts`.
- Only the Deployment Try out uses `TryOutTraceLink`; the MCP and other Try out panels are untouched.

## Non-goals

- Showing the trace id in places other than the Deployment Try out panel.
- Building a trace URL when Grafana is not configured.
- Changing how Core is called or which headers are forwarded to it.
