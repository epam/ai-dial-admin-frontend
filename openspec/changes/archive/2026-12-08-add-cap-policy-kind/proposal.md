# Proposal

## Why

Core PR [epam/ai-dial-core#2423](https://github.com/epam/ai-dial-core/pull/2423) (merged) adds a second policy kind,
`cap`: a limit that only refuses and never pays. The Policy Assignments console still creates budgets only — the Kind
select has one option — so an operator who wants "no more than $500 on opus within the project's budget", or a ceiling
over a cost object, has to write raw records through the Core API.

## What Changes

- **Kind offers Budget and Cap** in the create modal. A cap is stored as the same pair as a budget — a policy and an
  assignment with one name in one cost-object folder — so create, update, move, duplicate and delete keep their shape.
- **A cap policy has no `priority`.** The payload omits it; Core rejects one. The priority bookkeeping (next priority,
  409 tie retry) does not apply to a cap.
- **Attached caps.** When Kind is Cap, the Properties step offers an optional **Attached to** select: the budgets of
  the chosen cost object, or none (a standalone cap bound by the assignment). The choice is written as `attachedTo:
  "<costObject>/<budgetName>"` on the assignment, and only for a cap (Core refuses it on a budget's assignment).
- **Fixed after create.** Kind, Attached to, and — for an attached cap — the cost object are read-only on an existing
  assignment. `attachedTo` is carried through every save unchanged, so an unrelated edit never turns an attached cap into
  a standalone ceiling.
- **Bulk delete removes caps before their budgets**, because Core refuses (409) to delete a budget that still has
  attached caps.
- **Copy for caps**: a hint that a cap only limits and pays nothing (a cost object with a cap and no budget still has
  no payer), and that "Everyone signed in" on a cap also counts API-key calls.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-policy-assignments`: the stored pair may be a cap policy without priority; Kind offers Cap; the create
  modal and detail view gain Attached to; Kind, Attached to and an attached cap's cost object are read-only after
  create; bulk delete orders caps before budgets.

## Non-goals

- **Self-applying caps** (a cap policy that pins its own subject, with or without a cost object, including the
  company-wide cap). They have no assignment record, so they do not fit the Policy Assignment entity or its list. They
  stay Core-API-only.
- **Caps on keys, token and request caps, reporting caps** in `GET /v1/user/limits`, and the discovery endpoint — Core
  leaves them out too (#2369, #2370).
- **Changing `attachedTo` or Kind on an existing assignment.** Core allows the former; the console does not, because
  re-attaching restarts the count and equals a new cap.
- **Telling a budget from a cap in the list.** The list stays metadata-only (no per-row content read), so it has no
  Kind column.
- **Client-side re-implementation of Core's rules** (reserved cost object name `caps`, host checks, cap/budget
  coexistence): Core's 409/422 messages are shown unchanged, as for every other write.

## Impact

- Code: `models/dial/policy.ts` (`PolicyKind.CAP`, `DialPolicyAssignment.attachedTo`, the doc comment saying Core
  rejects `attachedTo`); `components/Assets/Platform/PolicyAssignments/` (`constants.ts` `KIND_OPTIONS`, `models.ts`,
  `CreatePolicyAssignmentModal.tsx`, `TabsContent.tsx`, `View.tsx`, a new attached-to control and host hook);
  `utils/policies/pair.ts`; `server/policies/assignment-pair.ts` (priority skip, bulk-delete order);
  `app/[lang]/platform-policy-assignments/actions.ts` (list a cost object's budgets); i18n keys in
  `constants/i18n.ts` and `locales/en.ts`.
- Shared surfaces: `PolicyDraft`, `PolicyFields`, `toPolicyPayload` and `fromPair` are also used by the key-owned
  budget policy (`platform-keys`). Keys stay budgets, so their payloads must not change.
- Deployment: Core versions before #2423 cannot read `kind: "cap"`. Caps should be created only against a Core that
  supports them; Core's own error is shown otherwise.
