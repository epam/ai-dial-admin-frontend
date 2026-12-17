# Design

## Context

See `proposal.md` for the problem and scope. The shared `dateFilter` in `apps/ai-dial-admin/src/constants/grid-columns/filters.ts` currently supplies four operators and disables the custom text floating filter. `dateTimeColumn` provides a raw-value date getter. File-manager grids instead supply their own default text filter and kit column factories in `apps/ai-dial-admin/src/components/Common/FileManager/utils.ts` and `apps/ai-dial-admin/src/components/Assets/BaseAssetList/utils.tsx`. Flat asset grids use another column-definition path.

Evaluation's existing request translation in `apps/ai-dial-admin/src/utils/request/get-request-filters.ts` converts a selected local date to epoch milliseconds and maps After/Before to strict backend operators. Local grids must produce the same strict instant comparisons rather than compare displayed strings. Grid state, including filters, is restored in `apps/ai-dial-admin/src/components/Grid/hooks/use-grid-state-persistence.ts` and `apps/ai-dial-admin/src/components/Grid/utils.ts`.

## Goals / Non-Goals

**Goals:**
- Reuse the existing date filter and raw-date normalization across existing eligible grid paths.
- Preserve keyboard access, date-column rendering, row selection, and grid state outside the changed filter.
- Make local and Evaluation comparisons agree at the selected local-midnight boundary.

**Non-Goals:**
- Enable a filter on a column that explicitly disables it, or add a backend filter API.
- Change an existing local grid into a remote grid or modify Core or another backend.
- Enable Analytics session date filters that are currently disabled.

## Decisions

### One date-filter configuration, applied only where filtering already exists

Restrict the shared filter options to `greaterThan` and `lessThan`. Audit date-valued column definitions and their effective grid defaults across the application; explicitly apply the date configuration where an enabled text filter currently falls through, including kit-created file-manager columns and flat assets. Preserve explicit `filter: false` and grids whose default disables filtering. Keep the existing calendar menu rather than passing a text floating-filter model to a date filter. Confirm the keyboard path to the menu remains usable.

Do not put the filter unconditionally on the common `dateTimeColumn` or base date column: those are also used by intentionally unfilterable columns. Do not introduce a separate calendar implementation when the existing date filter already supplies one. Where the frontend cannot implement the contract with an existing backend, leave that path unchanged and record the limitation rather than modify the backend.

### Normalize raw values and compare instants

For local rows, adapt the existing `toDateOrNull` conversion and any necessary column-specific value getters to the raw date value, including millisecond numbers, numeric strings, and ISO strings. Compare its epoch instant against the selected local midnight with strict `<`/`>` semantics; check the grid's actual comparator behavior and supply an appropriate comparator if necessary. Never filter the locale-formatted cell text. For remote Evaluation grids retain `getRequestFilters` and its existing strict operator mapping and local-date conversion.

Core resource metadata may omit dates, especially for folder nodes. Preserve the file manager's existing navigation and selection behavior; a row with no valid date does not itself match a date predicate. Check each grid's date source rather than assuming every column's `field` directly names the raw value.

### Sanitize only incompatible persisted date filters

Before an affected grid restores a filter model, identify the date columns using their effective definitions and discard legacy text models and inclusive date models for those columns. Retain valid strict date models and all other filter entries and column state. Avoid a blanket localStorage reset, which would discard unrelated administrator preferences, and do not reinterpret a text search or inclusive comparison as a strict date predicate.

## Risks / Trade-offs

- A shared filter change also affects Analytics query results -> cover that consumer and keep its existing local filtering path.
- File-manager column factories or row shapes may not match ordinary grid columns -> adapt at the factory boundary and test actual metadata and missing dates.
- Displayed timestamps may contain time-of-day while the picker selects a date -> test both operators one millisecond either side of local midnight, including equality and non-UTC time zones.
- Backend-driven grids may not support an existing field's strict date predicate -> do not change the backend or silently claim support; report any frontend-only limitation.
- The Metrics list passes filter models to `getMetrics`, but `apps/ai-dial-admin/src/app/[lang]/metrics/actions.ts` and `apps/ai-dial-admin/src/server/eval/metrics-api.ts` accept only pagination and discard filters. Its Creation Time column cannot be made functional under the frontend-only, existing-remote-path constraint, so leave it unchanged.
- Old stored filter models may otherwise be invalid after changing filter type or available operators -> remove only incompatible affected date entries before restoring.

## Migration Plan

No API or data migration is required. At grid-state restoration, drop incompatible affected date models while retaining other preferences. A rollback restores the previous UI but cannot recover old date-filter entries already discarded; unrelated grid state remains intact.

