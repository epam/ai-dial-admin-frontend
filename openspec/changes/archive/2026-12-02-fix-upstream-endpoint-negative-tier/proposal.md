# Proposal

## Why

Issue #5747: the upstream endpoint editor accepts a negative `tier` (e.g. `-1234`), saves it with a success toast, and
persists it. `tier` is a routing priority rank, so a negative value is meaningless input.

## What Changes

- The `Tier` input of an upstream endpoint SHALL have a minimum of `0`, so the field itself blocks negative input.
  No validation error message and no new validation field: the control simply does not accept a negative value.
- The rule lives in the shared `UpstreamEndpoints/Endpoint` component, so every surface embedding it gets it.

## Capabilities

### New Capabilities
- `upstream-endpoints`: field-level rules of the shared upstream endpoint editor, starting with the `Tier` minimum.

### Modified Capabilities
<!-- None. -->

## Impact

- `apps/ai-dial-admin/src/components/UpstreamEndpoints/Endpoint/Endpoint.tsx`: one prop on the `Tier` `NumberInput`.
- Shared by `Entities > Models`, `Entities > Routes`, `Assets > Models`, `Assets > Routes` and the interface endpoint
  row. No API, i18n or dependency change; Core's own validation stays the authority.

## Non-goals

- A validation error message or a save-blocking validation field. The agreed scope is to block negative input only.
- `Weight`, an upper bound, or integer-only enforcement.
- Rejecting a negative value pasted or set programmatically; `min` guards typing and the native stepper.
