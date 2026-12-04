# Design

## Context

See proposal.md for motivation. Facts that shape the approach (Core PR #2421 and the code as of this change):

- Core's link is an ordinary `resource_dependencies` entry with `delegate: true`. Validation (`ResourceDependencyValidator`)
  accepts it only on a platform-bucket application or a router, requires `access == [READ]`, no `required`, a
  non-blank unique `link_id`, and a `target.url` of exactly three segments: `<models|applications|routers|aliases>/platform/<name>`
  or `aliases/public/<name>`. At request time `DeploymentGrants.linkGrant` compares the *decoded full URL* of the called
  deployment with each link's URL, so a short name can never match; the short name is a display concern only.
- Consent is computed by Core from `requestsOf(application)` (entries without `delegate`); links are outside it.
- The public view (`Assets/Entities/Apps/View.tsx`) is the only place `withResourceDependenciesTab` is applied. The platform
  view and the router view derive their tabs separately. A platform application resource is snake_case
  (`resource_dependencies`); a router is camelCase (`resourceDependencies`, Core also reads the snake_case alias), while the
  entries inside keep the snake_case fields (`link_id`).
- The existing `ResourceDependencies` component takes `selectedApplication` / `originalApplication` and runs consent through
  `useAdminConsent(appPath, originalApplication.resource_dependencies)`; `toDependency`/`toFormValues` rebuild a request from
  form values and would drop an unknown `delegate` flag.
- Entity option lists are read server-side by the page loaders with `readConfigEntities` (Core's API-written and
  config-file populations merged); stored aliases are listed by `getAliases`.

## Goals / Non-Goals

**Goals:**
- Links editable on platform applications and routers, separate from consent, saved through the existing entity writes.
- No regression for public applications and no accidental rewrite of entries the UI does not edit.

**Non-Goals:**
- A reusable "any dependency" abstraction or a rewrite of the requests UI; it is extended, not replaced.
- Changing the consent endpoints or the admin-backend Applications view.

## Decisions

**D1. Store the full URL, show the short name.** The picker emits `<type>/platform/<encoded name>` (or
`aliases/public/<name>`); the grid and picker display type + decoded name, the tooltip the full URL. A pure helper pair
`toLinkUrl(type, name, isPublic)` / `parseLinkUrl(url)` is the single place that knows the form. `parseLinkUrl` returns
`undefined` for anything not of link form and the row then shows the raw URL (keeps JSON-editor-written values
round-trippable). *Alternative:* store the short name — rejected, Core would reject it.

**D2. One tab, a `Requests | Delegated links` switcher only where both kinds are valid.** `ResourceDependencies` (applications) gains
`isLinksEnabled`, set by `TabsContent` from `isPlatformApplication`: the switcher (kit `SegmentedControl`, selection exposed by the control) and
the links section show only then. The body splits into two sections that own their state: `Requests` (the existing grid, modal and the only user of
`useAdminConsent`, so the consent hook exists only where requests are shown) and `DelegatedLinks` (grid + modal). The inactive section is unmounted,
not hidden. The selected kind is local view state, not part of the draft. A router needs no switcher or wrapper: its tab renders `DelegatedLinks`
directly. *Alternative:* two tabs — rejected by the user; the switcher keeps the tab strip stable.

**D3. Split by `delegate`, edit one array.** A small module `utils/split-dependencies.ts` exposes `getRequests(all)`,
`getLinks(all)` and `mergeRequests(all, nextRequests)` / `mergeLinks(all, nextLinks)`, which replace one kind and keep the other kind,
the order within each kind and entries as read. Grids, modals and the consent hook receive only their kind; everything is written back as
one array through the existing `onChangeApplication`. Existing helpers (`addDependency`, …) keep working on a kind-local list.
Index-based edit/remove callbacks are re-based on the kind-local list. *Alternative:* two arrays in state — rejected, Save/Discard and the JSON
editor operate on the entity.

**D4. Consent fed with requests only.** `useAdminConsent` and `AdminConsent` get `getRequests(...)` for the saved declaration,
for `isDeclarationDirty` and for the declared/approved list. No consent logic changes; only its input does. This makes
"links never affect consent" structural rather than a condition scattered in the derive function. `toDependency`/`toFormValues`
stay request-only and never see `delegate`.

**D5. Separate link modal and validation.** `DelegatedLinkModal` + `validate-link.ts` instead of branching `DependencyModal`:
the field sets differ (type + target picker, no access, no required), as do the rules. They share `validateLinkId`
(uniqueness is across *all* entries, as in Core) and the 100-entry limit helper, which counts the whole array. Constants for the
type roots and the limit live in the existing `constants.ts`, link-only ones next to them.

**D6. Target picker is a type `Select` plus a name `Select` over option lists, not the alias tree pickers.** The lists come from one server reader,
`readLinkTargetOptions`, used by the platform application and router page loaders (skipped for a read-only config-file view). The existing
`SelectEntitiesPopup` pickers browse folder trees and build prefixed references for public resources; a link target is a flat name
in the platform namespace (plus stored aliases). Option lists are Core's merged populations (API-written and config-file) per type, plus the stored aliases of the public bucket, passed down as one
`LinkTargetOptions` prop; a type that cannot be read is listed in `unavailable`, so the modal says so instead of presenting an empty list. *Alternative:*
reuse `SelectEntitiesPopup` — rejected: wrong namespace semantics, heavier, and the router page has no folder providers.

**D7. Router wiring.** `DialRouterResource` gains `resourceDependencies?: ResourceDependency[]`; a small router `ResourceDependencies` component
renders the trust caption and `DelegatedLinks` with the router's own field name, the decision-mode hint, and maps a change back to
`{ ...router, resourceDependencies }`. `Requests` and `DelegatedLinks` take the declaration (`ResourceDependency[]`) and an `onChange(list | undefined)`,
not an application, so each caller maps `resource_dependencies` (applications) or `resourceDependencies` (routers). An empty list is written as
`undefined` (`mergeLinks` returns `undefined` when nothing is left), matching Core's `NON_EMPTY`. The router tab sits before `Catalog`.

**D8. Read-only follows the entity.** Config-file entities and read-only admins already flow through `useEntityReadOnlyAt`; the
grids receive `isReadonly` (the requests columns already support it) and the modal triggers are hidden. The decision-mode router hint is
a static caption on a link row whose type is Router.

## Risks / Trade-offs

- [A Core older than #2421 cannot load a config that declares links, and rejects `delegate` on writes] → Document in the tab's help text and
  the spec; no version gating (no existing mechanism to read Core's version for feature gating was found — see open questions).
- [Option lists omit a deployment, or list a name Core does not serve] → Core does not check existence either; unresolved URLs stay
  visible and untouched, the JSON editor remains available.
- [Header-steered routers can reach every linked deployment] → one caption in the router tab pointing at the risk, text from Core's docs.
- [Refactoring `ResourceDependencies` props touches the public view] → mode `requests` keeps today's render path; the existing specs
  for the public tab must pass unchanged, which is the regression gate.
- [Index-based callbacks after the split] → helpers are unit-tested for ordering and for preserving the other kind.

## Open Questions

- Does the UI have, or want, a way to know the connected Core's version so the tab can be hidden before #2421 is deployed? Deferred:
  the feature only matters once an operator upgrades Core, and Core's own `400` is surfaced on save.
- Exact copy of the router caption and the decision-mode hint (wording only; i18n keys are added either way).
