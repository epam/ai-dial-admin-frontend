# Design

## Context

`AppRunnersResource` builds its options from `buildAppRunnerOptions` (`SourceField/Application/utils.ts`): a config runner's `$id` is its real `$id`; a Platform runner's `$id` is its Core resource name (`toPlatformOption`), which may differ from the content `$id` after an edit. On selection, `handleRunnerSelect` calls `resolveAppRunnerScheme(runner)`, which reads the runner's content and returns the real `$id`; the component then does `runner.$id = resolvedRunner.$id` and `setRunnerOptions([...prev])` (lines 105-108) to repaint. `runner` is an element of the `runners` prop, so the prop array is mutated, and `useEffect(() => setRunnerOptions(runners))` re-seeds state from the same mutated objects. See proposal.md for the symptom.

## Goals / Non-Goals

**Goals:**
- The option list is immutable for the component's lifetime; apply, discard and reopen leave it as built.
- Smallest change that removes the cause.

**Non-Goals:**
- Preserving preselection/Open for an edited-`$id` runner after selection (proposal Non-goals).

## Decisions

**1. Delete the write-back and the re-spread; do not replace them.** With no mutation there is nothing to repaint. `handleRunnerSelect` still finds the runner by the listed `$id`, resolves its scheme, and passes the resolved id to `onChangeValue`, so the stored value is unchanged. *Alternative:* keep the rewrite but restore it on discard. Rejected: it needs a hook into the parent's Discard that this component does not have, and it keeps shared state mutable. *Alternative:* a local `resolvedId → option` lookup so `selectedRunner` still matches. Viable and keeps Open, but adds state to avoid a case the product owner accepts; deliberately not done.

**2. `runnerOptions` state stays as is.** It is still seeded from `runners` and refreshed when the prop changes; only its self-modification goes. Whether the state can then collapse into the prop is a separate cleanup and is not part of this fix.

**3. `selectedRunner` and the Open control are untouched.** They already degrade as the spec now states (no match → no selected row, no Open), and `dropdownItems` already appends an unlisted stored value so the field never reads blank.

**4. Tests drop the mutation workaround.** The spec header comment ("writes a resolved `$id` back… options are rebuilt per test") and the per-test rebuild exist only for the mutation; removing the mutation makes shared options safe. A regression test renders, picks an edited-`$id` Platform runner, re-renders with the original `selectedValue` (what Discard does), and asserts the runner is still listed.

## Risks / Trade-offs

- **Open control disappears right after picking an edited-`$id` Platform runner** (it matched only because of the rewrite) → accepted and written into the spec; runners whose name equals `$id`, and every config runner, still show Open.
- **Another reader depended on the rewritten `$id`** → none found: the only write is line 106; `AppRunners.tsx`, `ParametersTab` and the two application views call `resolveAppRunnerScheme` without writing back.
- **Test relied on the mutation** → the "edited `$id`" test asserts `onChangeValue`, not the list, so it should pass unchanged; confirm when running the file.
