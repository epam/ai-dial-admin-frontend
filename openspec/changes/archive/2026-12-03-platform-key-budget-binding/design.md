# Design

## Context

See proposal.md for motivation. Facts that shape the approach:

- `CreateKeyModal` (`Assets/Platform/Keys/`) is already a stepped popup (`Steps` + `StepperModalButtons`, locked
  informative last step). Adding a step is an extension, not a new pattern.
- `toKeyPayload` (`app/[lang]/platform-keys/actions.ts`) spreads everything except a few stripped fields, so a
  `budget` on `DialKeyResource` already reaches Core. The JSON editor and rotate need no change.
- After #5750 a Policy Assignment is one entity stored as a policy and an assignment under the same path
  (`<costObject>/<name>`, or `<name>` when global). The pair's policy pins neither `subject` nor `costObject` and uses
  `per: ['subject']`, which is exactly what Core's key binding requires and what `copyCounters` needs.
- `spendingLimits.mode` is read through `SettingsApi.globalSettings` (`server/core/settings-api.ts`); an absent value
  means `off`.
- The details page tabs come from `getTabsForAsset` (`utils/tabs/utils.ts`), `EntityViewTab` and a `TabsContent`.

## Goals / Non-Goals

**Goals:**
- A key can be created, rebound and duplicated with a budget, with the select fed from existing assignments.
- A key that is unbound can always be fixed from its detail page.

**Non-Goals:**
- Anything in the proposal's Non-goals. Also: no new Core endpoint, no client-side check that a policy is bindable
  (Core answers 422 and its message is shown).

## Decisions

### D1. The select offers assignments; the stored `policy` is the assignment's path

One server action, `getKeyBudgetOptions`, lists `POLICY_ASSIGNMENT` under `platform/` with one recursive, paginated metadata read
(`getMetadata` with `recursive: true`, drained by `fetchAllPages`) and returns
`{ mode, assignments: { path, name, costObject }[] }`. `budget.policy` is the row's path with the `platform/` root
removed, and `budget.costObject` is `getCostObjectOfRecord(path)`.

The path is used as the policy path because the console always writes the pair under one name. An assignment created
elsewhere that points at a differently named policy would be listed under its own path, and Core would answer 422.
Reading every assignment's content to get its real `policy` would cost one request per row for a case the console does
not create.

*Alternatives:* list `POLICY` records (the exact bind target, but they are hidden after #5750 and would show unpaired
records); a free-text policy path (no list, which is what the request was to avoid).

### D2. Cost object follows the pick; only a global assignment asks for one

A project assignment fixes the cost object, so it is shown read-only. A global one has no cost object, so a text field
validated with `isPolicyPathElementValid` is shown. This removes the mismatch Core rejects (a project policy under
another cost object) by construction. The cost-object field is not a select, because a global policy may be charged to
a cost object that has no records of its own.

### D3. One `BudgetControl` shared by the modal step and the detail tab

A single component takes `budget`, `assignments`, `isRequired`, `disabled` and `onChange`, and holds no data fetching.
It lives with the keys components (`Assets/Platform/Keys/BudgetControl.tsx`): it knows the key `budget` shape, so it is
not a `Common/` piece. It uses the ui-kit `Select` with `labelProps.required` driven by `isRequired`; exact props are
taken from the ui-kit MCP at implementation time.

### D4. Mode decides required vs optional; an unreadable mode means optional

`isRequired = mode === shadow || mode === enforce`. If the settings read fails, the action returns the options with
`mode: off`, so the console never blocks key creation on a settings outage; Core's 400 is shown if it was wrong.
Validity is derived (`useMemo`), not synced through state, per `components.md` §5. Step status for Budget is VALID when
a budget is complete, or when none is chosen and it is not required.

### D5. The detail page gates Save on the same rule

The key detail `page.tsx` loads the options on the server, next to the roles, and passes them to the view, so the mode
is known before the first render. `View.tsx`, which is always mounted, publishes the validity through
`SaveValidationContext` (field `budget`), the same way other detail views keep Save unavailable; the tab alone would
leave Save open from the other tabs. This is the part that makes an unbound key fixable and also stops an edit of its roles from
producing a 400 round trip.

### D6. `copyCounters` is transient view state, sent as a query parameter

`assetApi.put` gets an optional `query` in its options; the `updateKey` action takes `{ shouldCopyCounters }` and adds
`copyCounters=true` only when set. The checkbox state lives in `View.tsx`, outside `selectedKey`, so it does not make the
page dirty, is not in the payload, and is cleared after a successful save. It is shown only when a budget is chosen.

*Alternative:* a flag inside the entity (rejected: it would leak into the JSON editor and the payload).

### D7. Duplicate copies `budget` the way it copies `project` and `roles`

`DuplicatePlatformKeyModal` adds `budget` to the copied fields. Core derives the clone's own instance from its name.

### D8. Reuse and placement

New tab: `EntityViewTab.Budget` and a `budgetTab` helper next to `rolesTab`, added only to the `PlatformKeys` branch of
`getTabsForAsset`. New i18n keys go in `KeysI18nKey` (check `BasicI18nKey`/`ButtonsI18nKey` before adding labels).
Types go in `models.ts` and constants in `constants.ts` beside the component (`code-standards.md`).

## Risks / Trade-offs

- **Deleting an assignment withdraws bound keys silently** (Core keeps the key, calls get 403 `no_budget`) →
  out of scope here; recorded in Non-goals as a follow-up, and the Budget tab shows the stored path when it has no
  matching assignment so the state is at least visible.
- **Editing an assignment's limits changes every key bound to it** (the key's instance uses the policy's amounts) →
  accepted by the "pick an existing assignment" model; the tab text says the key uses that assignment's limits.
- **Listing cost** → one recursive, paginated read, only when the step or tab opens.
- **Options can go stale** while the modal is open (an assignment deleted) → Core's 422 is shown and the choice kept.
- **Rolling upgrade**: older Core rejects `budget` with 400. No client check; rollout order is the mitigation.
- **Mode changes between loading and saving** → Core is the authority; its 400 is shown.
