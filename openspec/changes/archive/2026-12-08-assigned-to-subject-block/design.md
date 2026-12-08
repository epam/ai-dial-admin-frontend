# Design

## Context

See proposal.md for motivation and specs for behavior. Two editors exist today and are unrelated in code:

- `Common/SubjectControl` edits a `SubjectDraft` (`mode` + `tags: {source, value}[]`) and converts to and from
  `SubjectRule[]` with `subjectToRules` / `rulesToSubject`. Callers: Policy Assignments (create modal, detail),
  Secured Subjects (`isNobodyShown`).
- `FoldersStorage/UnitRolesCard` + `AddHolderForm` edit a flat `DraftHolder[]` (one assignment per holder, soft-delete
  flag `isRemoved`), with its own validators in `utils/org-units/subjects.ts`.

`SubjectControl` already has the pieces units need: `Nobody` mode, `rulesToSubject(rules, emptyMode)` and the
local-draft pattern for the empty Specified state (`add-secured-subject-tab`, D3).

## Goals / Non-Goals

**Goals:**
- One block, one control, one set of validators for Policy Assignments, Secured Subjects and unit roles.
- Units save through the same grouped-per-source shape that `subjectToRules` produces.

**Non-Goals:**
- Changing Core payloads or adding calls (see proposal Non-goals).
- Reworking `Common/RemoveButton`; the block only uses it.

## Decisions

**D1. `Common/AssignedToBlock` is presentational and domain-free.** Props: a `title`, a `clearLabel`, `groups`
(`{ key, label, tags: { key, label, removeLabel }[] }[]`), `isReadonly`, `onRemove(key)`, `onClearAll()`. The caller supplies
translated strings and the grouping, so the block knows nothing about claims. It renders nothing when every group is
empty. Layout: `STANDARD_CONTROL_WIDTH` (or `flex-1 min-w-0` under `isFullWidth`, as the inputs row), `p-3 gap-5
rounded-xl` (12px), `border-secondary` and no background; a title, then body rows with a 60px label column (`dial-tiny-text
text-secondary`) and a wrapping tag list with the current tag classes, then the Clear all footer. Alternative considered: keep the markup inline in
`SubjectControl` — rejected, units reach it through `SubjectControl` anyway, but the file is already ~200 lines and the
block has its own a11y and layout rules.

**D2. Grouping is derived, not stored.** `groupTagsByType(tags)` in `SubjectControl/utils.ts` uses `getClaimType`
and returns Email, Role, Custom groups in a fixed order, skipping empty ones; claim tags keep `getTagLabel`'s
`name = value`. Clear all is `onChange({ ...subject, tags: [] })`, so the mode stays Specified and validation behaves as
after removing the last tag. Group labels need plural keys (the existing `ClaimEmail`/`ClaimRole`/`ClaimCustom` are the
singular select options). `AddedClaims` is removed.

**D3. Validators move into `Common/SubjectControl/utils.ts`.** `isValidEmail`, `isValidHolderValue`, `isValidClaimKey`,
`RESERVED_CLAIM_KEYS` and `MAX_HOLDER_LENGTH` move from `utils/org-units/subjects.ts` (they were units-only); `isValidDisplayName`
and the unit-name helpers stay. No duplicate remains in `org-units`. `parseValues` stays the splitter; a
`validateEntry(type, claimName, values)` pure function returns which part is invalid so the control can show the message
under the right input. Errors show once the input has content, as `AddHolderForm` does; Add is disabled rather than
dropping bad values silently. Messages move to `SubjectControlI18nKey` (from the `Holder*` keys). Alternative:
validate only for units — rejected, the user chose one shared behavior.

**D4. Units keep one `SubjectDraft` per role.** `use-unit-roles-draft` holds `baseline` (a `SubjectDraft` per role,
derived from the stored assignments) and `draft` (same shape) plus the stored assignments. Mode cannot be derived from
assignments on every render, because empty Specified and Nobody both store nothing (same reason as `add-secured-subject-tab` D3).
- Derivation: `OrgUnitSubject` → `SubjectRule`, then if any rule is Everyone the role is Everyone (Everyone wins), otherwise
  `rulesToSubject(rules, SubjectMode.Nobody)`; a non-expressible rule without Everyone gives `Foreign`.
