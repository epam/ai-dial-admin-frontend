# Design

## Context

See proposal.md for motivation. The System Properties page keeps one `currentSettings` object for the global-settings
blob; the Rate Limit Schedule and Spending Limits tabs edit a field of it and share one Save/Discard, with an absent
field shown as Core's default and written only on first edit. Sessions source and Enrichment routes are different:
they have their own stores (`tabStores`) and are shown only when analytics is enabled.

`Common/SubjectControl` (moved here from policy assignments, see D8) edits `SubjectRule[]` through a
`SubjectDraft` (`mode` + `tags`), with helpers in its `utils.ts`. Its defaults are those of a policy: no rules and a lone
`sub`/`TRUE` rule both read as Everyone, and a Specified subject with no tag is invalid. For `securedSubject`
those are reversed — no rules means nobody — which is why the control cannot be dropped in unchanged.

## Goals / Non-Goals

**Goals:**
- A tab that follows the Spending Limits shape (shared page state, shared Save) but is shown like the analytics tabs.
- Reuse the subject control and draft helpers; leave policy-assignment behavior untouched.

**Non-Goals:**
- Anything in proposal.md's Non-goals.
- Changing `settings-api.ts`; its denylist `toSettings` already lets `analytics` through.

## Decisions

**D1. Shared page state, not a tab store.** The tab writes into `currentSettings.analytics.securedSubject` through a
`changeSecuredSubject` callback like `changeSpendingLimits`, so it uses the page's `isChanged`, Save and Discard.
Alternative: a `useSecuredSubject` hook with its own store, as Sessions source has. Rejected — that pattern exists
because those settings live in the analytics service, not in the global-settings blob, and a second save path for
the same blob would let two tabs overwrite each other's edits.

**D2. A `Nobody` mode, opt-in.** Add `SubjectMode.Nobody` and give `rulesToSubject` an `emptyMode` argument
(default `Everyone`, so policy callers are unchanged). `subjectToRules` maps `Nobody` to `[]`. `SubjectControl`
gets an `isNobodyShown` prop that adds the Nobody radio first; without it the control renders as today.
Alternative: a tab-level wrapper with its own radio group around the tag editor. Rejected — it would copy the
tag editor's state and layout, and the two would drift. Alternative: a separate `SecuredSubjectControl`.
Rejected for the same reason.

**D3. Specified with no tags is allowed and saves nothing new.** The control's "add at least one" error is a policy
rule (`isSubjectValid`); the secured tab does not call it and passes no `isValidationShown`. Because an empty
Specified draft and Nobody both store `[]`, the tab keeps the draft in local state instead of deriving it from the
rules on every render — otherwise choosing Specified would flip straight back to Nobody before a tag could be
added. The draft follows the stored rules whenever they stop matching it (Discard, a refresh after Save). Choosing
Specified with no tag, or any change whose rules equal the stored ones, is not reported as an edit, so the page
stays clean. After a save and reload an empty Specified draft reads back as Nobody; both mean nobody is secured.

**D4. Dirty tracking follows the other tabs.** The tab reads `analytics?.securedSubject`, shows Nobody when it is
absent, and calls `onChange` with a full `analytics` object on edit, spreading the existing `analytics` first so
fields the page does not model survive. `isEqual(currentSettings, globalSettings)` therefore stays false until the
first edit. Switching to Nobody on a non-empty setting writes `securedSubject: []`, never `null` or an absent key,
because Core answers `400` to `null`.

**D5. Gating.** `getSystemPropertiesTabs` adds the tab in the same `isAnalyticsEnabled` branch as the two analytics
tabs, and `SystemProperties.tsx` renders it under `isAnalyticsEnabled && isSecuredSubjectTab`. A hidden tab edits
nothing, and `currentSettings` is spread on every save, so the stored field is preserved.

**D6. Model typing.** `GlobalSettings.analytics?: { securedSubject?: SubjectRule[] }` in
`models/system-properties.ts`, with an `AnalyticsSettings` interface. The SDK type lacks the field, but the local
type is assignable to the SDK body, so `updateSystemProperties` compiles unchanged. When the SDK models it, the
local widening is removed.

**D7. Accessibility and read-only.** Controls reuse `SubjectControl`'s existing a11y (labels, removable tags).
`useIsReadOnlyAdmin` already disables its inputs; the Nobody radio goes through the same `disabled` flag. The tab
heading and description follow `SpendingLimits.tsx`.

**D8. One common control, neutral names.** The control and its draft helpers move to `components/Common/SubjectControl/`
(`SubjectControl.tsx`, `constants.ts`, `models.ts`, `utils.ts`, `tests/`), the layout every Common building block
uses. Core's rule shape is no longer policy-only, so `PolicySubjectRule` / `PolicySubjectFunction` become `SubjectRule`
/ `SubjectRuleFunction` in `models/dial/subject.ts`, and `models/dial/policy.ts` imports them. The draft's `kind` is
renamed `mode` (`SubjectKind` → `SubjectMode`) because org units already export a different `SubjectKind` (holder
types), and two exports of one name for two concepts would be a standing trap. The control's strings move from
`PolicyAssignmentsI18nKey` to a new `SubjectControlI18nKey`; the outer "Subject" form label stays with policy
assignments, which render it. Alternative: leave the control under policy assignments and import it from System
Properties. Rejected — a feature importing another feature's internals, with a `Policy` name on a component the
analytics setting also uses. Alternative: fold `OrgUnitSubject` into the shared type now. Left for later: it carries a
`type` discriminator for another Core endpoint, so it needs its own change and its own tests.

## Risks / Trade-offs

- [`SubjectControl` is shared with policy assignments, so a change could alter that screen] → every new behavior is
  behind an opt-in prop or argument with the current value as default; the existing `SubjectControl` and
  draft-helper specs stay green unchanged, and new cases are added beside them.
- [Everyone secures every caller with no confirmation] → decided in exploration; the tab description says what a
  secured caller's rows leave out, and Discard is one click.
- [Helper text could overpromise on background jobs] → it states only what both Core sources agree on.
- [An unmodeled `analytics` field is dropped on save] → D4 spreads the existing object; a test pins it.
