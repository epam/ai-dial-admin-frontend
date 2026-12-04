# Tasks

Each group is one reviewable PR and lands its own tests (rules: `.claude/rules/testing.md`). No browser-verification task, by the
user's decision; the scenarios are covered by the unit and component specs below.

## 1. Model and link helpers

- [x] 1.1 Add `delegate?: boolean` to `ResourceDependency` in `apps/ai-dial-admin/src/models/dial/resource-dependency.ts` and
  `resourceDependencies?: ResourceDependency[]` to `DialRouterResource` in `models/dial/resource.ts`; `npm run typecheck` and
  `npm run typecheck:specs` stay at zero.
- [x] 1.2 Add `utils/link-url.ts` under `components/Assets/Entities/Apps/ResourceDependencies/` with `toLinkUrl(type, name, isPublic)` and
  `parseLinkUrl(url)` (platform forms, `aliases/public/<name>`, percent-encoding, `undefined` for any other form) and a
  `LinkTargetType` enum; `utils/tests/link-url.spec.ts` covers each form, encoding round-trip and unresolvable URLs.
- [x] 1.3 Add `utils/split-dependencies.ts` (`getRequests`, `getLinks`, `mergeRequests`, `mergeLinks`) preserving the other kind, per-kind
  order and entries as read, including a `delegate` the UI does not model; `utils/tests/split-dependencies.spec.ts` covers ordering,
  empty results and preservation.
- [x] 1.4 Add `utils/validate-link.ts` (`validateLink` for link ID uniqueness across all entries and a required target; the 100-entry limit
  helper counting the whole array) and the link constants in `constants.ts`; `utils/tests/validate-link.spec.ts` covers duplicate across
  kinds, blank ID, missing target and the limit boundary.

## 2. Consent from requests only

- [x] 2.1 Feed `useAdminConsent`, `AdminConsent` and `isDeclarationDirty` in `ResourceDependencies.tsx` with `getRequests(...)` of the saved and
  draft arrays, so links never affect status, the dirty note, the stale note or `Approved resources`; extend `ResourceDependencies.spec.tsx`
  and `use-admin-consent.spec.ts` with the "links only", "link edit does not dirty consent" and "request edit still dirties consent" scenarios.
- [x] 2.2 Make the requests grid, add/edit/duplicate/remove and `NEW_DEPENDENCY` flow operate on the request list and write back through
  `mergeRequests`; the existing public-tab specs pass unchanged and a new spec proves editing a request keeps the links.

## 3. Delegated links grid and modal

- [x] 3.1 Add the link target option plumbing: a `LinkTargetOptions` model, the option reads for models/applications/routers/aliases and stored
  aliases in the platform application page loader (and `OptionListUnavailable` warnings for an unreadable list); the loader spec asserts the
  options and the warning.
- [x] 3.2 Add `DelegatedLinksGrid` and `utils/link-columns.tsx` (`Link ID`, `Type`, `Target` with `EllipsisTooltip`, public-alias marker,
  raw-URL fallback, read-only without actions, empty state, decision-mode hint slot); `DelegatedLinksGrid.spec.tsx` covers short name,
  public alias, unresolvable URL, read-only and empty state.
- [x] 3.3 Add `DelegatedLinkModal` (link ID, type `Select`, name `Select` from `LinkTargetOptions`, no access/required, type change clears target,
  unavailable-options notice, raw URL kept when untouched) and the add/edit/duplicate/remove handlers writing through `mergeLinks`;
  `DelegatedLinkModal.spec.tsx` covers add, edit, type change, public alias, encoded name, duplicate ID and limit.
- [x] 3.3a Add i18n keys to `constants/i18n.ts` and `locales/en.ts` for every new string (switcher, columns, types, modal labels, errors,
  notices, hint); verified by `npm run typecheck` and the specs asserting keys.

## 4. Platform applications: switcher and tab

- [x] 4.1 Add the `mode` prop (`requests` | `both` | `links`) and the `Requests | Delegated links` switcher (kit segmented control,
  `aria-selected`, inactive section unmounted) to `ResourceDependencies`; `ResourceDependencies.spec.tsx` covers the three modes, default
  `Requests`, consent hidden under `Delegated links`, and one draft shared by both options.
- [x] 4.2 Apply `withResourceDependenciesTab` in `Assets/Platform/Applications/View.tsx`, render the tab for platform applications in `both`
  mode with read-only from `useEntityReadOnlyAt`, and keep public applications in `requests` mode; update `utils/tabs/utils.spec.ts`,
  `Platform/Applications/tests/View.spec.tsx` and `Applications/View/tests/TabsContent.spec.tsx`.
- [x] 4.3 Update `openspec/specs/application-resource-dependencies` and `platform-applications` wording that says the platform view has no
  `Resource Dependencies` tab, and any `docs/` page describing the tab (via the delta in this change at archive time); `npm run validate:agent-docs`
  and `openspec validate add-delegated-links --strict` pass.

## 5. Routers

- [x] 5.1 Narrow `ResourceDependencies` props to the dependency list plus `onChange(list | undefined)` so a router can use it, mapping
  `resource_dependencies` / `resourceDependencies` in each caller, and create the consent hook only in modes that show requests; the existing
  specs pass unchanged.
- [x] 5.2 Add the router `Resource Dependencies` tab to `Assets/Platform/Routers/View.tsx` and `TabsContent.tsx` (before `Catalog`, `links` mode,
  read-only for a `file` root router and read-only users), read the link target options in the router page loader, write
  `resourceDependencies` and omit an empty array, preserve non-link entries, and show the router-in-decision-mode hint and the header-steering
  caption; extend the router `View`/`TabsContent` specs and the page loader spec for the scenarios in `platform-routers`.

## 6. Final quality checks

- [x] 6.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs` and the full
  `npm run test` from the repo root, and `openspec validate add-delegated-links` (strict reports only the length of the existing "Router detail view tab set" requirement, which a MODIFIED block must keep whole); all pass.
