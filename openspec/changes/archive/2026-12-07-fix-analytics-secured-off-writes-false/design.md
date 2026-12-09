# Design

## Context

See `proposal.md`. The archived `add-analytics-secured-flag` (design D3) wrote `undefined` for "off" so that the
field left the payload. Core's resource-API PUT to `public` treats an omitted admin-managed field as "keep the stored
value" and only a present `false` as "clear" (`AdminManagedFieldsWriteMode.of`), so that decision cannot clear the
flag on Public applications and toolsets.

## Decisions

**D1. "Off" is `false`, on every entity.** The handler passes the switch value through: `analyticsSecured: isOn` (or
`analytics_secured: isOn`). One rule for all six, instead of `false` for Public application/toolset and removal
elsewhere: Platform entities and aliases replace the whole resource, accept `false`, and store nothing for it, so the
uniform rule costs nothing and cannot drift.
*Alternative:* write `false` only for the Public application and toolset. Rejected: the handler would need the bucket,
and two behaviours for one control.

**D2. An untouched control writes nothing.** The field calls `onChange` only on a user toggle, never on mount, so an
unset resource keeps the field absent, its view stays clean, and an older Core never receives the field.

**D3. Accepted side effect.** On then off, on a resource that had no field, leaves `false` against an unset original,
so Save enables with no real change. Avoiding it needs the original value in the Properties components, which the
Properties tabs do not carry; not worth it for a harmless extra save.

## Risks / Trade-offs

- [An older Core refuses the field even as `false` in a config file] → only resource writes carry it, and only after a
  user toggled the switch, which an older Core could not have shown as on.
- [Aliases need Core #2453 for any value] → out of scope here; without it the alias save fails as before.
