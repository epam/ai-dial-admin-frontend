# Proposal

## Why

Filterable date columns mix text search with calendar filters and offer inconsistent operators. Administrators need consistent date-filter behavior across grids without changing how data is fetched.

## What Changes

- Replace text filters on filterable date columns with calendar date filters across the application.
- Offer only After and Before, retaining Evaluation's strict comparison to the selected local midnight.
- Keep currently disabled date filters disabled and preserve local versus server-side filtering.
- Handle incompatible saved date-filter models without removing unrelated grid state.

## Capabilities

### New Capabilities

- `grid-date-filters`: Common behavior for existing filterable date columns and saved date-filter state.

### Modified Capabilities

- `dataset-test-suites`: Creation Time and Updated Time use calendar menus rather than text filter inputs.

## Impact

- Shared grid configuration, file-manager and flat-asset column definitions, Evaluation lists, and other filterable date columns found by a frontend audit.
- Existing Analytics query-result date filters share the configuration and offer the same two operators.
- Persisted grid state and focused tests for affected columns and filtering paths.
- No Core, backend, API contract, or data-loading changes.

## Non-goals

- Enabling date columns where filtering is disabled.
- Changing a grid from local to server-side filtering or vice versa.
- Modifying backend behavior or adding filters where the existing backend cannot support the required comparison.
