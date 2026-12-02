## Context

The Analytics import lives in `components/ImportConfig/`: `Files.tsx` renders the policy radio group from
`ANALYTICS_RESOLUTION_POLICY_OPTIONS` in `constants/import.tsx`; `ConfigurationPreview/analytics-import.utils.ts` maps
service entries to grid rows and column definitions; `AnalyticsImportGrid.tsx` renders the tabs and the Compare modal;
`AnalyticsImportNotices.tsx` renders every banner above the tabs. The preview and import server actions already pass the
policy through as a string, so the request side needs only the new enum value.

The service contract is ADAS catalog import with `OVERWRITE`: entries gain `changes[] {op, name?, fields}`,
`not_applied[] {kind, name, reason}` and `effects[] {kind, pipeline}`; `import_action` gains `UPDATE`; `status` gains
`updated`; `env_specific` items gain `target_value` and `kept`, and `value` becomes optional. Under `SKIP_IF_EXISTS` the
three lists describe what `OVERWRITE` would do; under `FAIL_IF_EXISTS` and on `CREATE` entries they are empty.

## Goals / Non-Goals

**Goals:**
- An admin decides from the preview alone whether to run Override: what changes, what stays, what to do afterwards.
- The page keeps working against a service that predates `OVERWRITE`.

**Non-Goals:**
- Rendering `changes` inside the Compare modal. The modal stays a raw `prev`/`next` diff.
- Changing the import gate. `UPDATE` never blocks; `FAIL` keeps blocking as today.

## Decisions

### D1. Changes and Kept are grid columns, effects are one notice

`changes` and `not_applied` are per object, short, and read best beside the object's name, so they become two text
columns on Tables and Pipelines, built in `analytics-import.utils.ts` like `problems` and `differs`. `effects` name a
pipeline, often a different one from the row (an enrichment's column change bumps the pipeline that targets it), and they
are the operator's to-do list after the import, so they are collected from all entries, de-duplicated by
`(pipeline, kind)` and shown as one warning notice in `AnalyticsImportNotices.tsx`.

Rejected alternatives:
- An expandable detail row per entry. AG Grid master/detail is not used anywhere in the import grids, and it hides the
  information behind a click on every row.
- An effects column per row. An effect on another pipeline would sit on the wrong row, and the to-do list would be
  scattered across two tabs.

### D2. Labels are lookup tables with a raw fallback

Operation, kind and effect labels are `Record<Enum, I18nKey>` maps beside the existing `ACTION_LABELS` and
`STATUS_LABEL_KEYS`, and an unknown value renders as the service sent it — the same fallback `toRow` already applies to
actions and statuses. A service that adds a kind does not break the page.

### D3. `UPDATE` reuses the admin import's Update action

`ImportConfigurationAction.UPDATE` and `getActionClassName` already give `Update` its label and style, and the Access tab
already maps `REPLACE` onto them. `UPDATE` maps the same way, so the action column needs no new styling.

### D4. Override reuses the admin import's string

The option label is `ImportI18nKey.Override`, the string the deployment-manager import already shows for the same policy.
The hint is a new key rendered under the radio group only while Override is selected, as the Include access hint is
rendered beside its checkbox.

### D5. Effects notice title follows the preview's policy

The same `effects` mean "will happen" under Override and "would happen" under Skip if exists. The notice reads the chosen
policy, already held by `ImportConfig.tsx`, and picks its title from it; the result always uses "After this import".

## Risks / Trade-offs

- [Long Changes or Kept cells on a table with many columns.] → The columns use the same cell as `problems`; if that
  cell does not keep a truncated value reachable, the implementation gives both columns an `EllipsisTooltip` renderer
  (`.claude/rules/a11y.md`, long and truncated content).
- [The service now reports every target-owned field, so `env_specific` runs to dozens of items and, with the effects
  list, pushed the tabs and grid out of the non-scrolling Configuration step.] → Both lists are bounded to `max-h-40`
  and scroll inside their notice as a focusable named region, as `UndeclaredPropertiesBanner` does. At 720px of height
  three notices still left the grid no room, so the notices area also shrinks and scrolls as one focusable region and
  the grid keeps a `min-h-72`.
- [An older Analytics service refuses `OVERWRITE` with `422 resolution_policy_unsupported`.] → The preview error path
  already reports the service's message and keeps Import disabled; no version detection is added.
- [The service changes a label's wording in `reason`.] → `reason` is shown verbatim; only `kind` is translated.

## Migration Plan

Ships after the Analytics release that accepts `OVERWRITE`. No env variable, no data migration. Rolling the page back
removes the option; imports already applied stay as they are.
