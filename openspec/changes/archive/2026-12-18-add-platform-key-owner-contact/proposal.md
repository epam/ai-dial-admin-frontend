# Proposal

## Why

Core now supports a contact for an API key independently of the project used for cost attribution. The Catalog Keys UI cannot enter or display that contact, leaving administrators who use the Core-backed workflow without an equivalent to the legacy contact field.

## What Changes

- Offer an optional owner contact when creating a platform key and in its Properties tab.
- Preserve the contact across reads, edits, secret rotation, duplication, and JSON editing; clearing the field removes the contact on the next save.
- Keep the contact informational and free-form; it is neither an authenticated identity nor a cost-attribution field.
- Require a Core version with `Key.owner` support to use the field, and preserve existing key workflows when no contact is supplied.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-keys`: create, view, edit, clear, and retain a platform key's optional owner contact.

## Impact

- The `DialKeyResource` type, Catalog Keys create and Properties components, translations, and associated tests change. Existing key actions and merge logic already pass through ordinary fields and require regression coverage.
- The Core Configuration API key resource at `/v1/keys/platform/{name}` gains `owner` in Core PR #2534. Older Core versions reject this unknown field.
- Duplicate and rotate flows must retain the contact without exposing the secret. No shared legacy-key behavior changes.

## Non-goals

- Importing or mapping existing legacy `projectContactPoint` data, adding an owner list column or filtering, contact discovery or notifications, and changes to authorization, costs, or Core itself.
- Automatic Core-version detection or compatibility fallback for writes with an owner.
