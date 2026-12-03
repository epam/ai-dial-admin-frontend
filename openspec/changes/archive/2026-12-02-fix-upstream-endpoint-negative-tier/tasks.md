# Tasks

## 1. Tier minimum

- [x] 1.1 Add `min={0}` to the `Tier` `NumberInput` in `UpstreamEndpoints/Endpoint/Endpoint.tsx` and verify with `npm run typecheck`.
- [x] 1.2 Add a test in `Endpoint/Endpoint.spec.tsx` asserting the tier input carries `min="0"`, and verify with `npx vitest run src/components/UpstreamEndpoints` from `apps/ai-dial-admin/`.
- [x] 1.3 Run the specs of the other consumers (`Assets/Platform`, `ModelView`, `Routes/View`, `BaseControls/InterfacesField`) and verify they pass.

## 2. Quality gate

- [x] 2.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, Prettier and ESLint on the changed files; verify all exit 0.

## Workflow follow-up

- The browser-verification task was offered and declined; coverage is unit and component tests only.
- Archive after review; archiving folds the new `upstream-endpoints` capability into `openspec/specs/`.
