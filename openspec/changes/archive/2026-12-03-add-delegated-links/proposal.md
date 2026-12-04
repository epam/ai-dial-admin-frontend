# Proposal

## Why

DIAL Core (epam/ai-dial-core#2421) added **delegated links**: a platform-bucket application or a router lists, in
its `resource_dependencies`, the deployments it may reach whatever the caller's own rights on them, so an operator
can offer one application or routed name and keep the models behind it closed. Core accepts a link only on a
platform-bucket application or a router, and answers `400` for one on any other application. The Admin UI has no
control for it: the `Resource Dependencies` tab (added by #5313) exists only on public-bucket applications, where a
link is never valid, and routers have no dependency surface at all. Today an operator can set a link only by editing
Core's file config, the JSON editor or the API.

## What Changes

- Add `delegate?: boolean` to the `ResourceDependency` model and `resourceDependencies?` to the router resource.
- **Platform applications** gain the `Resource Dependencies` tab. A switcher at the top of the tab separates
  **Requests** (the existing grid, modal and Admin consent block, unchanged) from **Delegated links** (a new grid and
  modal, with no consent block). Public applications keep the tab exactly as it is: no switcher, no links.
- **Routers** gain a `Resource Dependencies` tab that holds delegated links only (Core rejects any other entry on a
  router): no switcher, no consent block.
- A delegated link is edited with a link ID and a **target picker**: a deployment type (Model, Application, Router,
  Alias) and a name chosen from the existing entities, shown by short name. The saved `target.url` is Core's full
  form (`<type>/platform/<name>`, or `aliases/public/<name>` for a stored alias), because Core matches the full URL
  and rejects any other spelling. Access is fixed to read and there is no `required` switch.
- Client-side validation mirrors Core's link rules (one deployment, read-only, no `required`, unique `link_id`,
  at most 100 entries counted together with the requests); Core stays authoritative.
- **Admin consent ignores links.** Core's consent record covers requests only, so the saved declaration, the dirty
  check, the stale note and the `Approved resources` list are computed from the requests alone; adding or removing a
  link never changes the consent state.
- Entries are never rewritten behind the user's back: editing a request keeps its siblings, and a link that the
  UI cannot resolve (a target missing from the lists, or created in the JSON editor) is shown with its raw URL and is
  saved back unchanged.
- The "Platform application shows neither tab" scenario is replaced.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-resource-dependencies`: the tab now also appears on platform-bucket applications with a
  Requests / Delegated links switcher; new requirements for the delegated-link grid, modal and target picker, link
  validation, the persistence shape of a link, and consent being computed from requests only. The tab-visibility
  requirement is renamed and its platform scenario replaced.
- `platform-routers`: the router detail view gains the `Resource Dependencies` tab (delegated links only), and the
  tab-set requirement changes accordingly.

## Impact

- Code: `utils/tabs/utils.ts` (tab wiring), `Assets/Platform/Applications/View.tsx`,
  `Assets/Platform/Routers/{View,TabsContent}.tsx`, `Assets/Entities/Apps/ResourceDependencies/*` (switcher, links
  grid and modal, consent inputs filtered to requests, shared `update-dependencies` helpers), the platform router and
  platform application page loaders (target option lists), `models/dial/{resource-dependency,resource}.ts`,
  `constants/i18n.ts`, `locales/en.ts`.
- Reuses the entity pickers already used by the alias target field (`SelectEntitiesPopup`, `EntitySelectType`).
- Core API: no new endpoint. Links travel in the existing application and router writes; the consent endpoints are
  unchanged. A Core older than #2421 cannot load a config that declares links (see design).
- Specs and docs: the two specs above; `docs/` pages that describe the tab, if any.

## Non-goals

- No links on public-bucket applications, toolsets or the admin-backend Applications view.
- No `required`, `write` access or folder/path targets on a link (Core refuses them).
- No consent for links (Core needs none) and no change to the consent endpoints.
- No check that a target exists: Core does not make one either, and the JSON editor stays the way to write a target
  the lists do not offer.
- No Core-version gating of the feature (see design, open questions).
