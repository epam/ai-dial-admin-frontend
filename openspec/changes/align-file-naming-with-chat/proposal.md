# Proposal

## Why

Files uploaded through Admin can contain characters that the file manager subsequently treats as invalid, leaving them greyed out with only Delete available. Chat avoids creating such files by sanitizing upload names before it checks for conflicts; Admin should follow the same naming behavior.

## What Changes

- Align plain-file upload naming with Chat's file-manager sanitization, including its forbidden-character rule, trailing-character handling, and UTF-8 byte limit.
- Check conflicts against the sanitized destination name and ensure that name is the one sent to Core.
- Align Files folder naming with Chat's file-manager validation while retaining Core's security and storage constraints.
- Sanitize ZIP entry paths using the same naming policy, detecting destination collisions before writing; this deliberately differs from Chat's current ZIP behavior.
- Allow normal operations on existing files with names accepted by Core, even when those names are disallowed for new files.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `files-core-api`: Define Chat-aligned naming for file imports and Files folder operations.

## Impact

- Admin's shared `FileManager`, Files list and import pipeline; naming must be scoped to Files so other asset types retain their rules.
- DIAL Core remains the storage API; Chat is the reference for plain-upload and folder naming, not a new runtime dependency. ZIP entry sanitization is an intentional Admin-specific safeguard.
- Upload destination names may change from their local filenames, so conflict detection, import results and notifications must use the same final name.

## Non-goals

- Changing Core, Chat, or the shared UI-kit packages.
- Renaming or deleting existing stored files automatically.
- Relaxing archive traversal defenses or changing unrelated asset naming rules.
