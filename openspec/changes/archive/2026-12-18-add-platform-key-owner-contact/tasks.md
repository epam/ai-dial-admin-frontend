# Tasks

## 1. Contact in platform keys

- [x] 1.1 Add `owner?: string` to `apps/ai-dial-admin/src/models/dial/resource.ts` and localized contact label/placeholder keys in `apps/ai-dial-admin/src/constants/i18n.ts` and `apps/ai-dial-admin/src/locales/en.ts`; verify the app typecheck passes.
- [x] 1.2 Add the optional contact input to `CreateKeyModal.tsx` and `Properties.tsx` under `apps/ai-dial-admin/src/components/Assets/Platform/Keys/`, including clear-to-absence and read-only behavior; verify the form tests cover creation, editing, clearing, and read-only access.
- [x] 1.3 Add dedicated unit tests in `tests/CreateKeyModal.spec.tsx`, `tests/Properties.spec.tsx`, and `tests/View.spec.tsx` for the new and changed form code, including validation, save/discard, error retention, and notification behavior; run those focused tests.

## 2. Contact preservation

- [x] 2.1 Verify and, if necessary, fix owner round-tripping through `apps/ai-dial-admin/src/server/core/asset-metadata.ts`, `apps/ai-dial-admin/src/app/[lang]/platform-keys/actions.ts`, and key JSON editing; add unit tests in the corresponding `asset-metadata.spec.ts`, `actions.spec.ts`, and `budget-json.spec.ts` for absent, existing, cleared, null, and explicit empty-string contacts, including unrelated and budget-bearing writes; run those focused tests.
- [x] 2.2 Verify and, if necessary, fix contact retention in `apps/ai-dial-admin/src/components/Assets/Platform/Keys/KeyRotateModal.tsx` and `DuplicatePlatformKeyModal.tsx`; add and run their focused unit tests for preservation and fresh secret generation.

## 3. Final quality checks

- [x] 3.1 Record quality results: `npm run lint:specs`, `npm run format`, both typechecks, and 193 focused tests passed. Full application lint and the coverage suite were interrupted due to memory pressure and waived by the user for archive; they have not passed.
