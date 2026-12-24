## MODIFIED Requirements

### Requirement: Columns keep a configured width and never wrap

`Test suite run name`, `Test Suite ID`, and `Metrics` SHALL be flexible: after every other column has
taken the width it needs, these SHALL divide the remaining width between them. Each SHALL carry its own
width floor, below the grid's global minimum, so a suite Runs row with every column visible fits the
page instead of scrolling sideways.

The narrow columns — the two counts, Duration, Cost, and Overall score — SHALL each carry a width
ceiling, so the grid's shared flex cannot pad a two-digit count out to the width of a wide one. Target
and the two date columns SHALL each carry their own width floor rather than sharing the grid's global
one. No cell in the list SHALL wrap to a second line for want of width — content that does not fit
truncates, per its column's truncation rule.

The Status column SHALL be pinned to its indicator width plus the 40px
first-column inset of listing grids at both bounds and SHALL NOT be widened to
fit its header label, which truncates instead; the full label SHALL stay reachable on hover.

#### Scenario: Narrow columns stay narrow, flexible columns take the rest

- **WHEN** the runs list renders in a viewport wider than the sum of its column widths
- **THEN** the count, duration, cost, and score columns stay within their width ceilings
- **AND** the remaining width is divided between `Test suite run name`, `Test Suite ID`, and `Metrics`

#### Scenario: Nothing wraps in a narrow viewport

- **WHEN** the runs list renders where the available width is less than its content needs
- **THEN** no cell wraps to a second line; content truncates instead

#### Scenario: Status stays narrow

- **WHEN** the runs list renders
- **THEN** the Status column is sized for its indicator and the first-column inset, not for the width of the word in its header
