# Proposal

## Why

PR #5422 shipped Core's two records — `Policy` (what a budget covers and how much it allows) and
`PolicyAssignment` (who gets it, in which cost object) — as two separate admin surfaces. An admin who wants
"give team-a $200 a month on these models" must create a policy, then an assignment, and keep two records in
step. The product model is a single object, a **Policy Assignment**, so the console should present one entity and
manage the Core record pair underneath it.

Core's spending-limits M2 epic (#2361) is merged in the Core checkout this was designed against. It did not merge or
rename the two records, but it settled the rules that make a hidden 1:1 pair safe (see `design.md`).

## What Changes

- **BREAKING (UI):** remove `Policy` as a user-visible entity: the `Policies` menu item, `/platform-policies`
  routes, list, create modal, detail view, server actions, folder context and the `PolicySelector`. The
  `Policy Assignments` page stays and becomes the only entry point.
- A Policy Assignment is stored as a **pair** that always shares one name and one cost-object folder:
  `policies/platform/<costObject>/<name>` (budget: kind, quantity, limits, deployments) and
  `policy_assignments/platform/<costObject>/<name>` (subject, cost object, free-text fields). The UI never exposes
  the policy path, the `priority` or `per`.
- **Create modal** becomes a two-step flow:
  - step 1 — Name (was ID), Cost object, Quantity, Kind, Limit, Subject;
  - step 2 — Deployments.
- **Limit** control: rows of window select + amount input + read-only `$/<window>` suffix, "+ Add limit" until every
  available window is used, at least one row, remove on every row after the first.
- **Subject** component replaces the rule editor: "Everyone signed in" (default) or "Specified users" with a claim
  select (Email, Role, Custom claim), a comma-separated input, and removable tags under an "Added:" label.
- **Deployments** step: "All models" (default) with an info banner, or "Specific models" with a 475px multi-select
  grid (avatar + checkbox name cell renderer).
- **Details page** shows Cost object (changeable), Quantity, Limit, Kind, Subject, Deployments (avatar list + "+ Add
  models" popup with the same grid, Cancel/Save) and fixed Properties fields (Source, Ticket, Description, Expires at).
- Server actions write and read the pair as one unit, with rollback on a failed create and ordered delete.
- Add `docs/policy-assignment-core-gaps.html`: where the shipped UI deviates from the design because Core does not
  support it yet, and what Core would have to add.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-policy-assignments`: the entity becomes the combined budget + grant; create modal, details page, list,
  server actions change; the `POLICIES_ENABLED` flag is dropped and the menu item is hidden via `DISABLE_MENU_ITEMS`.
- `platform-policies`: every requirement is removed; the capability ceases to exist.

## Non-goals

- No migration of records created through PR #5422 or the Core API; none are expected.
- No caps (`kind: cap`), `attachedTo`, API-key budgets, packages (`@name`) or `per` shapes other than `["subject"]`.
- No weekly window, no token or request quantities, no free key-value properties — Core does not offer them
  (see `docs/policy-assignment-core-gaps.html`).
- No visible or editable `priority`.
- No editing of a policy that several assignments share; the UI only ever produces 1:1 pairs.

## Impact

- Code: `apps/ai-dial-admin/src/components/Assets/Platform/{Policies,PolicyAssignments,PolicySubjects}`,
  `src/app/[lang]/platform-policies/**` (removed), `src/app/[lang]/platform-policy-assignments/**`,
  `src/utils/policies/**`, `src/context/assets/{PoliciesFolderContext,PolicyAssignmentsFolderContext}`,
  menu configuration, create/delete/duplicate/import entity maps, `Grid/CellRenderers`, i18n keys, routes and
  breadcrumb constants.
- Shared: a new multi-select name cell renderer next to `RadioNameCellRenderer`; `MULTI_ROW_SELECTION` reused.
- Specs/docs: `platform-policies` and `platform-policy-assignments` specs, `.claude/reference/areas.md`.
- Backend: Core only (`/v1/policies/platform`, `/v1/policy_assignments/platform`); no admin-backend call.
