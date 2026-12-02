## 1. Contract types

- [x] 1.1 In `types/analytics/import.ts` add `CatalogResolutionPolicy.OVERWRITE`, `CatalogImportAction.UPDATE` and `CatalogImportStatus.UPDATED`, add enums for the planned-change operation, the not-applied kind and the effect kind, and drop the "no overwrite" doc comment
- [x] 1.2 In `models/analytics/catalog-import.ts` add `CatalogPlannedChange`, `CatalogNotApplied` and `CatalogImportEffect`, add `changes`, `not_applied` and `effects` to `CatalogImportEntry`, and add `target_value` and `kept` to `CatalogEnvSpecificValue` with `value` optional

## 2. Override policy on the Files step

- [x] 2.1 Add the Override option (`ImportI18nKey.Override`) as the third entry of the Analytics policy options in `constants/import.tsx`
- [x] 2.2 In `components/ImportConfig/Files/Files.tsx` render the Override hint under the policy radio group while Override is selected; add its key to `constants/i18n.ts` and text to `locales/en.ts`

## 3. Preview and result grid

- [x] 3.1 In `ConfigurationPreview/analytics-import.utils.ts` map `UPDATE` to `ImportConfigurationAction.UPDATE` and `updated` to a new status label key
- [x] 3.2 Add the Changes and Kept row fields and columns (Tables and Pipelines only, after Differs) with the operation and kind label maps and the raw-value fallback; give both columns an `EllipsisTooltip` renderer if the existing text cell does not keep truncated text reachable
- [x] 3.3 Add a util that collects `effects` from all table and pipeline entries, de-duplicated by pipeline and kind

## 4. Notices

- [x] 4.1 In `AnalyticsImportNotices.tsx` add the Skip-if-exists info notice shown when any entry has `changes`; pass the chosen policy from `ImportConfig.tsx` through `ConfigurationPreview` to the notices
- [x] 4.2 Add the effects warning notice, titled by policy for a preview and "After this import" for a completed result
- [x] 4.3 Render environment-specific items with the bundle value ("not set" when absent), this environment's value and the kept / replaced wording
- [x] 4.4 Update the completed, rolled-back and rollback-failed banner texts in `locales/en.ts` to cover updates and the per-kind pipeline state

## 5. Unit tests

- [x] 5.1 `analytics-import.utils.spec.ts`: `UPDATE` and `updated` labels, Changes and Kept cell text including unknown values and empty lists, effects collection and de-duplication, `UPDATE` not blocking the import
- [x] 5.2 `Files.spec.tsx` and `ImportConfig.spec.tsx`: three policy options in order, Override hint shown only while selected, choosing Override reports `OVERWRITE` (the import actions already forward the policy unchanged)
- [x] 5.3 `AnalyticsImportNotices.spec.tsx`: Skip-preview notice, effects notice titles per policy and on a result, no effects notice without effects, environment-specific rendering with and without `value`, updated banner texts
- [x] 5.4 `analytics-import.utils.spec.ts` (column definitions): Changes and Kept columns present on Tables and Pipelines after Differs and absent on Required system tables and Access

## 6. Browser verification

- [x] 6.1 Run the `spec-browser-verify` skill for this change against the local stack (auth disabled, `ANALYTICS_ENABLED` on, an Analytics service that accepts `OVERWRITE`) and resolve every `fail` verdict before the change is complete

## 7. Quality gates

- [x] 7.1 Run `npm run lint`, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`, and fix every failure
