# Tasks

## 1. Forward the trace id

- [x] 1.1 Add `TRY_OUT_TRACE_ID_HEADER` to `components/TryOut/Deployment/constants.ts` and set it in
  `app/api/deployments/try-out/route.ts` whenever `parseTraceparent` returns an id, independent of Grafana. Verify
  with `route.spec.ts`: id header present with a valid `traceparent` and no Grafana config, present alongside the URL
  header with Grafana, absent for a missing, malformed or all-zero `traceparent`.
- [x] 1.2 Read the header in `Deployment/send-try-out-request.ts` and keep `traceId` in `use-deployment-try-out.ts`,
  cleared wherever `traceUrl` is cleared. Verify with the existing specs for both files, extended for `traceId`.

## 2. Show it in the panel

- [x] 2.1 Add `GrafanaLinksI18nKey.TraceId` and its `locales/en.ts` text. Verify `npm run typecheck` and the locale
  spec pass.
- [x] 2.2 Extend `TryOutTraceLink` to take `traceId`, render the button then the id in `Common/CopyableText` inside a
  labelled group, and the id alone when there is no url; wire both props from `DeploymentTryOut.tsx`. Verify with
  `components/tests/TryOutTraceLink.spec.tsx` (button + id, id only, nothing, copy writes the full id) and
  `Deployment/tests/DeploymentTryOut.spec.tsx` (id shown without Grafana, replaced by the next request).
- [x] 2.3 Update any doc under `docs/` that describes the Try out trace link. Verify with
  `grep -ril "open trace" docs` showing no stale wording.

## 3. Quality checks

- [x] 3.1 Run lint, format, `npm run typecheck`, `npm run typecheck:specs`,
  `node .claude/skills/ui-kit-review/scan-diff.mjs` and the affected specs; all clean.
