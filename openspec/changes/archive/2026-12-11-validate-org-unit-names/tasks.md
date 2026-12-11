# Tasks

## 1. Unit name rule

- [x] 1.1 Add `utils/org-units/constants.ts` (forbidden-character regex extending `CREATE_FOLDER_FORBIDDEN_CHARS`
  with control and bidi characters, reserved names, 255-byte limit) and `utils/org-units/unit-name.ts` with a pure
  `getUnitNameError(name)` returning an enum kind plus the offending characters. Verify with
  `utils/org-units/tests/unit-name.spec.ts` covering each forbidden character, tab/null/bidi, leading and trailing
  `.`, reserved names in mixed case, 255 vs 256 bytes with a multi-byte character, trimming, and the empty string.

## 2. Dialog wiring

- [x] 2.1 Add the `FoldersI18nKey` entries and `locales/en.ts` texts (forbidden characters with `{list}`, leading or
  trailing dot, reserved name, too long). Verify `npm run typecheck` and the locale spec pass.
- [x] 2.2 Use the rule in `NewUnitModal`: show the client error on the name `Input` once a name is typed, add it to
  `isSubmitDisabled`, let a Core error win until the next edit. Verify with updated cases in
  `components/FoldersStorage/tests/UnitModals.spec.tsx`: `R&D` shows the error and does not call `createOrgUnit`,
  `  US Risk  ` sends `US Risk`, an empty name shows no error, and a 409 still shows the existing message.
- [x] 2.3 Update any doc under `docs/` that describes unit creation or its name rules. Verify with
  `grep -ril "new unit" docs` returning no file that still states the old behavior.

## 3. Quality checks

- [x] 3.1 Run lint, format, `npm run typecheck`, `npm run typecheck:specs` and the affected specs
  (`npx vitest run` from `apps/ai-dial-admin`); all pass with zero type errors.
