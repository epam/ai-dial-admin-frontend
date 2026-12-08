# Proposal

## Why

A Platform Key and a Policy Assignment each present one artifact but are stored as two Core records (key + its budget
policy, assignment + its policy). The JSON editor does not follow that: on a key it shows only the key record, so the
budget policy cannot be edited as JSON and a `budget` typed there bypasses the policy write; on an assignment there is
no JSON editor at all. Power users who think in Core's vocabulary cannot edit the whole artifact in one place.

## What Changes

- The JSON editor on both views splits the area in half and shows **one editor per Core record**, side by side, in
  Core's wire format; a save writes each record through the existing ordered write (`updateKeyWithPolicy` /
  `updateAssignmentPair`).
  - Key: the key with its `budget` binding (`policy` read-only, `costObject` editable) | the budget policy.
  - Policy Assignment: the assignment record (`costObject`, `subject`, free-text fields; `policy` path read-only) | the
    policy record (`kind`, `quantity`, `priority`, `object`, `per`, `cost`).
  - A key without a budget shows only the key editor.
- A new environment variable `POLICY_JSON_EDITOR_ENABLED` (default off, a feature flag) gates all of this; without it
  both views behave as before.
- The Policy Assignment detail view gains the JSON editor toggle (today it has none), without the Core/Admin format
  selector.
- `priority` becomes editable, in the policy editor only; the form still never shows it. A priority edit is written as
  typed, so a tie is Core's 409, shown as is (no retry on update).
- JSON never deletes a policy: a policy editor whose text is not an object, or a key editor that drops a shown
  `budget`, blocks save. Switching a key's budget off, and adding one, stay form actions.
- A shared policy (`isPolicyShared`) is shown in a read-only editor.
- Changing `costObject` in JSON moves the pair exactly as the form does.
- Toggling between form and JSON converts state both ways without loss, including values the form cannot express
  (`rawObject`, `rawPer`).
- With the flag on, a `budget` typed into the key JSON no longer means "write the key as it stands, skip the policy";
  its `costObject` is applied to the key's budget state like a form edit, and the rest of `budget` is ignored. With the
  flag off that old behavior stays.

## Capabilities

### New Capabilities
- `budget-policy-json`: the two-editor JSON view of a key or assignment and its policy — which fields are read-only,
  how an edited record is parsed back, and the rule that JSON never deletes a policy.

### Modified Capabilities
- `platform-keys`: a new requirement makes the JSON editor show the key's policy in a second editor, and the
  JSON-edited-budget bypass is removed.
- `platform-policy-assignments`: the detail view gains a JSON editor toggle; "Priority is assigned automatically and
  never shown" gains the JSON-only editable priority; the update write carries the edited priority.

## Impact

- `components/Assets/Platform/Keys/View.tsx`, `components/Assets/Platform/PolicyAssignments/View.tsx` — toggle,
  JSON mode, removal of `isBudgetEditedAsJson`.
- New converters per record (state → text, text → state) reusing `fromPair`, `fromKeyPolicy`, `rulesToSubject`,
  `toPolicyPayload`, `toAssignmentPayload`, and a side-by-side layout for the two editors.
- `FeatureFlags.policyJsonEditorEnabled` from `POLICY_JSON_EDITOR_ENABLED` in the `[lang]` layout; `.env.template`,
  `README.md` and `docs/INFRA-CHANGELOG.md` list the variable.
- `JsonToggleWithFormats`: `PlatformPolicyAssignments` joins the entities that show no format selector.
- `PolicyDraft` (optional `priority`), `hasPolicyChanged`, `updateAssignmentPair`, `writeOwnPolicy` — priority taken
  from the draft, then the stored value, then `DEFAULT_PRIORITY`.
- `EntityJsonEditor` is reused; no change to its contract expected.
- Specs: `platform-keys`, `platform-policy-assignments`, new `budget-policy-json`. Builds on the unarchived
  `key-owned-budget-policy` change, whose `platform-keys` delta this one overlaps (JSON requirement only).

## Non-goals

- No change to the form controls, the create modals, or the list views.
- No JSON editing of a create flow; only the detail views.
- No creating or switching off a budget from JSON.
- No atomic two-record write; the existing ordered, compensated writes stay.
- No bulk or file-level JSON import/export of pairs.
