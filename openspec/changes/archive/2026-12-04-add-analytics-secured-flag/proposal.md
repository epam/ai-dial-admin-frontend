# Proposal

## Why

DIAL Core (epam/ai-dial-core#2430) added `analyticsSecured` (alias `analytics_secured`) to every deployment type.
When it is set, the analytics log still records the call, the user, the tokens and the cost, but writes the row
without `request.body`, `response.body` and the assembled streamed response — for the deployment's own calls, for
the calls below it, and for callers above it in the same trace. Until now only a `secured` API key
(and, via `analytics.securedSubject`, a set of JWT users) could keep bodies out of the log; an admin cannot protect
a *deployment* whoever calls it, except by editing Core's file config or calling the API. On a custom application
or toolset Core lets only an admin set the flag, which is exactly the audience of this console.

## What Changes

- Add an **Analytics secured** switch (`analyticsSecured`) to the Properties tab of the deployment-like assets the
  console manages as **Platform** and **Public** resources:
  - Platform > Models, Interceptors, Routers
  - Applications and Toolsets, in both the Platform and Public buckets (one shared Properties component each)
  - Aliases, in both the Platform and Public buckets
- The switch is shown **only when analytics is enabled** (`featureFlags.analyticsEnabled`), like the other Analytics
  controls: without analytics there is no log for the flag to act on from this console's point of view. When it is
  off the control is not rendered, and a stored value stays untouched on save.
- Off is the default. A resource that does not carry the field shows the switch off and is not made dirty by it;
  turning it off again removes the field from the saved resource (Core omits a `false` value, and an older Core
  refuses the field even as `false` on a config-file entity), instead of writing `false`.
- An **info icon** sits next to the label, with a short description in its tooltip: the analytics log keeps the
  call, user, tokens and cost but not the request and response bodies, and the rule also reaches the calls below and
  the callers above the deployment. It uses the kit label's `caption` info button (a focusable button
  whose accessible name is the hint), not a bare icon or a caption line.
- Read-only admins see the switch disabled. Config-file and other read-only entity views keep their existing
  read-only behaviour.
- The Properties tab used inside the **publication** review form does not show it: a publication request carries
  content, not admin-managed fields, and Core starts a published copy without the flag. (Setting it on the `public`
  copy afterwards is the supported way to hide a published agent, and is what this change enables.)
- Field names follow each entity's wire casing: camelCase `analyticsSecured` on models, interceptors, routers and
  aliases; snake_case `analytics_secured` on applications and toolsets (the snake_case user-bucket resources).
- Extend the local models (`DialAliasResource` is a closed list — Core refuses fields outside it on a write — plus
  the model, interceptor, router, application and toolset resource types); the typescript SDK does not model the
  field.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-models`: Properties tab gains the Analytics secured switch.
- `platform-interceptors`: Properties tab gains the Analytics secured switch.
- `platform-routers`: Properties tab gains the Analytics secured switch.
- `platform-applications`: Application asset Properties (Platform and Public) gain the switch; not shown in the
  publication form.
- `platform-toolsets`: Toolset asset Properties (Platform and Public) gain the switch; not shown in the publication
  form.
- `aliases`: Properties tab gains the switch for Platform and Public aliases.

## Impact

- Components: `Assets/Platform/Models/Properties.tsx`, `Assets/Platform/Interceptors/Properties.tsx`,
  `Assets/Platform/Routers/Properties.tsx`, `Assets/Entities/Apps/Properties.tsx` (rendered by
  `Applications/View/TabsContent.tsx` for Public and Platform applications),
  `Assets/Entities/Toolsets/View/Properties.tsx`, `Assets/Entities/Aliases/View/Properties.tsx`; one shared
  presentational field (a `Switch` plus caption) next to the other `EntityMainProperties` fields.
- Models: `models/dial/resource.ts` (platform model, interceptor and router resources; application and toolset
  resources), `models/dial/alias.ts`.
- `constants/i18n.ts`, `locales/en.ts` — a new `AnalyticsSecured` namespace: the label and one hint per entity.
- Create flows are unchanged: a new resource starts without the flag, as Core does.
- The "old" entity views (`ModelView`, `Applications/View/Properties`, `Interceptors/View`, `Toolsets/Properties` —
  config-file / admin-backend entities) are untouched.
- Server actions and `src/server/core/*` already pass the resource body through; a test pins that the field
  round-trips. No new endpoint, env variable or dependency.
- **Compatibility:** an older Core cannot read a stored application or toolset that has the flag, and rejects it
  in the config file. The console does not detect the Core version; operators upgrade every Core replica first.

## Non-goals

- Adding the flag to the "old" entity views (`/models`, `/applications`, `/interceptors`, `/toolsets`).
- Gating the control on the Core version, or showing it when analytics is disabled.
- A confirmation dialog (unlike `forwardAuthToken`): the flag only removes data from the log.
- Showing it in the publication review form, the create wizards, or as a grid column / filter.
- Surfacing which rows the rule does not reach (earlier sibling calls, untraced requests); the tooltip links to
  nothing and Core's `analytics.md` stays the reference.
- Changing the Analytics pages, the Secured subjects tab, or `analytics.securedSubject`.
