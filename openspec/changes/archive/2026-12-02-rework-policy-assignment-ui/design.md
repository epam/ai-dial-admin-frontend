# Design

## Context

See `proposal.md` for motivation. Today (PR #5422) the console has two surfaces over two Core records. The code
that matters:

- `Assets/Platform/Policies/*`, `PolicyAssignments/*`, `PolicySubjects/{CreatePolicyModal,SubjectRulesEditor}` — UI.
- `app/[lang]/platform-policies/actions.ts`, `platform-policy-assignments/actions.ts` — server actions over
  `assetApi` with `ResourceType.POLICY` / `POLICY_ASSIGNMENT`; `utils/policies/{payload,path,subjects,validation}`.
- `CreatePlatformEntity` routes both routes to one `CreatePolicyModal`; `SimpleEntityHeader` takes optional `tabs`.
- `Grid/CellRenderers/RadioNameCellRenderer` (avatar swaps to a radio on hover/selection) and
  `constants/ag-grid.ts#MULTI_ROW_SELECTION` already exist.

Core facts this design depends on (read from the Core checkout after spending-limits M2, #2361; details and
what is *missing* are in `docs/policy-assignment-core-gaps.html`, which lists every deviation from the intended design):

- A policy owns `kind`, `quantity`, `cost{day,month}`, `object`, `per`, `priority`; an assignment owns `policy`,
  `subject`, `costObject` and free text. An assignment carrying a policy field is rejected.
- Subject and cost object must be pinned **exactly once** across the pair. A policy that pins both is
  *self-applying* and refuses an assignment of the same name (409); a policy that pins neither may share its name
  with an assignment.
- A policy in `<costObject>/` can only be assigned inside that cost object.
- Equal-priority budgets of one cost object that can pay the same calls are refused (409). Policy delete is refused
  (409) while an assignment references it.
- `quantity` must be `cost`; `kind` is `budget` (or `cap`, out of scope); `cost` has `day` and `month` only; each
  amount > 0 and at least one window is set.

## Goals / Non-Goals

**Goals:**
- One entity in the UI, one name, no way to reach an inconsistent pair through the UI.
- Reuse existing shapes: `Steps` + `StepperModalButtons`, `SimpleEntityHeader`, `GridView`, `KeyValue`-free fixed
  fields, `Radio`/`RadioGroup`, `TagInput`-style `Tag`.
- Make the two Core-imposed limits (windows, kind/quantity) data, not layout, so lifting them is a constants change.

**Non-Goals:**
- Handling pairs the UI did not create (shared policies, self-applying policies, caps). See Risks.
- Optimistic concurrency across the pair beyond per-record ETags.

## Decisions

### D1. Store as a name-matched pair; the policy lives in the cost-object folder

`policies/platform/<co>/<name>` + `policy_assignments/platform/<co>/<name>`. The assignment's `policy` is
`<co>/<name>`, so the policy path is derived, never stored in UI state. The policy pins neither `subject` nor
`costObject`; the folder carries the cost object.

*Alternatives:* (A) one **self-applying policy** and no assignment — one write, no pairing, but it contradicts the
requested "Policy Assignment" entity, gives up `displayName`/`expiresAt`/`source`/`ticket` (assignment-only), and
future Core features hang on assignments; (B) a **global** hidden policy per assignment — then a cost-object change
would not move the policy and policy names would need global uniqueness. Rejected both.

### D2. A view-model, not a Core record, crosses the client boundary

`PolicyAssignmentEntity` (name, costObject, limits[], quantity, kind, subject draft, deployments, source, ticket,
description, expiresAt, plus the two ETags). Pure utils in `utils/policies/` convert it to and from the two Core
payloads (`toPolicyPayload`, `toAssignmentPayload` exist and are narrowed). The UI components never see `policy`,
`per` or `priority`. The server actions take and return the entity; `getPolicyAssignment` reads the assignment, then
its policy, and returns both ETags.

### D3. Ordered writes with compensation, no cross-record transaction

- create: policy → assignment; if the assignment fails, delete the policy (best effort) and surface the
  assignment's error. If the compensation itself fails, the error notification still shows the original error and
  the orphan policy is logged — it is harmless (unassigned policies pay nothing).
- update: write only the record whose payload changed (limits/deployments → policy; subject/free text → assignment).
- delete / bulk delete: assignment → policy (Core 409s the other order).
- move (cost-object change): create the pair under the new folder, then delete the old pair; failure at any step
  leaves the old pair intact. There is no rename in Core, so a move is the only way to change the folder.

### D4. Priority is computed, never shown

`priority = max(existing budget priorities in the cost object) + 10`, defaulting to `10`. Computation reads the
cost object's policies (metadata list + content of the policies in the folder only). On a 409 tie, retry once with
the current maximum + 10 re-read. Updates keep the stored priority. Spacing by 10 leaves room for hand-edits through
the Core API. *Alternative:* a fixed default — rejected, because two "everyone signed in" budgets in one cost object
would always tie and the second create would always fail.

### D5. Limit control is driven by a window list

`LIMIT_WINDOWS = [month, day]` (constants). The control's maximum rows, the available options per row and the
visibility of "+ Add limit" are all derived from it, so a `week` window in Core is one entry plus a payload field.
Amounts are held as numbers; the `$` suffix is presentational (Core's amount is a bare number).

### D6. Subject component maps to rules and back

| UI | Rule |
|---|---|
| Everyone signed in | `{source:'sub', function:TRUE}` |
| Email | `{source:'email', function:EQUAL, targets:[…]}` |
| Role | `{source:'roles', function:EQUAL, targets:[…]}` |
| Custom claim `n = v` | `{source:n, function:EQUAL, targets:[v]}` |

Values of one claim type merge into one rule (OR across rules, OR across targets). Reading a stored subject: rules
the component can express become tags (a rule with several targets becomes one tag per target); if any rule cannot
be expressed (`CONTAIN`, `REGEX`, `FALSE`, or `TRUE` mixed with others) the Subject section shows them **read-only** with a short
notice and keeps the stored value on save. This replaces the free rule editor — a deliberate loss of power, and
the reason the section is read-only rather than lossy for foreign data.

### D7. Deployments grid = `GridView` + multi-select name cell renderer

New `CheckboxNameCellRenderer` beside `RadioNameCellRenderer`: avatar by default, checkbox on hover/focus/selected,
same label wiring. The grid uses `MULTI_ROW_SELECTION` without the built-in checkbox column, `onRowDataUpdated`
re-applies the selection (as `RadioSelectGrid` does), 475px height, one Name column. A shared
`DeploymentsPicker` is used by the create step and by the detail popup, so both behave identically.

The model list comes from the existing models list action used by other pickers; the "All N models" count is its
length. `object` accepts any deployment name in Core, so applications and routers could be covered; this design
lists **models only**, per the brief. An existing selection that names something not in the list (an application, a
deleted model) is kept and shown in the details list, and re-saved untouched.

### D8. Details page = sections, not tabs

`SimpleEntityHeader` with no `tabs`; no JSON editor toggle (the entity is not a single Core record, so a JSON view
would show a shape that exists nowhere). Sections are plain components in `PolicyAssignments/`. Cost object is an
input; saving with a changed value runs the move in D3 and then navigates to the new address.

### D9. Everything under Policies is removed; the policy resource type stays in the server layer

Removed: routes, actions, `Policies/*`, `PolicySelector`, `SubjectRulesEditor`, `CreatePolicyModal`, the menu item,
`PoliciesFolderContext`, the `PlatformPolicies` route and its entries in create/duplicate/delete/import/breadcrumb
maps. Kept: `ResourceType.POLICY`, the metadata and path helpers, `DialPolicy` — the pair's server actions use them.
`POLICIES_ENABLED` now gates only the assignment pages.

## Risks / Trade-offs

- **A policy shared by several assignments (made by another tool or by PR #5422 data)** → editing limits from one
  assignment would change all of them. Mitigation: on load, treat the policy as shared when it is missing or stored
  under a path other than the assignment's own `<cost object>/<name>`, and show Limit/Quantity/Kind/Deployments
  **read-only** with a notice; delete then leaves such a policy alone. The console does not count references. The brief expects 1:1 pairs only; this is the guard,
  not a feature.
- **A self-applying policy or a cap listed in the assignment list** → they are not assignments, so the list shows
  assignments only; self-applying policies are invisible in the UI. Acceptable for this scope; recorded in the gaps
  document.
- **Orphan policy after a failed compensation** → harmless and logged (D3).
- **Priority spacing and ties** → a retry covers a concurrent writer; a second failure is reported as Core's 409.
- **Race between the two ETags on a details save** → each write uses its own ETag; a 412 on either shows Core's
  error and the user reloads. Not worse than today's single-record case.
- **Limit of two rows instead of three** → intentional, from Core (no weekly window). The control is ready for a
  third window.
- **Deleting the specs of a whole capability (`platform-policies`)** → the archive leaves an empty
  `openspec/specs/platform-policies/` that has to be deleted by hand in the same PR as the last task.

## Migration Plan

None (no existing data to carry). Rollout is behind `POLICIES_ENABLED`, off by default. Rollback is a revert; records
written by the new UI are ordinary Core records the old UI also understands.

## Open Questions

- Whether the models list should also offer applications once the product wants budgets on them (`object` already
  allows it). Does not change the approach.
- Whether duplicate should reset `expiresAt` (a copied past date fails Core's future-date rule). Core's message is
  shown unchanged; decide after the first user feedback.
