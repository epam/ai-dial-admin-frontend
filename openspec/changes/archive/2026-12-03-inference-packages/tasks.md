# Tasks

## 1. Policy object mapping (ships first; fixes the `"@x"` mis-read)

- [x] 1.1 In `components/Assets/Platform/PolicyAssignments/constants.ts` and `models.ts`, add `DeploymentsMode.Package`, a `packageName` on `DeploymentsDraft`, and a non-editable state that keeps a raw `object` it cannot express. Verify `npm run typecheck` is at zero.
- [x] 1.2 In `utils/policies/deployments.ts`, make `objectToDeployments` return Package for exactly one `@<name>` entry and the raw state for a mixed or multi-package list, make `deploymentsToObject` write the string `"@<name>"` and the raw `object` back unchanged, and extend `isDeploymentsValid`. Verify with `utils/policies/tests/deployments.spec.ts`: `"@x"`, `["@x"]`, `["@x","m"]`, `["@x","@y"]`, `"*"` and a name list, in both directions.
- [x] 1.3 In `utils/policies/pair.ts` and its spec, confirm the policy built from a Package draft carries `object: "@<name>"` and that a raw state is written back as stored. Verify with `pair.spec.ts`.

## 2. Package resource and Core access

- [x] 2.1 Add `ResourceType.PACKAGE` and `models/dial/package.ts` (`DialPackage`: `deployments`, `description`, `name`), and register the type wherever `ResourceType` is switched (asset API URL building, metadata route). Verify with `server/core/tests/asset-api.spec.ts` cases for `GET`/`PUT`/`DELETE` and metadata list on `packages/platform/`.
- [x] 2.2 Add `app/[lang]/platform-inference-packages/actions.ts` (list, get with ETag, create, update, delete, bulk delete, duplicate) following `platform-roles/actions.ts`; return Core's 400/409/422 messages unchanged. Verify with `actions.spec.ts`, including that the body holds only `deployments` and a non-empty `description`.
- [x] 2.3 Add the member-name helper (`utils/packages/members.ts`): bare name or `aliases/public/<name>` to and from a row `id` and `label`. Verify with `utils/packages/tests/members.spec.ts`.
- [x] 2.4 Add the deployments source hook (`PolicyAssignments/use-deployment-rows.ts` or beside `use-model-names.ts`) returning `{ id, label, kind }` from platform models, config models, config aliases, platform aliases and public aliases, fail-soft per source. Verify with a hook spec: one failing source still yields the others, and a config alias and a public alias of one bare name are two rows.

## 3. Inference Packages pages

- [x] 3.1 Add `ApplicationRoute.PlatformInferencePackages` (`/platform-inference-packages`), the Governance menu item after Policy Assignments with its icon and Preview badge, breadcrumbs, and the `docs/MENU-DOCUMENTATION.md` and `docs/areas.md` rows. Verify with the menu-configuration and breadcrumb specs, and `npm run validate:agent-docs` if areas.md is covered.
- [x] 3.2 Add the list: `page.tsx`, `Assets/Platform/InferencePackages/List.tsx`, metadata-only columns, duplicate and bulk delete wiring, and the folder context entry if the flat grid needs one. Verify with a list spec: no per-row content request, no folder actions, no mutating actions for a read-only admin.
- [x] 3.3 Generalise `DeploymentsPicker` to rows with `id`, `label` and optional `kind`, keeping the `names: string[]` call as a wrapper, with a text type marker. Verify the existing picker spec still passes unchanged and add rows-with-kind cases.
- [x] 3.4 Add the create modal (`CreatePackageModal.tsx`): Properties (name rule `/`, `@`, `%`, required; description) and Deployments steps, footers, locked-valid Next and Create, failed create keeps the form. Verify with a modal spec for each scenario in the spec.
- [x] 3.5 Add the details page (`[id]/page.tsx`, `View.tsx`): name in the header only, editable description, Deployments list with the add popup, ETag save, discard, no tabs. Verify with `View.spec.tsx`: no name input, popup pre-checked, Cancel discards, a member with no matching row is listed and kept, last member removed disables Save.
- [x] 3.6 Add the i18n keys (`InferencePackagesI18nKey` in `constants/i18n.ts`, strings in `locales/en.ts`). Verify with `npm run lint` and the key-parity check if one exists.

## 4. Delete with referencing policies

- [x] 4.1 Add a server action `getPoliciesReferencingPackages(names)` that lists `policies/platform/` recursively and reads policy content with bounded concurrency; failures return an empty result. Verify with an actions spec: `"@a"`, `["@a","m"]` match, `"*"` and names do not, a failing read degrades to none.
- [x] 4.2 Register the package view in `EntityView/Modals/Delete/utils.ts` and `utils/is-view.ts` (`hasRelatedArtefacts`, related artifacts, columns, texts) and add the `DeleteI18nKey` entries. Verify with `Delete/tests` that the popup lists `imf-eng-1000` and its cost object for a referenced package and nothing for an unreferenced one.
- [x] 4.3 Add the same lookup and a policies grid to `DeletePlatformAssetsModal` for the package view. Verify with a modal spec for a bulk delete of two packages, and for a lookup failure showing the plain confirm.
- [x] 4.4 Verify a `409` from Core after confirm is shown as one error notification and the package stays, in both delete paths.

## 5. Policy assignment: Inference package option

- [x] 5.1 Add a packages list action and hook (name, description) reading `packages/platform/`. Verify with a hook spec for empty and failing reads.
- [x] 5.2 Add `PackagePicker.tsx` (single-select list with an empty state) and the third radio in `Deployments.tsx` and the create modal's Deployments step, and the read-only view for the raw state and the missing-package warning. Verify with specs for each new scenario in the `platform-policy-assignments` delta, and that existing All and Specific scenarios still pass.
- [x] 5.3 Update the Policy Assignments entry in `docs/MENU-DOCUMENTATION.md` so "which models it covers" also names packages. Verify the doc diff.

## 6. Final quality checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs` and the full `npm run test`; fix anything they report. Verify all exit zero.
