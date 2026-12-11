# Proposal

## Why

The New unit dialog sends any non-empty name to Core, and Core accepts `& : ; , = % \` in a unit name (it
rejects only control characters, `/ { } "`, a leading `.`, a trailing space or `.`, and reserved names). The
chat application is stricter: its file endpoints refuse `: ; , = { } & \ "` anywhere in a path, and its own
rule for names it writes also refuses `/ % ` and tab, null and bidi characters. A unit named `R&D` is created
without complaint, and then publishing content into it from chat is refused. The admin console is the only
place units are created, so it must not create a name the rest of the product cannot use.

## What Changes

- The New unit dialog validates the unit name on the client before submit and shows the reason next to the name
  field; confirm stays disabled while the name is invalid.
- The rule is the union of Core's unit-name rule and chat's rule for names it writes:
  - none of `: ; , = / \ { } % & "`, a control character (including tab and null) or a bidi-override character;
  - not starting with `.`, not ending with `.` (surrounding whitespace is already trimmed before sending);
  - not `roles`, `role-assignments` or `rate` in any case;
  - at most 255 UTF-8 bytes.
- The error text names the offending characters, so the user can fix the name without a round trip.
- Core's own 400/409 answers keep showing next to the name field as today; the client check only runs first.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `org-units-folders-storage`: the **New unit** requirement gains client-side name validation and its error
  messages.

## Impact

- `components/FoldersStorage/Modals/NewUnitModal.tsx` (validation wiring and error display).
- A new pure helper beside `utils/org-units/` for the name rule, plus a constant for the forbidden set, following
  the folder-name rule in `components/Common/FileManager/constants.ts` (`CREATE_FOLDER_FORBIDDEN_CHARS`).
- New i18n keys under `FoldersI18nKey` and `locales/en.ts`.
- No server action or Core API change. Rename is unaffected: it edits only `displayName`, never the folder name.

## Non-goals

- Changing Core or chat validation, or relaxing chat's `IsValidFilePath`.
- Renaming or flagging units that already exist with a now-invalid name (an unit's folder name cannot change);
  this change only stops new ones.
- Validating the display name beyond what it has today.
