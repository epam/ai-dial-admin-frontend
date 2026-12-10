# Proposal

## Why

Core's Spending Limits M2 (epic ai-dial-core#2361, child #2367) lets a budget's `per` take four shapes: `[subject]`,
`[]` (a pool shared by everyone assigned), `[object]` and `[subject, object]`. The Policy Assignments UI shipped in
#5750 writes the constant `['subject']` and never reads `per`. Two problems follow:

- An admin cannot create a team pot or a "$300 per tier" budget from the console.
- **Data loss on edit.** `updateAssignmentPair` rewrites the whole policy through `toPolicyPayload` whenever limits or
  deployments change, so editing a pool or per-object budget made through the API silently turns it into a per-person
  one, which changes who is refused and how much can be spent.

The inputs the form already has (subject, deployments) cannot imply `per`: "each member gets $50" and "members share
$50" use the same subject, so the choice has to be asked.

## What Changes

- A **Sharing** control, two independent checkboxes that map to the four `per` shapes: **Separate limit for each
  person** (checked by default) and **Separate limit for each deployment**. A one-line summary under them states the
  resulting behavior in plain words.
- The control sits with Deployments: on the create modal's **Deployments** step below the deployments choice, and on
  the detail view as a section after **Deployments**. It is disabled when the policy is shared with another
  assignment and for a read-only admin.
- `per` becomes part of the entity: read from the stored policy, written back on every policy write, and part of the
  "policy changed" check, so toggling alone saves. A stored `per` the control cannot express is shown read-only and
  written back unchanged.
- The constant `POLICY_PER_SUBJECT` and the "`per` is only ever `['subject']`" comment are removed.
- On edit, changing sharing shows a notice that counting restarts, because Core keys the counters by `per`
  (design D6).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-policy-assignments`: adds the Sharing control and its stored form, preserves a stored `per` on edit, and
  places the control in the create modal's Deployments step and in the detail view's section order.

## Non-goals

- No `kind: cap`, `attachedTo`, optional `costObject`, or API-key subjects (#2368, #2369); a separate change.
- No inference of `per` from subject or deployments.
- No new "pool" vocabulary or separate pool screen; a pool is the both-unchecked state.
- No change to Core, to `GET /v1/user/limits`, or to budget display elsewhere.
- No migration of existing records: a policy without `per` reads as `['subject']` and is written back as stored until
  the admin changes sharing.

## Impact

- Changed: `models/dial/policy.ts`, `utils/policies/pair.ts`, `PolicyAssignments/{models,constants}.ts`,
  `CreatePolicyAssignmentModal.tsx`, `TabsContent.tsx`, the detail view's dirty check, i18n keys and locales,
  `openspec/specs/platform-policy-assignments/spec.md`.
- New: `utils/policies/per.ts`, `PolicyAssignments/Sharing.tsx`.
- Builds on the archived `inference-packages` change: the Deployments step now offers a package option, and the
  Sharing control sits below it.
- Shared surface: `toPolicyPayload` is also used by duplicate, so a duplicate carries the source's `per`.
