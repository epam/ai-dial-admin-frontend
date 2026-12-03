# Design

## Context

See proposal.md for motivation. What exists today:

- Core stores a package at `/v1/packages/platform/<name>` (`{deployments, description}`, flat name, admin only) and
  lists them at `/v1/metadata/packages/platform/`. Core has no reverse lookup from a package to its policies; its
  `409` on delete names only one policy.
- The frontend reads and writes Core resources through `AssetApi` keyed by `ResourceType`, which has no package type.
  Policy Assignments are the nearest sibling: flat Platform list, two-step `Steps` create modal, a detail view of
  sections with a deployments popup, and `utils/policies/deployments.ts` mapping a policy `object` to a
  `DeploymentsDraft` (`All | Specific`) and back.
- `objectToDeployments` maps any `object` that is not `"*"` to a name list, so `"@x"` reads as a model name.
- `useModelNames` reads platform models and config-file models only. Aliases live in three places, all already read
  by the frontend: the config file (`configFileApi` type `Aliases`), the platform bucket and the public bucket
  (`ResourceType.ALIAS`, the `assets-aliases` pages).
- Core puts a public-bucket alias on the budget coverage chain as its url `aliases/public/<name>`, and every other
  alias by its bare name (`BudgetEnforcer.resolveCoverageChain`, alias spec).
- Delete confirms: `DeleteConfirmationModal` (details page) renders `RelatedArtefacts` when `hasRelatedArtefacts(view)`;
  `DeletePlatformAssetsModal` (list bulk delete) renders the selected rows only.

## Goals / Non-Goals

**Goals:**
- Package entity as a sibling of Policy Assignments, reusing its patterns and pickers.
- One place that maps a policy `object` to the UI and back, covering `@<name>`.
- One place that decides the stored string of a package member.

**Non-Goals:**
- A generic "deployment picker" for apps, toolsets and routers.
- A server-side reverse index of package references; Core would own it.

## Decisions

**1. A `PACKAGE` resource type and a Platform-only flat entity.** Add `ResourceType.PACKAGE` and a
`platform-inference-packages` route (list, `[id]`) with server actions, modelled on `platform-roles` (flat, name only)
and `platform-policy-assignments` (create modal, sections). Names are percent-encoded in the path by the existing
helpers; the entity is read with its ETag and written with `put`. *Alternative:* a tab inside Policy Assignments.
Rejected: packages have their own lifecycle and Core addresses them as their own resource.

**2. One mapping module for `object`.** Extend `DeploymentsMode` with `Package` and make `DeploymentsDraft` carry
`packageName` for it. `objectToDeployments` recognises exactly one entry that starts with `@` and nothing else as
Package; a list that mixes `@` entries with names, or holds several, becomes a fourth, non-editable state that keeps the raw
`object` (the same idea as `SubjectKind.Foreign`) and is written back as stored. `deploymentsToObject` writes
`"@<name>"` as a string, which is the form Core stores and returns for a single package. This also fixes the
mis-read of `"@x"` as a model, so it ships with or before the package option.*Alternative:* keep `objectToDeployments` and special-case `@` in the view. Rejected: the pair builder, the create modal and the detail view all call it, so the rule belongs in one place.

**3. A deployments source hook beside `useModelNames`.** A new hook returns rows `{ id, label, kind }` from platform
models, config-file models and the three alias sources, each read with the same fail-soft helper `useModelNames`
uses. `id` is the string to store: the bare name, or `aliases/public/<name>` for a public alias; `label` is the bare
name. The grid keys rows on `id`, so a config alias and a public alias of the same bare name do not collide, and a
stored url maps back to its row. `useModelNames` stays as is: the policy "Specific models" option still lists models
only. *Alternative:* extend `useModelNames` with aliases. Rejected: it would add aliases to the policy picker, which
Core accepts but the design does not ask for.

**4. The picker reuses `DeploymentsPicker` through a row-based variant.** The existing grid takes `names: string[]`.
Generalise it to take rows with `id`, `label` and an optional `kind`, keeping the string-list call as a thin wrapper, so
the policy picker and the package picker share the selection-restore logic and `CheckboxNameCellRenderer`. The kind is
a text marker (**Model** / **Alias**) rendered by the kit, not colour alone (a11y.md).

**5. Referencing-policy lookup is a server action that scans policies.** Core offers no reverse query, so
`getPoliciesReferencingPackages(names)` lists `policies/platform/` recursively, reads each policy's content with bounded
concurrency, and returns `{ policy path, cost object, package }` for those whose `object` is `@<name>` or a list
containing it. The details-page delete wires it into `RelatedArtefacts` through `getRelatedArtifacts`, `getRelatedColumns`,
`getRelatedText` and `getWarningText`; the list's `DeletePlatformAssetsModal` gets the same lookup and a second grid. A lookup that fails reads as "no related
rows" and never blocks the delete; Core's `409` then decides and is shown as returned. *Alternative:* rely on the
`409` alone. Rejected by the requirement: the user wants to see the policies before deleting.

**6. The package option in the assignment popup is a single-select list.** A list with a radio selection, loaded
from the package list action, in both the create step and the detail popup. An empty list shows an empty state.
*Alternative:* a dropdown. Rejected: descriptions are part of what distinguishes packages, and the existing popups
already host lists.

**7. Menu placement.** Governance, after Policy Assignments, because a package exists to be named by a budget.
The item reuses `DISABLE_MENU_ITEMS`; it carries the Preview badge like its neighbour.

## Risks / Trade-offs

- [A budget may not match `aliases/public/<name>` as a package member] → The storage form lives in one helper and
  the member list is rebuilt from it, so a change is one edit. Confirm with Core, or with one call through a public
  alias, before release.
- [The policy scan is O(policies)] → Bounded concurrency, run only when a delete popup opens, and a failure degrades to
  the plain confirm. Revisit if Core adds a reverse lookup.
- [The lookup is stale by the time the user confirms] → Core's `409` is authoritative and shown unchanged.
- [A package member that is no longer a deployment] → Core accepts it; the UI lists it without a type marker and
  keeps it on save instead of dropping it.
- [Package edits re-scope every policy that names it] → Not visible in this UI; the details page does not claim
  otherwise.
