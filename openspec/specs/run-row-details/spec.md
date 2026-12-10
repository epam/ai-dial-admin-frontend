# run-row-details Specification

## Purpose

The row-detail panel of a single run's Execution Results tab when it is shown in the right side panel:
its Field | Values table, sections and filtering, how long values are truncated and opened in a pop-up,
the header actions, and how the panel shares Display settings with the bottom drawer.

## Requirements

### Requirement: Side panel presents the row as a Field | Values table

When the single run's row detail is shown in the right side panel, it SHALL render the selected row as
a two-column table with a Field column and a Values column. The table SHALL have a header row naming
the columns that stays visible while the body scrolls, followed by a search and filter row for each
column. Fields SHALL be grouped into collapsible sections in this order: Execution, Test Case Data,
Extracted Columns (when present), one section per metric, then Request / Response. Field rows SHALL be
visually indented under their section. Numeric score values SHALL keep the heat-map colouring they have
elsewhere in the run view, and the Execution status SHALL show its status icon with the status text.
The panel SHALL fit half of the viewport width.

#### Scenario: Row opens as a table
- **WHEN** the row detail is in the right side panel and a row is selected
- **THEN** the panel shows a header row with "Field" and "Values" and one section per kind of data the row has
- **AND** each field appears as a row with its name in the Field column and its value in the Values column

#### Scenario: Header stays visible while scrolling
- **WHEN** the table body is taller than the panel and the user scrolls down
- **THEN** the column header row and the search and filter row remain visible

#### Scenario: Sections can be collapsed
- **WHEN** the user activates a section header
- **THEN** that section's field rows hide and the header reports it as collapsed
- **AND** activating it again shows the rows and reports it as expanded

#### Scenario: Score cell keeps heat-map colouring
- **WHEN** a metric field has a numeric score value
- **THEN** its value cell is coloured by the same heat-map scale used for that score in the run results grid

### Requirement: Side panel header actions

The side panel header SHALL show the row title and, in this order, a link to the trace in Grafana (only
when the row has a trace URL), the Display button, a button that moves the detail to the bottom drawer,
a divider, and a Close button. Closing SHALL hide the panel. Moving to the bottom drawer SHALL show the
same row there.

#### Scenario: Grafana link only with a trace
- **WHEN** the selected row has no trace URL
- **THEN** the header shows no Grafana link

#### Scenario: Switch to bottom keeps the row
- **WHEN** the user activates the switch-to-bottom button
- **THEN** the side panel closes and the bottom drawer opens for the same row

#### Scenario: Close hides the panel
- **WHEN** the user activates Close
- **THEN** the side panel hides and no row remains selected

### Requirement: Side panel search and filter

The search field above each column SHALL hide field rows whose name (Field column) or value (Values
column) does not contain the typed text, ignoring case. The filter control next to each search field
SHALL offer the same text conditions as the Compare row-detail table. A section left with no matching
rows SHALL be hidden. Search and filter state SHALL NOT persist after the panel is closed or a
different row is opened.

#### Scenario: Searching Field narrows rows
- **WHEN** the user types "ans" into the Field search
- **THEN** only field rows whose name contains "ans" remain, and sections with no remaining rows are hidden

#### Scenario: Searching Values narrows rows
- **WHEN** the user types text into the Values search
- **THEN** only field rows whose value contains that text remain

#### Scenario: Filters reset for another row
- **WHEN** a search is active and the user selects a different row
- **THEN** the new row is shown with empty search and no active filter

### Requirement: Value cells truncate long content and open a popup

A non-file value cell SHALL show at most three lines of its content, ending with an ellipsis when the
content does not fit, instead of growing the row or scrolling inside the cell. A file-reference value
cell SHALL show each unique file as a type icon and the file basename in a vertical list (not the raw
path or JSON array), without `#page=N` fragments; those pages remain in the files popup. File-reference
cells are exempt from the three-line text clamp so a multi-file list can show every row. Every value
cell SHALL be one control over the whole cell, whether or not its content is truncated, and activating
it SHALL open the popup defined by `run-value-popups`: the score popup for a metric field, the files
popup when the value is one or more file references, and the text popup for any other. While the
pointer is over a cell, or keyboard focus is on it, an "open in pop-up" icon SHALL appear at its
bottom-right. The popup SHALL close on its close control or Escape.

#### Scenario: Long value is clamped
- **WHEN** a non-file field value needs more than three lines at the current width
- **THEN** the cell shows three lines ending in an ellipsis and the row is no taller than a three-line row

