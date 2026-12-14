# Proposal

## Why

Operators can move items between folders, but cannot copy them to another folder while keeping the originals. A matching action avoids recreating or exporting and importing resources manually.

## What Changes

- Add Copy to beside Move to for movable items and folders, including bulk selections.
- Reuse the existing destination panel and folder tree, with copy-specific text and destination validation.
- Preserve the source and request a copy under the same name, with overwrite enabled under Core's copy semantics.
- Surface success and failure and refresh the destination listing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `folder-destination-picker`: Add the Copy to action, destination selection, and copy-specific constraints and outcomes.

## Impact

- Shared file-manager action configuration and `MoveDestinationPanel`, plus asset and file list handlers.
- Core resource copy API and its existing authorization, field, and overwrite semantics.
- Existing Move to, folder form pickers, permissions, and read-only behavior must remain intact.

## Non-goals

- Changing Move to or the existing Duplicate form's behavior.
- Adding Copy to to views or items that do not currently offer Move to.
- Changing Core or the file-manager library.
