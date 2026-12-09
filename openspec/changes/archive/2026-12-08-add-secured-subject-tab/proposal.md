# Proposal

## Why

DIAL Core (epam/ai-dial-core#2388) added the dynamic setting `analytics.securedSubject`: a list of subject rules
naming the callers whose analytics-log rows are written without `request.body`, `response.body` and
`assembled_response`. Until now only a `secured` API key could keep bodies out of the log; JWT users could not.
The setting lives in Core's global-settings singleton (`v1/settings/platform/global`), which the System Properties
page already reads and saves, but the page has no control for it — an admin can only set it by editing Core's file
config or calling the API.

## What Changes

- Add a **Secured subjects** tab to System Properties, after Enrichment routes, shown only when analytics is
  enabled (`isAnalyticsEnabled`), like Sessions source and Enrichment routes.
- The tab edits `analytics.securedSubject` with the policy-assignments subject control, extended with a
  third state, **Nobody**, because here the empty list is the default and means nobody is secured:
  - **Nobody** → `securedSubject: []` (default; an absent field shows this without making the page dirty)
  - **Everyone** → one `TRUE` rule on source `sub`, so every caller is secured (no confirmation)
  - **Specified** → email / role / custom-claim tags written as `EQUAL` rules (one rule per source)
  - rules the control cannot express (`CONTAIN`, `REGEX`, a mix) show read-only and are saved back unchanged
- Saving goes through the existing global-settings update with the rest of the blob preserved, the same shared
  Save/Discard and notifications as the Spending Limits tab. Switching back to Nobody saves `[]`, never `null`
  (Core answers `400` to `securedSubject: null`).
- Move the subject control out of policy assignments into `components/Common/SubjectControl` and drop its `Policy`
  naming, so both screens — and any later screen that names callers — share one component: `PolicySubjectRule` →
  `SubjectRule` (new `models/dial/subject.ts`), the draft's `kind` → `mode` (`SubjectKind` → `SubjectMode`), and its
  strings move to a `SubjectControl` i18n namespace.
- Extend the local `GlobalSettings` model with `analytics?: { securedSubject?: SubjectRule[] }`; the SDK
  (`@epam/ai-dial-typescript-sdk@0.2.1`) does not model it yet.
- Read-only admins see the tab with every control disabled.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `system-properties`: new requirements for the Secured subjects tab — its visibility, the three subject states and
  their stored form, round-tripping of rules the control cannot express, preservation of the rest of the settings,
  and read-only behavior.

## Impact

- `components/SystemProperties/` — new `SecuredSubjects.tsx`; `SystemProperties.tsx` and `Header.tsx` wiring;
  `constants.ts` for defaults.
- `components/Common/SubjectControl/` (moved from `PolicyAssignments/SubjectControl.tsx` and
  `utils/policies/subject-draft.ts`, with its own `constants.ts`, `models.ts` and tests) — shared with policy
  assignments; the new state must be opt-in so that screen's behavior (default Everyone, a Specified subject needs a
  tag) is unchanged. Policy assignments, `models/dial/policy.ts` and `utils/policies/` import from there.
- `utils/tabs/utils.ts` (`EntityViewTab`, `getSystemPropertiesTabs`), `constants/i18n.ts`, `locales/en.ts`.
- `models/system-properties.ts`; `server/core/settings-api.ts` needs no change (its `toSettings` denylist already
  lets an unmodeled field through), but a test pins the round-trip.
- No new endpoint, env variable or dependency.

## Non-goals

- A full rule editor (function select, `REGEX` / `CONTAIN` authoring). Those rules stay read-only.
- A confirmation or warning on **Everyone**.
- Promising when a background Responses API job's secured decision is made — Core's PR description and its
  `analytics.md` disagree (submit time vs completion time), so the helper text stays silent on it.
- Bumping the SDK or changing the Sessions source / Enrichment routes tabs.
- Unifying org units' `OrgUnitSubject` (same rule shape, but with a `type` discriminator for another Core endpoint,
  and its own holder `SubjectKind`) into the shared model; a later change can, now that the shared type exists.
