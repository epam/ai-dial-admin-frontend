# Proposal

## Why

DIAL Core now stores **packages** (`/v1/packages/platform/<name>`): a named, admin-curated set of deployment names
that a budget policy references in its `object` as `@<name>`, so one budget pays for every call that reaches any of
them. The product calls the main use of a package an *Inference Package*: the tier aliases (`weak`, `medium`,
`strong`, `hi-end`) a plan opens. The Policy Assignments UI shipped in #5750 can only cover "all models" or a list of
model names, so an admin cannot grant a budget over a tier set without listing every model behind it, and a stored
`object` of `"@engineering"` would currently be read back as a model called "@engineering". The design for #5750 missed
the entity.

## What Changes

- New **Inference Packages** menu item with a flat listing page and a details page, over Core's package records
  (read and written directly through Core, no admin backend).
- Create modal in two steps: **Properties** (Name, Description) and **Deployments** (a picker of models and aliases).
  The name is typed on create and is immutable afterwards.
- Details page: the name in the header only, **Description**, and the **Deployments** list with a popup to edit it, as
  policy assignments do. The label stays "Deployments".
- The deployments picker offers platform models, config-file models and aliases (config file, platform bucket and
  public bucket), each row marked as model or alias. A public-bucket alias is stored as its url
  `aliases/public/<name>`, which is the name Core puts on the budget coverage chain; any other alias is stored by its
  bare name.
- Policy assignments get a third deployments option, **Inference package**: *All models*, *Specific models*,
  *Inference package*. The package option is a single select over the stored packages and writes `object: "@<name>"`.
  Reading `object` maps `"@<name>"` to that option instead of treating it as a model name. A stored list that mixes
  packages with names or holds several packages is shown read-only and is written back unchanged.
- Duplicate and bulk delete on the list, as the sibling Platform entities offer.
- Delete of a package checks which policies name it, lists them in the confirm popup, and still shows Core's `409`
  if the delete is refused anyway. Applies to the details-page delete and to the list's bulk delete.

## Capabilities

### New Capabilities
- `platform-inference-packages`: menu entry, flat list, create flow, details page, picker sources and stored form of
  members, and delete with a referencing-policy check.

### Modified Capabilities
- `platform-policy-assignments`: the Deployments step and the detail view's Deployments section gain the *Inference
  package* option and the `@<name>` read/write mapping.

## Non-goals

- No display name: Core's record has none and rejects unknown fields.
- No nested packages, no `*` member, no apps, toolsets or routers as members (Core allows the last three; the picker
  does not offer them yet).
- No mixing a package with models in one policy from the UI, and no multi-package selection.
- No change to `GET /v1/user/limits` or budget display elsewhere.
- No Core change.

## Impact

- New: route `platform-inference-packages` (list, `[id]`), server actions, `components/Assets/Platform/InferencePackages/`,
  model `models/dial/package.ts`, asset API methods, i18n keys, menu item and icon, breadcrumbs, delete messages.
- Changed: `utils/policies/deployments.ts` (`DeploymentsMode`, `objectToDeployments`, `deploymentsToObject`),
  `PolicyAssignments/Deployments.tsx` and the create modal's Deployments step, `DeletePlatformAssetsModal` and
  `EntityView/Modals/Delete` (related-policies lookup), `use-model-names` (a sibling hook for aliases).
- Open assumption: the menu item goes in the **Governance** group after Policy Assignments. Confirm before
  implementing.
- To confirm with Core: that a budget matches a package member `aliases/public/<name>` against the call chain. Read
  from `BudgetEnforcer.resolveCoverageChain` and the alias spec; no budget test covers a public alias.