#### Scenario: File-reference cell shows icon and basename
- **WHEN** a non-metric value cell's value is a single file path or URL that `parseFileRefs` accepts
- **THEN** the cell shows that file's type icon and basename, not the full path or URL

#### Scenario: Multi-file cell shows a vertical list
- **WHEN** a non-metric value cell's value is a JSON array of several file paths
- **THEN** the cell shows each unique file as a type-icon and basename row in a vertical list
- **AND** `#page=N` fragments are not shown in the cell

#### Scenario: Hover reveals the pop-up icon
- **WHEN** the pointer is over a value cell
- **THEN** an open-in-pop-up icon appears at the bottom-right of the cell

#### Scenario: Focus reveals the pop-up icon
- **WHEN** keyboard focus moves onto a value cell
- **THEN** the same icon is shown, and Enter or Space opens the popup

#### Scenario: Clicking anywhere on a text cell opens the text popup
- **WHEN** the user clicks any part of a non-metric value cell that is not a file-reference cell
- **THEN** the text popup opens with the field name as its title and the complete value in it

#### Scenario: A file-reference cell opens the files popup
- **WHEN** the user clicks a non-metric value cell whose value is a file path or a JSON array of file paths
- **THEN** the files popup opens with the field name as its title, the file list, and the attachment preview

#### Scenario: A metric cell opens the score popup
- **WHEN** the user clicks a metric value cell
- **THEN** the score popup opens with the metric name as its title

#### Scenario: A short value is clickable too
- **WHEN** a field value fits within its cell and the user clicks the cell
- **THEN** the text popup opens with the value

#### Scenario: The execution status cell is clickable
- **WHEN** the user clicks the Execution status cell
- **THEN** the text popup opens with the status value

#### Scenario: Widening the panel can remove truncation
- **WHEN** a truncated value fits after the panel width changes
- **THEN** the cell stops showing the ellipsis and keeps the icon on hover

### Requirement: Display settings are shared between side panel and bottom drawer

The side panel's Display control SHALL open the same Display panel as the bottom drawer, and the
chosen field visibility and order SHALL apply to the table. The selection SHALL be kept when the user
switches between the side panel and the bottom drawer, and when the detail is closed and a row is
opened again, for as long as the run view stays open.

#### Scenario: Hide a field in the side panel
- **WHEN** the user hides a field in Display while in the side panel
- **THEN** its row disappears from the table

#### Scenario: Selection survives a mode switch
- **WHEN** the user hides a field in the side panel and switches to the bottom drawer
- **THEN** that field is hidden there too

### Requirement: Grid cell click scrolls the side panel to the related field

When the user clicks a cell in the run's Execution Results grid whose column maps to a detail field and
the row detail is in the right side panel, the system SHALL open the panel for that row (if needed) and
scroll the table vertically so that field's row is visible below the sticky header. Unmapped columns
SHALL open the panel without scrolling to a specific field.

#### Scenario: Cell click scrolls to field
- **WHEN** the row detail is in the right side panel and the user clicks an `answer` cell in the grid
- **THEN** the panel shows that row and the `answer` field row is scrolled into view, not hidden behind the header

#### Scenario: Unmapped column opens without scrolling
- **WHEN** the user clicks the test case name cell in the grid
- **THEN** the panel opens for that row at the top of the table

### Requirement: Text fields offer a Copy button in the side panel, the bottom drawer and the text popup

Every value cell of the row detail that renders a field's value as text SHALL offer a Copy button that
copies the field's full value to the clipboard, in both the side panel and the bottom drawer, and shows a
confirmation notification naming the field. The button appears on cell hover and on keyboard focus, and
activating it SHALL NOT open the popup. A metric cell, a score rendered as a filled score value, the
execution status, the short right-aligned run figures (run number, overall score, HTTP status, duration),
a failed value and an empty value SHALL NOT offer it. The text popup of a field SHALL carry a labeled Copy button
that copies the value as shown there.

#### Scenario: Copy a long value from the side panel
- **WHEN** the user hovers a text value cell in the side panel and activates its Copy button
- **THEN** the full, untruncated value is on the clipboard and the popup stays closed

#### Scenario: Copy from the bottom drawer
- **WHEN** the user activates the Copy button of a text value cell in the bottom drawer
- **THEN** that value is on the clipboard and the popup stays closed

#### Scenario: Metric, score and run-figure cells have no Copy button
- **WHEN** a value cell shows a metric, a filled score, the execution status, or the run number, overall score, HTTP status or duration
- **THEN** it offers no Copy button

#### Scenario: Copy from the text popup
- **WHEN** the user opens a text field's popup and activates its Copy button
- **THEN** the value as shown in the popup is on the clipboard
