## Why

The Analytics service now accepts `resolution_policy=OVERWRITE` on catalog import: it updates existing tables and pipelines
where it can do so without losing data, and reports per object what it changes, what it keeps and what the change sets off.
The Analytics scope of Import Config offers only Fail if exists and Skip if exists, and its spec forbids an Override option.
An admin rolling an evolving bundle (such as the recommended catalog) out to several environments therefore still has to
re-declare pipelines and patch descriptions by hand on each one.

## What Changes

- The Analytics conflict policy gains **Override** (`OVERWRITE`), with a hint stating what it updates and what it never
  touches.
- The import preview and result read the new action `UPDATE` and the new status `updated`.
- Tables and Pipelines rows show the service's `changes` (what Override applies) and `not_applied` (what the target keeps
  and why). Under Skip if exists the same columns preview what Override would apply, and the step says so.
- The step lists the `effects` of the changes (generation bump, rebuild from zero, re-arm required, existing rows not
  re-derived) per pipeline, so the operator knows what to do after the import.
- Environment-specific values show the target's value and whether it is kept, and tolerate an item with no bundle value.
- Result banners account for updates: a rollback reverts updates too, a failed rollback can leave an object partly
  updated, and an updated `enrich` pipeline keeps its enabled state while an updated `aggregate` lands disabled.

## Non-goals

- Choosing which fields to keep per import. The service decides target-owned fields; the page only reports them.
- Arming pipelines, triggering backfills or rebuilds after an import. They stay operator actions on the Pipelines pages.
- A new diff view. Compare keeps opening the existing import diff modal with `prev` and `next`.
- Overwrite for access entries. Access keeps its existing replace semantics under every policy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/config-transfer`: the Analytics import offers Override, reads `UPDATE`/`updated`, shows planned changes, kept
  differences, effects and the extended environment-specific values, and its result banners cover updates.

## Impact

- `components/ImportConfig/Files/Files.tsx`, `constants/import.tsx`: third policy option and its hint.
- `components/ImportConfig/ConfigurationPreview/analytics-import.utils.ts`, `AnalyticsImportGrid.tsx`,
  `AnalyticsImportNotices.tsx`: action and status labels, Changes and Kept columns, effects and Skip-preview notices,
  environment-specific rendering, banner texts.
- `types/analytics/import.ts`, `models/analytics/catalog-import.ts`: new enum values and entry fields.
- `constants/i18n.ts`, `locales/en.ts`: new strings.
- Requires an Analytics service release that accepts `OVERWRITE`. An older service refuses it with `422`, which the page
  reports as it reports any refused preview.
- No change to the deployment-manager import, to Export Config, or to shared Common components.
