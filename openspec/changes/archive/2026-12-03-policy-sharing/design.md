# Design

## Context

Core defines `per` as what a budget counter is shared by (ai-dial-core#2367, archived change `budget-per-shapes`).
The counter path is `<costObject>/budgets/<instance>/<per-key>/[<object>/]<model>/costs`: `[subject]` keys by user,
`[]` by the shared key `_`, `[object]` by `_` and the matched object, `[subject, object]` by both. The matched object
is the chain member that covered the call (the alias for a tier package, the model for a model list **or `"*"`**).
For the object shapes `cost` is the amount **per slice**, so the Limit amount's meaning follows `per`. Core
validates `per` as one of the four shapes, in that order.

Here, the Policy Assignment is one entity stored as a policy and an assignment (1:1 by name). `per` lives on the
policy. `toPolicyPayload` writes the constant `['subject']`; `fromPair` and `getPolicyFields` ignore `per`; and
`updateAssignmentPair` rewrites the whole policy when `hasPolicyChanged` is true. See proposal.md for the data-loss
this causes.

## Goals / Non-Goals

**Goals:** round-trip `per` through the entity; let the admin set it on create and edit; never write a value the admin
did not choose.

**Non-Goals:** validating `per` against Core's rules (Core's 400/422 is shown unchanged, per the existing spec);
displaying slice usage; migrating counters.

## Decisions

### D1. Two booleans, not a four-way select
`per` is the product of two independent axes (by person, by deployment), so two checkboxes map to it with no new
vocabulary and no word for "pool". The pool is the both-unchecked state, described by the summary line.
**Rejected: a four-option select** with labels like "Pool" and "Per object": the words are Core's, not the admin's.
**Rejected: inferring from Subject or Deployments**: neither input carries the intent (see proposal.md - Why).

### D2. Entity holds a `SharingDraft`, modelled like `SubjectDraft` and `DeploymentsDraft`
`SharingDraft { isPerSubject, isPerObject, rawPer? }`. `rawPer` is set only when the stored `per` has an entry other
than `subject` or `object`, and then wins on write, the same way `DeploymentsDraft.rawObject` does. Two pure helpers
in `utils/policies/per.ts` convert: `perToSharing` (set semantics, order-insensitive, missing reads as `['subject']`)
and `sharingToPer` (always `[subject, object]` order, since Core checks order). `DEFAULT_SHARING` lives in
`PolicyAssignments/constants.ts`; the types in `models.ts`.
**Rejected: store `per: string[]` on the entity and edit it in the control**: pushes the shape mapping into the
component and makes the order and set rules easy to get wrong in two places.

### D3. `per` joins `getPolicyFields`
The dirty check must see it, or a toggle alone does not mark the policy changed and silently does not save (spec:
"Toggling alone saves"). This also makes the existing write path carry `per` on every policy write, which is what
fixes the clobbering. `hasAssignmentChanged` is untouched, so a sharing-only edit writes only the policy.

### D4. Placement follows the dependency, not the field order
"Per deployment" depends on the deployments choice, and the create modal puts deployments on step 2, so the control
sits on step 2 below the deployments choice and, on the detail view, as its own section after **Deployments**. The
Properties step is unchanged. **Rejected: step 1 beside Limit**: the control would sit before the choice it depends
on, and the summary could not name "model" or "deployment" correctly.

### D5. Summary line is derived, not stored
One `CaptionText` under the checkboxes, chosen from the four combinations; for All models plus per deployment it says
"model". It is derived from the two booleans and the deployments mode, so it adds no state. Its text carries the
meaning of the Limit amount for that combination. It is not an `aria-live` region: it describes a control the user
is operating, next to the control, and the checkboxes' own state is already announced.

### D6. Edit-time notice mirrors Core's own caveat
Core does not migrate counters when `per` changes: the new slice starts from zero and old rows are swept after their
windows close; Core's guidance is to create a new policy instead. The detail view therefore shows a notice while the
current sharing differs from the loaded one, and does not block Save. **Rejected: lock `per` after create**: Core
allows the edit and the product asked for it on edit; the notice is the honest cost disclosure.

### D7. Read-only paths reuse the existing conditions
Disabled for `isPolicyShared` and `useIsReadOnlyAdmin`, the same as Limit and Deployments. An unexpressible stored
`per` renders its entries read-only with a notice, mirroring the Deployments "unsupported object" treatment.

## Risks / Trade-offs

- [A duplicate copies `per` from its source, since it reuses `toPolicyPayload`] → intended; the spec's duplicate
  scenario compares fields and now includes `per`.
- [Rolling upgrade: an older Core pod refuses a new `per` on write] → release note: enable the shapes only after every
  Core pod is upgraded; the UI shows Core's error unchanged.
- [`per` on a shared policy cannot be edited here] → same limitation as limits and deployments, shown disabled.

## Open Questions

- Which minimum Core release the console should assume for the four shapes: decides only whether a release note is
  needed, not the behavior.
