# Tasks

## 1. Model asset affinity control

- [x] 1.1 Add optional `webSearchAffinity` to `apps/ai-dial-admin/src/models/dial/resource.ts` and a localized, read-only-aware switch and help to `apps/ai-dial-admin/src/components/Assets/Platform/Models/Properties.tsx`; verify absent, true, and false values and the enable/disable transitions match the platform-model spec.
- [x] 1.2 Add unit tests for the asset control and model-resource read/write path, including unchanged absence, explicit false, enable, disable, read-only, and save/discard behavior; run the focused component and `apps/ai-dial-admin/src/server/core/tests/asset-api-model.spec.ts` tests.

## 2. Scoped upstream validation

- [x] 2.1 Extend `apps/ai-dial-admin/src/components/UpstreamEndpoints/UpstreamEndpoints.tsx` and `Endpoint/Endpoint.tsx` with an opt-in ID requirement passed only by model asset `Properties.tsx`, extract derived state and validation to `Endpoint/use-endpoint-validation.ts`, and keep the invariant in model asset `View.tsx` across tabs; verify validation without changing other surfaces.
- [x] 2.2 Add unit tests for affinity on/off, missing and supplied IDs, row removal, placeholder handling, cross-tab save, existing response-ID rules, and unaffected entity model and route call sites; run the focused upstream and model-asset tests.

## 3. Final quality checks

- [x] 3.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve failures caused by this change and report any unrelated blockers.
