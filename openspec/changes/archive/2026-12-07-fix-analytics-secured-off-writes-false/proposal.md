# Proposal

## Why

Issue #5785: the Analytics secured switch cannot be turned off for Public applications and toolsets — it stays on
after Save and after a reload. The archived change `add-analytics-secured-flag` made "off" remove the field from the
saved resource, on the assumption that Core treats an absent field as `false`. For a PUT to the `public` bucket Core
does the opposite: `AdminManagedFieldsWriteMode.of` honours `analyticsSecured` / `analytics_secured` only when the
body contains the field, and an omitted field keeps the stored value (so a read-modify-write client can never wipe an
admin-managed flag). Only an explicit `false` clears it. Platform entities passed because their writes replace the
whole resource, which is why the bug showed up on Public ones only.

Issue #5784 (aliases not saved) is a Core gap, fixed by epam/ai-dial-core#2453, and needs nothing here.

## What Changes

- Turning the Analytics secured switch **off** writes `analyticsSecured: false` (`analytics_secured: false` on
  applications and toolsets) instead of removing the field, on all six entities: Platform Models, Interceptors and
  Routers, Applications, Toolsets and Aliases.
- Turning it **on** is unchanged (`true`). A resource whose switch is never touched still sends nothing, so an
  unset resource is not made dirty and an older Core never sees the field.
- Reword the "turning the switch off removes the field" scenario of the six capabilities: the write carries `false`, and the reloaded resource has no field (Core stores nothing for `false`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-models`: turning the switch off writes `analyticsSecured: false`.
- `platform-interceptors`: turning the switch off writes `analyticsSecured: false`.
- `platform-routers`: turning the switch off writes `analyticsSecured: false`.
- `platform-applications`: turning the switch off writes `analytics_secured: false`.
- `platform-toolsets`: turning the switch off writes `analytics_secured: false`.
- `aliases`: turning the switch off writes `analyticsSecured: false`.

## Impact

- The `onChange` handler of `AnalyticsSecuredField` in the six Properties components:
  `Assets/Platform/{Models,Interceptors,Routers}/Properties.tsx`, `Assets/Entities/{Apps,Toolsets/View,Aliases/View}/Properties.tsx`.
- Their specs, and the field spec (an untouched field sends nothing).
- Compatibility: a stored resource leaves out a `false` value, so saved payloads read back unset. Core accepts an
  explicit `false` on every resource write. Aliases need a Core with #2453 for any value of the field.
- On then off, on a resource that had no field, leaves the draft `false` against an unset original, so Save is enabled
  with nothing really changed; harmless.

## Non-goals

- Changing when the switch is shown (analytics gate), its hint texts, or the publication form.
- Detecting the Core version, or any alias-specific handling for #2453.
- Tracking the original value to avoid the on-then-off dirty state.