- The hook exposes `subjects`, `changeSubject(roleName, subject)`, `discard`, `save`, `isChanged`. `addHolder`/`removeHolder` and
  `DraftHolder.isRemoved` go away.
- A role is changed when `subjectToRules(draft)` differs from `subjectToRules(baseline)` by assignment key. Comparing against
  the derived baseline, not the raw stored rules, keeps a stored Everyone-plus-others role from showing Save on load; its extras are removed the
  first time that role is saved.
- Alternative: derive mode from the holders and let Specified-empty collapse to Nobody — rejected, the Specified radio would snap
  back before a tag can be added.

**D5. Save diffs by assignment key and sends POSTs before DELETEs.** For each changed, non-Foreign role the desired set is
`subjectToRules(draft)` (Nobody `[]`, Everyone `[sub TRUE]`, Specified one `EQUAL` per source). Keys use the existing `subjectKey`
(source, function, sorted lower-cased targets). Missing keys are created, stored assignments whose key is not desired are
deleted; a source whose values changed is therefore a delete plus a create. Order, sequencing, stop-at-first-failure and the
reload afterwards are unchanged from today. Everyone-wins falls out of this: the desired set contains only `sub`, so every
other stored assignment of the role is deleted. Alternative: one assignment per tag — rejected by the user; grouped per source matches policies.

**D6. `UnitRolesCard` becomes a thin per-role wrapper.** Each section renders the heading/description and
`<SubjectControl subject onChange isNobodyShown isReadonly>`; props change to `subjects`/`onChange(roleName, subject)`. `SubjectControl`
needs two additions: an `isDisabled`-style prop for the unit read-only case (units use their own write permission, not
`useIsReadOnlyAdmin`), and per-instance ids. Its fixed ids (`subject-mode`, `subject-claim`, `subject-claim-name`,
`subject-claim-values`) would repeat three or more times on the unit page and break label association, so ids come from `useId()`.
`AddHolderForm`, `SubjectKindIcon` and their keys are deleted once a grep shows no other user; `classifySubject`/`buildSubject` go
with them if unused.

**D7. "Clear all" uses `Common/RemoveButton` with a `label`, borderless, at the bottom of the block.** It is the standing
delete control and renders `IconTrashX`; no hand-rolled trash button. It is passed `ButtonAppearance.Ghost` so it has no border,
and sits in the block's footer, aligned to the start. The earlier header placement was dropped after design review.

**D8. Accessibility.** The block is `role="group"` labelled by its title; each type row is `role="group"` labelled by its type
(a11y rule on grouped collections), so type is not conveyed by position alone. Tag remove buttons keep their `removeLabel`.
After Clear all the button unmounts, so focus moves to the claim values input rather than falling to `body`. Read-only hides
Clear all and the remove buttons, matching today's `closable={!isReadOnlyAdmin}`.

## Risks / Trade-offs

- [Policy Assignments and Secured Subjects start refusing input they accepted — e.g. a custom claim named `email`] → Only new input
  is checked; stored rules still load and display. The spec states the rules explicitly.
- [Editing one value rewrites a unit's whole source assignment: delete then create, and a failure between them leaves the role
  without it] → Posts run before deletes, so a failed create changes nothing; a failed delete leaves a duplicate-but-superset
  assignment, which is reloaded and shown. Same partial-failure behavior and notification as today.
- [Everyone-wins drops data silently for a stored Everyone-plus-others role] → Only when that role is changed and saved; the
  control shows Everyone, which is what Core effectively evaluates.
- [Foreign roles cannot be edited] → The same trade-off Policy Assignments already makes; clearing requires another tool.
- [The control state per role in the hook grows the hook] → Mapping and diff are pure functions in `utils/org-units/` with their
  own specs; the hook only wires state.
- [Spec text `key=value` for units changes to `key = value`] → Called out in the proposal as a UI break.

## Open Questions

None.
