# Tasks

## 1. Publication consent

- [x] 1.1 Extend `apps/ai-dial-admin/src/server/publications/prepare-application.ts` and the client wiring used by `apps/ai-dial-admin/src/server/entities/core-publications-api.ts` to grant the prepared review copy's ordered, non-delegated requests with `AdminConsentApi`, skipping empty request lists; verify the relevant preparation and API tests.
- [x] 1.2 Preserve ETag protection and propagate read, update, grant and publication failures through the existing publication action and refresh path; verify `403`, `409`, partial progress and retry behavior in targeted tests.
- [x] 1.3 Update the consolidated `openspec/specs/application-publication-resource-dependencies/spec.md` behavior through the change's spec delta, and verify the documented flow matches the implementation.

## 2. Focused tests

- [x] 2.1 Update `apps/ai-dial-admin/src/server/publications/tests/prepare-application.spec.ts` to cover added and existing stars, an `all` ID, delegated links, empty request lists, multiple applications, correct grant payloads and idempotent retries; run the targeted spec.
- [x] 2.2 Update `apps/ai-dial-admin/src/server/entities/tests/core-publications-api.spec.ts` and relevant action or wrapper tests to cover operation ordering, grant failures, publication failures, non-application paths and existing notifications without a new consent dialog; run the targeted specs.

Browser verification was declined by the user.

## 3. Final quality checks

- [x] 3.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; resolve issues caused by this change and report any unrelated failures.
