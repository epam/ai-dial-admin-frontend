# Design

## Context

Both views already hold the whole artifact in client state; only the key's JSON editor sees half of it.

- **Key** (`Keys/View.tsx`): `selectedKey` (Core key, with its `budget` binding) plus a separate `policy: KeyPolicyDraft`.
  `onSave` sends `{originalBudget, originalPolicy, draft, isKeyChanged}` to `updateKey`, which runs
  `updateKeyWithPolicy`. A `budget` edited in JSON sets `budget = undefined` and the key is written alone.
- **Assignment** (`PolicyAssignments/View.tsx`): `selectedEntity: PolicyAssignmentEntity`, a console draft (limit rows,
  deployments draft, subject draft). `updateAssignmentPair` writes the policy when `hasPolicyChanged`, then the
  assignment when `hasAssignmentChanged`. No `jsonConfiguration`, so no toggle.
- Wire ↔ draft conversions already exist: `fromPair`, `fromKeyPolicy`, `toPolicyPayload`, `toAssignmentPayload`,
  `costToLimits`/`limitsToCost`, `objectToDeployments`/`deploymentsToObject`, `perToSharing`/`sharingToPer`,
  `rulesToSubject`/`subjectToRules`. `rawObject` and `rawPer` already carry values the form cannot express.
- `EntityJsonEditor` has a controlled-text mode (`text` + `onChangeText`) that skips its entity→text sync.

See proposal.md for motivation and the decisions taken in exploration.

## Goals / Non-Goals

**Goals:**
- Two JSON editors per view, one per record, saved by the existing ordered writes.
- No new write path: JSON produces the same state the form produces, then the existing save runs.
- Lossless toggle between form and JSON.

**Non-Goals:**
- Changing `updateKeyWithPolicy` / `updateAssignmentPair` ordering, compensation or ETag handling.
- A JSON schema for Monaco autocompletion of the document (possible later).

## Decisions

### D1. One editor per record, each with its own text and parser
The view shows two `EntityJsonEditor`s in controlled-text mode, side by side (a 50/50 CSS grid, each with a heading).
Each has its own text and parse, through one hook used twice (`use-policy-json-editor`, with a `field` name so each
editor reports its own validity to `SaveValidationContext`). Both parsers set the same view state the form sets, so the
two texts are independent: editing one never rewrites the other. Text is built when the editor opens and on discard,
never on a state change, so the cursor never moves.

```
 Assignment view                              Key view
 ┌─ assignment record ─┬─ policy record ─┐    ┌─ key (+ budget) ────┬─ policy record ─┐
 │ policy (read-only)  │ kind (ro)       │    │ name, roles, …      │ kind (ro)       │
 │ costObject, subject │ quantity (ro)   │    │ budget:{policy(ro), │ priority        │
 │ source, ticket, …   │ priority, cost, │    │         costObject} │ cost, object,   │
 │                     │ object, per     │    │                     │ per             │
 └─────────────────────┴─────────────────┘    └─────────────────────┴─────────────────┘
```

*Alternative — one combined document* (the first design): rejected after review. Users asked for the records apart,
and a combined document needs a wrapper (`assignment`/`policy`, a `name`) that exists in neither Core record.
*Alternative — `ignoredFields`:* rejected; it merges into an entity of the same shape, and `budget.costObject` and
the draft's `costObject` are one value in two places.
*Alternative — `SplitPane`:* it only stacks top/bottom and resizes by drag; a fixed 50/50 grid is enough here.

### D2. Converters per record
```
utils/policies/policy-json.ts  policyToWire(draft); fromPolicyText(text, current) → draft | errors
utils/policies/pair-json.ts    toAssignmentRecord(entity); fromAssignmentText(text, current) → entity | errors
utils/keys/budget-json.ts      toKeyRecord({key, policy}); fromKeyText(text, current, wasBudgetShown) → state | errors
```
All return `{value?, errors[]}` and never throw. The assignment record is `toAssignmentPayload` as it stands; the
policy record is `toPolicyPayload` with its priority; the key record is the key with `budget` rebuilt from the draft.

