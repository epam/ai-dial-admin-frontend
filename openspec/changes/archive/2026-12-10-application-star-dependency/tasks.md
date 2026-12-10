# Tasks

Browser verification (`spec-browser-verify`) is deliberately not part of this change: it was offered and declined by the author. The scenarios are covered by the unit and component tests in each group.

## 1. Star entry in the dependency editor

- [x] 1.1 In `Assets/Entities/Apps/ResourceDependencies/constants.ts` add `STAR_TARGET = '*'`, `DEFAULT_STAR_LINK_ID = 'all'` and `DEFAULT_STAR_DEPENDENCY` (`kind`, `link_id`, `target.url`, `access: [READ, WRITE]`, `required: false`); verify `npm run typecheck` is clean.
- [x] 1.2 In `utils/validate-dependency.ts` add `isStarPath`; make `validatePath` accept exactly `*` and keep the wildcard error for `files/public/*` and `*/x`; make `validateDependency` take `hasOtherStar` and return the one-star error; verify with new cases in `utils/tests/validate-dependency.spec.ts` (star accepted, second star rejected, own row not a conflict, Write accepted on the star, wildcard-in-path still rejected, Write on `applications/` still rejected).
- [x] 1.3 Pass `hasOtherStar` from `Requests.tsx` to `DependencyModal.tsx`; show the star note under `Target path` while the path is `*`; add the keys to `ResourceDependenciesI18nKey` and `locales/en.ts`; verify in `tests/DependencyModal.spec.tsx` (note shown/hidden, Add enabled for the star, error for a second star) and `tests/ResourceDependencies.spec.tsx` (star row in the grid and in the saved body as `{ ..."target": { "url": "*" }, "access": ["READ","WRITE"], "required": false }`).
- [x] 1.4 Hide Duplicate on the star row in `utils/columns.tsx`; verify in `tests/DependenciesGrid.spec.tsx` that the star row offers Edit and Remove only and other rows still offer Duplicate.
- [x] 1.5 In `AdminConsent/ConsentDialog.tsx` show the star warning (error text colour) when any listed resource has path `*`; add the key; verify in `AdminConsent/tests/AdminConsent.spec.tsx` (warning shown with a star, absent without, absent for the revoke dialog).

## 2. Default star on creation

- [x] 2.1 In `Assets/Entities/Apps/utils.ts` add a clone of `DEFAULT_STAR_DEPENDENCY` as `resource_dependencies` to `getInitialApplicationAsset` for both buckets, before `...initialValues`; verify in `Assets/Entities/Apps/tests/` that platform and public initial assets carry exactly one star with `required: false`, that seeded `resource_dependencies` replace it, and that two calls return independent objects.
- [x] 2.2 Verify in `tests/CreateApplication` specs that submitting the modal sends the star in the create body and that the modal renders no text or control about dependencies on either step; verify existing creation specs still pass unchanged.

## 3. Resource Dependencies tab on application publications

- [x] 3.1 In the publication resolver (`server/publications/resolver/resolve.ts`, `models/dial/publications.ts`) expose, for an application resource, the bucket-relative path of the application it loaded (the URL `resolveResourceUrl` chose for the status, without the leading `applications/`); verify in `server/publications/resolver/tests/` for pending (review copy), approved (target) and rejected (source) publications.
- [x] 3.2 Add an `isReadOnly` prop to `ResourceDependencies` / `Requests` / `DependenciesGrid` that removes Add, Edit, Duplicate and Remove and fixes `isDirty` to false; verify in `tests/ResourceDependencies.spec.tsx` and `tests/DependenciesGrid.spec.tsx` that no mutating control renders, the consent block still works, and the default (editable) behaviour is unchanged.
- [x] 3.3 Add `resourceDependenciesTab` to `getApplicationPublicationTabs` in `utils/tabs/utils.ts` between `Parameters` and `Permissions`, and render it from `Publications/View/TabsContent.tsx` for `ApplicationPublications` only, with the resolved path from 3.1 as `appPath` and the application's `resource_dependencies` as both draft and saved; verify in `utils/tabs/tests` (tab order, other publication kinds unchanged) and `Publications/View/tests` (tab renders the block and read-only grid for an application publication; no-data state when the consent read fails).
- [x] 3.4 Verify in `Publications` specs that approve, revoke and the `409` error path call the admin-consent actions with the review-copy path and refresh the status, and that an approved publication addresses the target path.

## 4. Specs and final quality checks

- [x] 4.1 Run `openspec validate application-star-dependency --strict` and fix reported issues; verify it exits 0.
- [x] 4.2 Run the final gates from `apps/ai-dial-admin/`: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs` and `npm run test`; verify all exit 0 and that coverage did not drop for the touched files.

## Workflow follow-up

- Archive the change after review (`opsx:archive`), which folds the three deltas into `openspec/specs/`.
