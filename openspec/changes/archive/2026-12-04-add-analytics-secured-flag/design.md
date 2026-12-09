# Design

## Context

See `proposal.md` for motivation. The six target Properties components already take `asset` + `onChange` and hold
switches of the same kind (`Assets/Entities/Toolsets/View/Properties.tsx` renders `forward_per_request_key` with a
ui-kit `Switch`). Two facts shape the approach:

- **Wire casing differs by entity.** Applications and toolsets are snake_case user-bucket resources
  (`analytics_secured`); models, interceptors, routers and aliases are camelCase (`analyticsSecured`). Core accepts
  both spellings on read, but writes what the entity's resource type already uses.
- **The dirty check ignores `undefined`.** `isEqualSkippingUndefined` is what each View compares the draft to the
  original with, so writing `undefined` for "off" leaves an untouched, unset resource clean and removes the field
  from the payload on save.

The Applications and Toolsets Properties components are shared by the Public and Platform buckets and by the
publication review form (`isPublication`), which is where the switch must not appear.

## Goals / Non-Goals

**Goals:**
- One shared field used by all six Properties tabs, so label, tooltip and a11y exist once.
- No change to save/discard flow, server actions or Core clients.

**Non-Goals:**
- A typed `analytics` section or any grouping of the flag with other fields.
- Version negotiation with Core.
- Reading the flag from anywhere but the app context's feature flags.

## Decisions

**D1. One shared field, `EntityMainProperties/AnalyticsSecured/AnalyticsSecuredField`.**
It takes `isOn`, `hintKey`, `onChange(isOn)` and `disabled`; it knows nothing about the entity. Each Properties maps it to its
own field (`analyticsSecured` or `analytics_secured`) inline — the same shape as the existing switch rows. This keeps
the casing decision at the call site, where the type is known, and avoids a generic that takes a field name.
*Alternative:* a generic `<T>` field like `ForwardAuthTokenField` that reads `entity.analyticsSecured`. Rejected: it
would need a key parameter for the snake_case pair, and the flag needs no dialog state that justifies owning the
entity.

**D2. A `Switch` whose label carries the hint as the kit's `caption`.**
The kit `Label` renders `caption` as an info button beside the label text (a sibling of the `<label>`, so it keeps
its own accessible name and does not toggle the switch). The `Switch` passes `labelProps` through, so the field is
`labelProps={{ label, caption }}` with no extra markup. A hand-rolled `Tooltip` around a bare `IconInfoCircle`
(as in `InterfacesField`) is not used: it is not focusable.
The hint text comes from `AnalyticsSecuredI18nKey`, one hint per entity where the wording differs (alias: "a direct
call to the target keeps its bodies"; interceptor: "every deployment it fronts"), plus a shared label key.

**D3. "Off" is `undefined`, not `false`.**
Core omits a `false` value, an older Core rejects the field even as `false` on a config-file entity, and a stored
resource leaves it out. The `onChange` handler therefore writes `isOn ? true : undefined`. The unset and the
off-after-on states are the same payload, which is what the "unset field does not make the view dirty" and "turning
off removes the field" scenarios require.

**D4. Hidden on `isPublication`, not on `isPlatformBucketPath`.**
Public and Platform both show it. The publication form already branches on `isPublication` for other fields
(`Id`, header); the switch joins those branches.

**D5. Gated on analytics, in the shared field.** `AnalyticsSecuredField` reads `featureFlags.analyticsEnabled` from
`useAppContext()` and renders nothing when it is off, so the six Properties tabs carry no condition of their own.
The field is not controlled by it, so a stored `analyticsSecured` is neither cleared nor rewritten while hidden: the
draft keeps whatever the resource had. Not gated on Core version. Read-only: `useIsReadOnlyAdmin()` disables it,
like the neighbouring controls.
*Alternative:* gate at each call site. Rejected: six copies of the same condition.

**D6. Models.** Add `analyticsSecured?: boolean` to the platform model, interceptor and router resource types and
to `DialAliasResource` (a closed list); add `analytics_secured?: boolean` to the application and toolset resource
types. Nothing on the server side changes: server actions pass the resource body through, and a test pins that the
field survives. Create flows are not touched: a new resource starts unset, as Core starts it.

## Risks / Trade-offs

- [An older Core cannot read an application or toolset stored with the flag, or accepts it nowhere] → Documented in
  the proposal; operators upgrade Core replicas first. The console does not detect the version.
- [Core's rule has gaps (earlier sibling calls, untraced requests), and the tooltip is short] → The tooltip states
  only the guaranteed behaviour and the reach down and up; the gaps stay in Core's `analytics.md`.
- [Applications/Toolsets Properties are shared with publications] → A spec scenario per component pins that the
  publication form omits the switch.
- [`onChange` writing `undefined` relies on how each save path serializes the body] → The round-trip test per
  entity asserts the field is absent from the saved payload, not just from the draft.
