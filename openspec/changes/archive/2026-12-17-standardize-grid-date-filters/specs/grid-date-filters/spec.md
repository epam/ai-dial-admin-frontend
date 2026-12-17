# Grid Date Filters

## Purpose

Defines consistent calendar filtering for date-valued grid columns that already support filtering, while preserving each grid's existing filtering scope.

## ADDED Requirements

### Requirement: Filterable date columns offer a consistent calendar filter

Every grid date-valued column that already supports filtering and can be changed on the frontend SHALL offer a calendar date filter instead of text search. Its operator list SHALL contain only After and Before. A column whose filter is disabled SHALL remain without a filter. Grids that already filter locally SHALL continue to do so; grids that already filter through a backend SHALL continue to do so without changing the API contract.

#### Scenario: A date column previously used a text filter
- **WHEN** a user opens the filter for an existing filterable date column that previously offered text search
- **THEN** the filter offers a calendar date picker and only After and Before, with no Contains operator or text search input

#### Scenario: An existing calendar filter
- **WHEN** a user opens an Evaluation or Analytics date filter
- **THEN** the operator list contains only After and Before

#### Scenario: A disabled date column
- **WHEN** a user opens a grid containing a date column whose filter is disabled
- **THEN** that column still offers no filter

#### Scenario: Filtering remains local
- **WHEN** a user applies a date filter to a grid that filters its loaded rows locally
- **THEN** matching is performed locally without a new backend filtering request

### Requirement: Date comparisons use strict local-midnight boundaries

After SHALL match timestamps strictly greater than the selected date at local midnight; Before SHALL match timestamps strictly less than that instant. A value exactly equal to the boundary SHALL match neither operator. The comparison SHALL use the underlying date value, not its displayed text, and rows with a missing or invalid date SHALL NOT match. The same boundary SHALL apply to local filtering and existing server-filtered Evaluation grids.

#### Scenario: Values around the selected boundary
- **WHEN** the selected date's local midnight is compared with rows one millisecond before, exactly at, and one millisecond after it
- **THEN** Before matches only the earlier row and After matches only the later row

#### Scenario: Date values with different representations
- **WHEN** equivalent timestamps are represented as epoch milliseconds, numeric strings, or valid ISO strings in a local grid
- **THEN** they match the same operator regardless of their formatted display

#### Scenario: A date value is absent
- **WHEN** a date-filtered row has no valid date value
- **THEN** it is not matched by either operator

### Requirement: Incompatible saved date filters are safely discarded

When restoring grid state, the system SHALL retain a compatible After or Before date filter. An old text filter or an unsupported inclusive date filter for a column converted to the new date filter SHALL be cleared rather than applied as a different predicate. Other saved filters, sorting, column order, visibility, and widths SHALL be preserved.

#### Scenario: Restore a legacy filter
- **WHEN** a saved date column filter uses text Contains or an inclusive date operator
- **THEN** that date filter is cleared while unrelated saved grid state remains intact

#### Scenario: Restore a supported filter
- **WHEN** a saved date filter uses After or Before with a valid date
- **THEN** the filter is restored with the same operator and date
