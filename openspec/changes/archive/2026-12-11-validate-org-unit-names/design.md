# Design

## Context

See proposal.md for the mismatch. Admin already has two name rules that do not fit a unit: entity names forbid
only `% / \ ;` (`FORBIDDEN_NAME_SYMBOLS`, `utils/validation/name-error.ts`), and folder names forbid
`: ; , = / { } % & \ "` (`CREATE_FOLDER_FORBIDDEN_CHARS` in `Common/FileManager/constants.ts`, used by
`getErrorForFolderName`). A unit is a folder in Core, so the folder set is the right base. Chat's rule for names
it writes adds tab, null and bidi characters and a 255-byte cap; Core adds the leading/trailing dot and reserved
names. `NewUnitModal` currently runs none of them.

## Goals / Non-Goals

**Goals:**
- One pure, tested rule for a new unit name that is at least as strict as Core and as chat's file endpoints.
- Immediate, specific feedback in the dialog.

**Non-Goals:**
- Sharing the rule with other name fields. Units are the only place a name must satisfy both Core and chat.

## Decisions

- **A new pure helper in `utils/org-units/` (e.g. `unit-name.ts`) returning an error kind, not a message.** It
  takes the raw string and returns `null` or an enum member (`FORBIDDEN_CHARS` with the characters found, `DOT`,
  `RESERVED`, `TOO_LONG`). The modal maps the kind to an i18n string. Keeps the rule testable without i18n
  (`utils.md`) and keeps the enum-over-union rule.
- **Constants in `utils/org-units/constants.ts`** (create it; the folder has none): the forbidden-character regex,
  the reserved-name set and the byte limit. Reuse `CREATE_FOLDER_FORBIDDEN_CHARS` rather than redefine the base
  set, and extend it with control and bidi characters in a second regex. Alternative: put the unit rule next to
  `getErrorForFolderName`. Rejected: that file returns localized text for several callers, and a unit rule would
  grow its parameter list.
- **The byte cap uses `TextEncoder`**, matching the chat backend's `Buffer.byteLength`. `MAX_NAME_SYMBOLS` counts
  characters, so it is not reused.
- **The reserved set lives in admin as a constant** (`roles`, `role-assignments`, `rate`), compared lower-cased,
  mirroring Core's `RESERVED_NAMES`. If Core adds a name, its 400 still shows, so a stale list only loses the
  early message.
- **Trim first, then validate**, the same value `onSubmit` already sends, so what is checked is what is sent.
- **Error shown only for a non-empty name.** Empty keeps confirm disabled without an error, as today.
- **Core errors stay.** The existing `nameError` state from the server answer wins over the client error until the
  user edits the field, then client validation takes over again.
- **Accessibility:** the error goes through the `Input`'s own `error`/`invalid` props, which already wire
  `aria-describedby` (`a11y.md`); no custom live region.

## Risks / Trade-offs

- [Admin's list drifts from chat's] → The helper's header comment names chat's `dial-entity-name.validator.ts` and
  `IsValidFilePath` as the sources; the unit test pins the character set so a change is a deliberate edit.
- [Stricter than Core could block a name an operator relied on] → Intended; such a unit is exactly what chat
  cannot publish into. Existing units are untouched.
- [Over-blocking: `%`, `\`, `,` are not rejected by Core and not by chat's catalog endpoints] → Kept, because the
  file endpoints and the chat rename input reject them, and a unit name is a path segment for both.