### D3. Read-only fields are rebuilt from state on parse
The assignment record's `policy`, the key's `budget.policy`, and the policy's `kind` and `quantity` stay editable text
but are overwritten from state when parsed. A shared policy's editor is simply `readonly`, so nothing has to be
ignored there.

### D4. `priority` rides on `PolicyDraft` (done)
`priority?: number` on `PolicyDraft`, filled by `fromPair` and `fromKeyPolicy`. `toPolicyPayload` uses
`entity.priority ?? fallback`; `getPolicyFields` includes it. The policy record shows `priority ?? DEFAULT_PRIORITY`, and
a parsed value equal to that default maps back to unset, so opening the editor on a policy that could not be read does
not write it. Create and duplicate never inherit one; a move keeps one only if the user changed it. No retry on update.

### D5. "JSON never deletes" falls out of the split
The policy editor is only shown when the view has a budget policy; its text must stay a JSON object, otherwise it is an
error. The key editor is judged against whether `budget` was shown when the editor opened: dropping it is an error;
adding one to a key that had none is an error too (a budget is added in the form). A key whose budget was switched off
in the form shows no `budget` and no policy editor.

### D6. The key's stored binding is not edited as a key field
Parsing sets `selectedKey.budget` back to the stored binding and carries `budget.costObject` into the policy draft's
`costObject`, so the save moves the policy like a form edit. `isBudgetEditedAsJson` and its key-only write are deleted.

### D7. Errors
Shape errors come from the parsers and show under the editor they belong to (`PolicyJsonErrors`, `ErrorText`); malformed
JSON is left to Monaco's markers. Value checks (cost object, limits, deployments, subject, `expiresAt`) reuse the
validators the views already run; when they fail on a well-formed document the pane shows a generic line.

### D8. Header
The assignment view adds `jsonConfiguration`. `PlatformPolicyAssignments` is added to `ONLY_ADMIN_ENTITIES` in
`JsonToggleWithFormats`, which is what hides the Core/Admin format dropdown for keys.

### D9. One flag, read in the layout, consulted in the two views
`POLICY_JSON_EDITOR_ENABLED` becomes `featureFlags.policyJsonEditorEnabled`, like the other flags. Off, the assignment
view passes no `jsonConfiguration`, and the key view renders the old single `EntityJsonEditor` on the key with its
`isBudgetEditedAsJson` bypass kept. The bypass stays unconditional in code: with the flag on the policy editor never edits
the key's `budget`, so it cannot trigger. The `priority` carried on `PolicyDraft` is flag-independent and inert, since the
form never edits it and the written value is the stored one.

## Risks / Trade-offs

- **Round-trip loss** in `subjectToRules`/`rulesToSubject` or `limitsToCost` for unusual stored values → a spec-level
  scenario (unexpressible values survive) plus converter tests built from stored fixtures, not hand-made drafts.
- **Two non-atomic writes**, unchanged → the existing compensation and error reporting apply; JSON adds no new
  partial-failure shape.
- **Priority edits can collide** with another budget → surfaced as Core's 409; not prevented client-side.
- **A value error with no field to point at** in JSON mode → the shared validators only block Save; the pane shows a
  generic "some values are not valid" line. Revisit if users report confusion.
- **Narrow screens** → two half-width editors get cramped; each keeps horizontal scroll, and stacking is a later change.
- **Overlap with the unarchived `key-owned-budget-policy`** → this delta only ADDs a requirement to `platform-keys`,
  so archive order does not matter; `isBudgetEditedAsJson` exists only on that change's branch of the code.
- **Stale text** while JSON is hidden → text is rebuilt on each toggle-on, so it cannot go stale.
- **The other editor's text goes stale after a cross-record edit** (the key's `budget.costObject` moves the policy) → the
  policy record holds no cost object, so nothing it shows can change.

## Migration Plan

Frontend only, no data migration, no flag. Rollback is a revert.
