# Proposal

## Why

Issue #5748 (P2): a platform role whose ID contains a colon (e.g. `team:admin`) cannot be opened. `/platform-roles/{name}`
returns 404, while a colon-free role loads. `platform-models/[id]/page.tsx` decodes its route param before the read;
the role page does not.

## What Changes

- The role detail page decodes its route segment with `decodeURIComponent` before reading, exactly as
  `platform-models/[id]/page.tsx` does, and uses the decoded name for the platform read and the config-file read alike.
- The old comment claiming Next already decoded the segment is removed.
- The detail-page spec passes an encoded `params.id` and asserts the decoded name reaches the reads, with a colon case.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `platform-roles`: adds a requirement that a role name containing reserved URL characters, a colon included, resolves
  on the detail route.

## Impact

- `apps/ai-dial-admin/src/app/[lang]/platform-roles/[id]/page.tsx` (one line) and its detail-page spec.
- Only the role page changes; shared path helpers are untouched.

## Non-goals

- **The Duplicate action.** It needs the same asset read this change repairs, so it is expected to recover by itself.
  Re-check after this lands; file separately if it persists.
- Guarding `decodeURIComponent` against a malformed sequence. This mirrors the models page, which does not guard it
  either; a role named with a literal `%` that is not valid percent-encoding would throw. Left as is on purpose.
- The legacy `Entities > Roles` (`/roles`) route and Core's name rules.
