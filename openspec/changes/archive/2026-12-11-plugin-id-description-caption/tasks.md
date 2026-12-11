# Tasks

## 1. PluginId caption

- [x] 1.1 In `Assets/Platform/Plugins/CreateProperties.tsx`, pass the trimmed provider description as `caption` on the
  PluginId `Select` and remove the disabled `DescriptionControl` and its import. Verify with updated
  `tests/CreateProperties.spec.tsx`: with a description the select exposes it as its accessible description and no
  Description textarea exists; with a blank or missing description neither is present; changing provider updates the
  caption.
- [x] 1.2 Update `tests/Properties.spec.tsx`, `tests/CreatePluginModal.spec.tsx` and `tests/View.spec.tsx` where they
  assert the old Description field. Verify with `npx vitest run` on the four plugin specs from `apps/ai-dial-admin`.
- [x] 1.3 Update `docs/` text that describes the plugin Properties layout, if any. Verify with
  `grep -ril "plugin" docs` showing no stale description-field wording.

## 2. Quality checks

- [x] 2.1 Run lint, format, `npm run typecheck`, `npm run typecheck:specs` and
  `node .claude/skills/ui-kit-review/scan-diff.mjs`; all clean.
