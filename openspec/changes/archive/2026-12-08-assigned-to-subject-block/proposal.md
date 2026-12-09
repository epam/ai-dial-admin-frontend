# Proposal

## Why

Issue #5796: in the Subject control, values added with **Add** are listed in a flat "Added:" row of identical tags, so
an email, a role and a `name = value` claim cannot be told apart at a glance, and there is no way to remove them all at
once. The Permissions page for units has a second, separate holder editor (`AddHolderForm` + `UnitRolesCard`) that
looks and validates differently, so the same job is built twice. The new design replaces the row with a grouped
"Assigned to" block and asks that units use the same control.

## What Changes

- New presentational `Common/AssignedToBlock`: a bordered, transparent container (`p-3 gap-5 rounded-[12px]`,
  `STANDARD_CONTROL_WIDTH`, `border-secondary`) with a title, a body and a footer.
  - Title: "Assigned to" (`dial-small-semi-text`).
  - Body: one row per type that has values — **Emails**, **Roles**, **Claims** — each with a 60px `dial-tiny-text
    text-secondary` label and the existing removable tags wrapping beside it. Empty types are not rendered.
  - Footer: a borderless **Clear all** button with a trash icon, shown only while something is assigned.
- `SubjectControl` replaces the "Added:" label and tag row with `AssignedToBlock`. Clear all empties the tags and keeps
  the mode on Specified users.
- Validation moves into `SubjectControl`: email format, a 256-character limit, no control characters, and the reserved
  claim names `email`, `roles`, `sub`. This also applies to Policy Assignments and Secured Subjects.
- Permissions for units: each role section (Admin, Editor, Viewer, any configured role) renders `SubjectControl` with
  **Nobody**, **Everyone signed in** and **Specified users**, replacing `AddHolderForm`, the flat holder tags and the
  "Nobody holds this role" text.
  - The draft is kept per role as a subject (mode and tags). Save diffs it against the stored assignments by claim
    source: one assignment per source, its values as targets, as `subjectToRules` writes them.
  - Everyone wins: a role set to Everyone saves only the `sub`/`TRUE` assignment, and its other assignments are
    removed. A stored role with Everyone and other assignments opens as Everyone.
  - Stored assignments the control cannot express (a function other than `EQUAL`/`TRUE`, no Everyone present) show the
    role read-only, as Policy Assignments does.
- The unit holder kind icons (`SubjectKindIcon`) are no longer shown.
- **BREAKING (UI)**: the unit holder form's separate Email / Role / Custom claim / Everyone radios and its
  `key=value` chip format are gone; unit claim tags read `name = value`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-policy-assignments`: the Subject component lists added values in the grouped "Assigned to" block with Clear
  all instead of an "Added:" row, and validates what it adds.
- `org-units-folders-storage`: the roles card shows Nobody / Everyone / Specified per role through the Subject
  control; the draft, Save and holder-form requirements change accordingly.

## Non-goals

- No change to the Core wire format: policy subjects stay `SubjectRule[]`, unit assignments stay `claimsPredicate`
  records.
- No new Core calls; changing a source's values is a delete of its stored assignment and a create of the new one.
- No change to Everyone-only or Nobody modes on Policy Assignments and Secured Subjects beyond the shared block and
  validation.
- No inline editing of an assigned tag.

## Impact

- `components/Common/SubjectControl/` (`SubjectControl.tsx`, `utils.ts`, `constants.ts`, tests), new
  `components/Common/AssignedToBlock/`, `SubjectControlI18nKey` and `locales/en.ts` (remove `AddedClaims`, add keys for
  "Assigned to", "Clear all", the group labels and validation messages).
- `components/FoldersStorage/` (`UnitRolesCard.tsx`, `use-unit-roles-draft.ts`, `UnitInfo.tsx`, tests); `AddHolderForm`,
  `SubjectKindIcon` and the unused `FoldersI18nKey.Holder*` keys are removed; `utils/org-units/subjects.ts` loses the
  validators that move to `Common/SubjectControl`.
- Shared component: Policy Assignments (create modal, detail view) and Secured Subjects pick up the new block and
  validation.
- Specs: `platform-policy-assignments`, `org-units-folders-storage`. Docs under `docs/` that describe the holder form,
  if any, are updated in the same change.
