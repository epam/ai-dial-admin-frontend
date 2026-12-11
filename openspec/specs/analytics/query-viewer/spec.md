# Analytics Query Viewer

## Purpose

What a run produces: execution of the current query, the result count, the result grid, and the table and chart views over the returned rows. How the query was authored is `analytics/query-builder`.
## Requirements
### Requirement: Run query and result

The Run action SHALL execute the current query and render the result in the main results area. In the Builder view the query is the serialized `StructuredQuery` from the builder state, executed via a server action delegating to `analyticsDataApi.executeAction` (`/v1/queries/execute`). The result SHALL be shown as a grid whose columns are derived from the returned result (the result's declared columns when present, otherwise the union of keys across the returned rows), with object/array cell values stringified. A cell SHALL make its value readable whatever its size: up to a
bounded length the value SHALL be reachable as a tooltip — carrying that rendered text, or, where that
rendered text is a rounded or compacted rendering of a numeric value, the value as returned in full (see
"Numeric and temporal result-cell formatting") — including for an
object, which the grid's shared tooltip otherwise drops for not being a string — and beyond that length the
cell SHALL instead show a bounded preview and a named control that opens the value in a dialog. The dialog
SHALL present the value in a read-only editor that scrolls, folds and searches, SHALL indent a value that is
JSON — including one that arrives as JSON text, which is the shape the heavy columns take — and SHALL offer
copying it and closing. No tooltip SHALL be offered past that length, where one could not show the value
anyway. The cell SHALL carry only the preview, not the whole document. A result column that names a schema field SHALL be headed by that field's display name, resolved through the same executed-query column-label map the chart views use; a column produced by a computed output column SHALL be headed by its alias, which is already human-readable. A SQL-view run, whose columns the builder cannot attribute to schema fields, SHALL head every column by its returned name. Before any run, the results area SHALL show a "Ready to run" empty state — an illustration, the title "Ready to run" and the line "Run the query to see results here". An empty result SHALL show the "No matching results" empty state with the line "Adjust or remove filters, then run the query.". A failed run SHALL surface an error via the app's notification convention and SHALL NOT replace a previously shown result with a broken grid. Run SHALL be disabled until a schema is loaded.

#### Scenario: Successful run renders a result grid

- **WHEN** the user runs a valid query that returns rows
- **THEN** the rows are shown in a grid in the main results area with a column per result column

#### Scenario: Empty state before the first run

- **WHEN** the page is open and no query has been run yet
- **THEN** the results area shows the "Ready to run" empty state

#### Scenario: Empty result

- **WHEN** a run returns no rows
- **THEN** the "No matching results" empty state is shown instead of a grid, suggesting to adjust or remove
  filters

#### Scenario: Failed run surfaces an error

- **WHEN** a run fails
- **THEN** an error notification is shown
- **AND** the previous result (if any) is not replaced by a broken grid

#### Scenario: Result grid heads schema columns by display name

- **WHEN** a row-mode run projects `total_tokens`, whose schema display name is "Total tokens"
- **THEN** the grid column is headed "Total tokens"
- **AND** the row data is still keyed by the raw column name `total_tokens`

#### Scenario: Aggregate result heads columns consistently

- **WHEN** an aggregate run groups by `deployment` (display name "Deployment") and sums `total_tokens` under the derived alias `Total tokens (sum)`
- **THEN** the grid heads the two columns "Deployment" and "Total tokens (sum)"

#### Scenario: SQL-view result keeps returned column names

- **WHEN** the user runs a query from the SQL view
- **THEN** each grid column is headed by the name the result returned

#### Scenario: A short value is reachable as a tooltip, an object included

- **WHEN** a result cell holds a value short enough to show in a tooltip
- **THEN** hovering it shows that value as rendered text
- **AND** this holds for an object value, not only a string one

#### Scenario: A value too large for a tooltip opens in a viewer

- **WHEN** a result cell holds a value past the tooltip length
- **THEN** the cell shows a preview of it and a control naming the column it belongs to
- **AND** no tooltip is offered for that cell
- **AND** activating the control opens the value in a dialog named by that column

#### Scenario: A value that is JSON text is shown indented

- **WHEN** the opened value is JSON, whether it arrived as an object or as JSON text
- **THEN** the dialog shows it indented rather than as one line

#### Scenario: The opened value can be copied

- **WHEN** the user activates the dialog's copy action
- **THEN** the value as shown is placed on the clipboard
- **AND** a confirmation names the column it came from

### Requirement: Result table and chart views

The results area SHALL offer a Table ⇄ Chart switcher. The Table view SHALL render the result grid. Each result column SHALL render its row's actual value looked up by its exact column name, including a column name that itself contains a literal `.` (for example an enrichment projection's `table.column`) — such a name SHALL NOT be treated as a nested-path lookup. The Table view SHALL show one grid row per returned row: rows whose values are identical, or that share an `id` value, SHALL each stay on screen, so the grid's row count always matches the Rows returned tile. The Chart view SHALL render the result with ECharts and offer, in its formatting panel (see "The chart view is configured in a formatting panel"), a chart-type control with five types — bar, line, scatter, pie, and scorecard — plus the column selectors whose allowed columns and labels follow the selected type. The Chart view SHALL be available whenever the shown result has at least one dimension column and at least one aggregate column, as those are defined below for the run that produced it, or when the result is a single row that the scorecard can show (see "A scorecard shows a single value with its trend"); otherwise the Chart view SHALL show a hint naming the reason it is unavailable. Chart colors SHALL come from the shared chart color tokens.

For a **structured run**, the dimension columns SHALL be the executed query's group-by/bucket columns and the aggregate columns SHALL be the remaining returned columns. A row-mode structured run has no group-by and therefore no dimension columns, so it is never chartable.

For a **SQL run**, the executed SQL SHALL be translated to the structured DSL through the backend translation endpoint, and the resulting query SHALL define the run's mode and dimension columns exactly as for a structured run, so that a grouped SQL query is as chartable as the equivalent builder query. Because that endpoint names a group-by entry by the underlying column while the result names it by the query's alias, each translated group-by entry SHALL be resolved to the result column name it corresponds to before use — an entry that already names a returned column is that column, an entry naming a plain column that the query selected under an alias resolves to that alias, and every other entry is already the result column name. An entry that resolves to no returned column SHALL NOT be offered as a dimension, so no axis is ever offered a column the rows do not carry. Schema display names SHALL be applied to a SQL run's columns only when the translated query's entity is the entity currently selected in the builder; otherwise the run's columns SHALL display by their returned names.

When the backend rejects the translation — the SQL view accepts constructs the DSL cannot express, so this is an expected outcome and SHALL NOT fail the run or discard the result — the run SHALL still be charted, with its columns classified from the returned rows instead: every returned column SHALL be offered as a dimension, since without the query's semantics the client cannot tell which column is a dimension, and only columns whose every value is a number SHALL be offered as an aggregate. A column that is numeric but semantically a dimension (a time bucket returned as an epoch number, a numeric code) will consequently appear in both selectors; the user's pick decides. Such a run SHALL NOT be reported as an aggregate-mode run.

For **bar** and **line**, the selectors SHALL be labeled X axis and Y axis: X over the executed query's group-by/bucket columns, Y over its aggregate columns (including the count column when present); defaults SHALL be the first dimension and the first aggregate. The Y selector SHALL accept several aggregate columns when the result has more than one, and SHALL be a single-value select when it has only one; each picked column SHALL render as its own series against the one X axis, in the order picked, each in a distinct colour taken from the shared chart palette. With two or more series the chart SHALL offer a legend naming each series (see "The chart legend follows the chart configuration") and an axis tooltip whose header is the hovered X value and which lists every series' value at it, and bars sharing an X value SHALL stand side by side rather than stack; with one series the chart SHALL look as a single-series chart does, with the Y axis titled by that column and no legend. When the result has a second dimension column, its values SHALL form the series instead (see "A second dimension splits the chart into series"). Removing every Y pick SHALL leave the chart with no valid pick. When every X value is numeric or date-like, the chart SHALL order the points along the X axis by that natural order (chronological/numeric ascending) regardless of the query's row order; mixed or plain-text X values keep row order. Long X-axis labels SHALL be truncated to a fixed label width with the full value available in the tooltip. Every category SHALL carry its label; when the labels do not fit side by side at the chart's current width they SHALL be tilted, and the chart SHALL make room for them below the axis.

For **pie**, the same two selectors SHALL be labeled Slices (group-by/bucket columns) and Value (aggregate columns). The chart SHALL draw a full pie — no hole and no centre total — with nothing written beside it: each slice is named by the legend, and its category and value are in the hover tooltip. It SHALL show at most the top 10 categories by value as slices; any remaining categories SHALL be merged into a single "Other" slice.

For **scatter**, both selectors SHALL be labeled X axis and Y axis and SHALL offer the result's numeric columns — the group-by/bucket and aggregate columns whose every value is numeric or date-like, each counted once even where a run's dimension and aggregate lists overlap. Each result row (one group) SHALL render as one point, with the row's dimension values available in the point tooltip; scatter SHALL NOT re-order rows. The scatter type SHALL be offered only when the result has at least two numeric columns, or when a second dimension splits it into series (see "A second dimension splits the chart into series"); otherwise it is hidden from the chart-type control.

**Pie**, **scatter** and **scorecard** SHALL take exactly one column in their Value or Y selector.

Switching chart type SHALL keep the column picks that are valid for the new type's selector and SHALL fall back to that selector's first valid default when none is. Switching to pie or scatter SHALL keep only the first valid Y pick.

A chart's Y columns SHALL be stored with the saved query as a list in pick order, a single-series chart as a one-element list, and SHALL be restored in that order when the query is opened. A stored chart whose Y axis is a single column name rather than a list SHALL open as a single-series chart on that column, and an empty or blank entry in a stored list SHALL be ignored.

Everywhere the chart names a column — selector options, in-chart axis titles, and point tooltips — a group-by/bucket column SHALL display by its schema display name when the executed entity defines one (raw name otherwise); aggregate and scalar-function columns display by their user-authored alias. The labels SHALL follow the executed query's entity, not the currently selected source.

Each reason the Chart view has nothing to render SHALL have its own hint text naming that reason, rather than one shared message: a result with no dimension column to plot against, a result with no column that can serve as a value, a result with no rows, and a chart whose axis selectors hold no valid pick are distinct causes and SHALL read as such.

#### Scenario: Chart columns display by their schema display name

- **WHEN** an aggregate result grouped by a column whose schema defines a display name is charted
- **THEN** the axis selector and the chart axis title show the display name instead of the raw column name
- **AND** aggregate columns keep their user-authored aliases

#### Scenario: Chart renders for an aggregate result

- **WHEN** the shown result came from an aggregate run grouped by one field and the user selects the Chart view
- **THEN** a chart renders with the group-by column on X and an aggregate column on Y
- **AND** the user can switch between bar, line, pie, and scatter types in the formatting panel

#### Scenario: Pie labels its slices

- **WHEN** the user selects the pie type
- **THEN** the chart draws a full pie with no label or leader line beside it, and the legend names each slice
- **AND** no total is shown in the middle of the chart

#### Scenario: Pie buckets the long tail into Other

- **WHEN** an aggregate result has more than 10 category values and the user selects the pie type
- **THEN** the pie shows the top 10 categories by value as slices
- **AND** the remaining categories are merged into a single "Other" slice

#### Scenario: Scatter plots one point per group

- **WHEN** an aggregate result grouped by one field has two aggregate columns and the user selects the scatter type
- **THEN** each group renders as one point with one aggregate on X and the other on Y
- **AND** the point tooltip shows the group's dimension value

#### Scenario: Scatter requires two numeric columns

- **WHEN** the shown aggregate result has only one numeric column
- **THEN** the scatter type is not offered in the chart-type control

#### Scenario: Column picks survive a compatible type switch

- **WHEN** the user configured Slices and Value on a pie and switches to the bar type
- **THEN** the same columns stay selected as X and Y

#### Scenario: A line chart plots two aggregates as two series

- **WHEN** an aggregate result grouped by a time bucket has two aggregate columns and the user picks both on the Y selector of a line chart
- **THEN** the chart draws two lines over the same X axis, each in its own colour
- **AND** a legend names both series and the tooltip at an X value lists both values

#### Scenario: A single aggregate column is picked from a plain select

- **WHEN** a bar or line result has exactly one aggregate column
- **THEN** the Y selector is a single-value select showing that column, not a list of picked columns

#### Scenario: Bars of several series stand side by side

- **WHEN** the user picks two aggregate columns on the Y selector of a bar chart
- **THEN** each X value shows one bar per series next to each other, not stacked

#### Scenario: A single series keeps the single-series look

- **WHEN** a bar or line chart has one Y column picked
- **THEN** the Y axis is titled by that column and no legend is shown

#### Scenario: Switching to pie keeps the first series

- **WHEN** a line chart has two Y columns picked and the user switches to the pie type
- **THEN** the Slices selector keeps the X column and the Value selector holds the first of the two columns
- **AND** the pie is drawn from that column alone

#### Scenario: A multi-series chart survives a save and reopen

- **WHEN** the user saves a query whose line chart has two Y columns and opens it again
- **THEN** the chart shows the same two series in the same order

#### Scenario: A query saved with one Y column opens unchanged

- **WHEN** the user opens a saved query whose stored chart names its Y axis as a single column
- **THEN** the chart renders a single series on that column

#### Scenario: Comparable X values are ordered on the axis

- **WHEN** a top-N-by-count aggregate result has time-bucket X values and the user opens the Chart view
- **THEN** the chart shows the buckets in chronological order along the X axis
- **AND** the table keeps the query's row order

#### Scenario: A grouped SQL run is chartable

- **WHEN** the user runs a grouped query in the SQL view and the backend translates it to an aggregate-mode structured query
- **THEN** the Chart view renders, offering the translated query's group-by columns as dimensions and the remaining result columns as aggregates

#### Scenario: An aliased group-by column resolves to its result column

- **WHEN** a SQL run groups by a plain column the query selected under an alias, and the translation names that group-by entry by the underlying column
- **THEN** the dimension offered on the axis selector is the alias the result rows are keyed by
- **AND** no column absent from the result rows is offered on either selector

#### Scenario: An untranslatable SQL run falls back to row classification

- **WHEN** the user runs SQL the DSL cannot express and the backend rejects the translation
- **THEN** the result is still shown and the Chart view offers every returned column as a dimension and every all-numeric column as an aggregate
- **AND** the run is not reported as an aggregate-mode run

#### Scenario: Chart hint for non-aggregate results

- **WHEN** the shown result came from a row-mode structured run and the user selects the Chart view
- **THEN** a hint explains that charts require a grouped result and names that as the reason
- **AND** the hint does not attribute the cause to a SQL run, which is charted on its own terms

#### Scenario: Chart hint for a SQL result with nothing to plot

- **WHEN** the shown result came from a SQL run whose returned columns include none that can serve as a value
- **THEN** the hint explains that the result has no numeric column to plot, rather than referring to group-by

#### Scenario: A dotted column name still shows its value

- **WHEN** a result row includes a column whose name contains a literal `.` (e.g. an enrichment projection) and the backend response carries a value for it
- **THEN** the Table view shows that value in the corresponding cell rather than leaving it blank

#### Scenario: Identical rows are all shown

- **WHEN** a run returns several rows whose values are identical in every returned column
- **THEN** the Table view shows each of those rows
- **AND** the number of rows in the table matches the Rows returned tile

### Requirement: Numeric and temporal result-cell formatting

The result grid SHALL render a numeric or temporal result cell through the formatter its column's resolved **value class** selects, and SHALL leave every other column rendering exactly as it does today. There are four resolved classes — compact, significant-digit, duration and date-time — and "no class", which means no change. Three of the four select a formatter. The **duration** class deliberately selects none: it is a recognition whose whole consequence is to withhold the compact formatter, so a duration column renders exactly as an unclassified one does.

The value class SHALL be resolved when the executed-query metadata is built, and carried on that metadata beside the column labels, so that what the grid renders follows the query that produced the shown result rather than the live builder state. Two sources resolve it, in this order:

1. **The declared schema type.** A returned column that names a field of the executed entity's schema takes its class from that field's `AnalyticsFieldType`: `Integer` and `Long` are compact, `Decimal` is significant-digit, `Timestamp` and `Date` are date-time, and every other type — `Uuid`, `Enum`, `Boolean`, `String`, `Object`, `Array` — resolves to no class and so to no formatting. This is the only source that can ever yield the date-time class: a temporal column SHALL NOT be inferred from a value that merely looks like epoch millis.

   A field this source resolves to a **numeric** class — compact or significant-digit — **which the catalog tags `performance`** SHALL take the **duration** class instead of that numeric class, and a duration column SHALL be left unformatted: its cells render the value exactly as returned, in the unit the column is measured in. The field's `tag` is the catalog's own classification of what a column measures, and it is the only machine-readable signal of a unit the schema carries that does not read the column's name: a field carries no unit attribute, its `description` states the unit only in prose ("in milliseconds", "in bytes"), and its `display_name` states it only sometimes and only as display text. The column's **name SHALL NOT be consulted**: a name is a naming convention rather than a declaration, and the same catalog that supplies the tag supplies the name, so keying on the name buys no stability while committing the grid to a spelling. The tag SHALL only ever narrow a class this source already resolved as numeric — a declared temporal, string, enum or boolean field keeps what its declared type resolves however it is tagged, so the tag can never create formatting where the declared type asked for none. A numeric column the catalog tags anything else — a `*_bucket` ordinal, a status code, a counter, a byte size — is therefore never a duration, whatever it is named.

   **Why a recognised duration is left unformatted rather than rendered as a duration.** The column's header is the catalog's `display_name`, and on a duration field that display name states the unit — "Duration (ms)". The grid heads a schema column by that display name (see "Result grid heads schema columns by display name"), and the frontend SHALL NOT rewrite a catalog-supplied display name to strip a unit from it. A cell reading "698.7s" under a header reading "Duration (ms)" contradicts its own header, which is a worse defect than the one it fixes. So the duration class SHALL leave the value in the unit the header declares: it withholds the compact formatter — the thing that stated the nonsense figure, "698.7 K" for a count of milliseconds — and adds nothing. A duration column SHALL adopt no formatter, no tooltip override and no numeric column configuration, and SHALL therefore render, align, sort, filter and tooltip exactly as a column of no class does.

   **The coverage this buys, and what it misses, are both known.** Measured against the provisioned catalog, the `performance` tag falls on exactly the millisecond measurements — the per-hop mean and the summed hop durations of a session, a turn's wall-clock and summed hop durations, and a usage-log operation's duration — and on nothing else, so the rule withholds compaction from exactly the millisecond measurements the builder can project and from nothing else. A numeric millisecond field the catalog leaves **untagged** SHALL keep the class its declared type resolves — a compact count — rather than being recovered from its name. The catalog has one such field, on a seeded demo table, and the trade is deliberate: a name-derived rule would state a unit the catalog never declared.

   **This leaves one inconsistency, which SHALL be stated rather than hidden:** a millisecond column the catalog tags reads as a raw millisecond count, while a millisecond column it leaves untagged reads as a compacted one ("698.7 K"), so two columns measuring the same quantity can read differently in the same result. The inconsistency is accepted on the same terms as the fall-through itself — the untagged column keeps the rendering it has today, and the tagged one is the only one the catalog lets the client recognise. It is closed by the catalog declaring a unit per column, not by a second heuristic in the client.
2. **The returned values of an aggregate output column.** A column the executed query marks as a measure — returned but not grouped by — and that names no schema field SHALL take its class from its own values across the whole result: compact when every value is a number and whole, significant-digit when every value is a number and at least one is fractional, and no class when any value is not a number. This source SHALL apply only to an **aggregate-mode** run. In row mode every returned column is a projection rather than a measure, so an alias with no schema field — a scalar-function projection such as a time bucket — SHALL stay unformatted rather than be guessed at from its digits.

   This source SHALL NOT yield the duration class. An output column names no schema field, so there is no tag to read: what it carries is an alias, derived from a field's display name and its function or typed by the user. Recovering the unit would mean resolving the alias back to the argument field **and** knowing whether the function preserves the unit, which takes the function catalog's own semantics — excluded by this change's Non-goals. An aggregate over a millisecond field therefore keeps a compact or significant-digit rendering, under an alias that names the field it aggregated. This is the second face of the inconsistency above: `AVG(duration_ms)` compacts while `duration_ms` itself is left raw, under headers that both imply milliseconds.

The value class SHALL be withheld for every column of a run, leaving the grid rendering as it does today, in exactly the two cases where the column labels are withheld: a SQL run the backend could not translate, whose measure list comes from a blind scan of every returned column rather than from group-by semantics and so cannot be trusted to exclude an id or a raw epoch column; and a translated SQL run whose entity is not the entity selected in the builder, whose schema cannot describe the returned columns.

A **compact** cell SHALL render through the app's shared compact formatter, the same one the platform models grid's Parameters column uses, so a multi-billion count reads as a unit-suffixed figure. A **significant-digit** cell SHALL render at two significant digits below one, at most two decimals from one up to a thousand, and compact from a thousand up, so a sub-unit value survives instead of rounding to zero while a value of a few units is not rounded to its leading digit. That formatter SHALL be currency-agnostic and SHALL live beside the app's other number formatters; the sessions log's cost formatter SHALL NOT be reused for it, re-parameterised, or stripped of its currency symbol at a call site — its rounding stays local to that page, as `analytics/sessions-listing` requires. A **duration** cell SHALL NOT be formatted: it SHALL render the value as returned, which is the rendering an unclassified cell gets, so the figure stays in the unit its header declares. In particular a returned zero SHALL render as `0` rather than as an empty cell — in a result grid a zero is a value the query returned — and no duration formatter SHALL be introduced at this call site while the header states the unit. A **date-time** cell SHALL render through the app's shared date-time column configuration rather than by calling the date formatter by hand, so the column carries the same formatted value, tooltip and typed filter every other date-time column in the app carries.

A value a resolved numeric class cannot read as a number SHALL fall back to today's rendering rather than to an empty cell, so no value a run returned is ever hidden by a formatter.

A cell no value class formats — an unclassified column, a duration column, or any column of a run whose classes are withheld — SHALL still show a fractional JSON number at most two decimals after the point, with its tooltip carrying the value as returned. An integer, a numeric string and every non-number SHALL render as returned, so the ids, raw epochs and numeric-looking codes the classes stay away from are untouched by this default.

On a cell whose text is a rounded or compacted rendering the tooltip SHALL carry the value as returned: every digit the app's shared number formatting can represent, which is double precision, thousand-delimited where the value is whole and unmodified where it is fractional. It SHALL NOT repeat the shortened text: a shortened value with no way to reach the full one is unreadable, per `.claude/rules/a11y.md`. A date-time cell keeps the shared date-time configuration's own tooltip. A duration cell shortens nothing, so it needs no such tooltip and SHALL keep the result grid's own.

A formatted numeric column SHALL right-align its cells and its header and SHALL sort by numeric value rather than as text, by adopting the app's shared numeric column configuration. The result grid's default comparator compares raw values with `>`, which orders a decimal that arrives as a JSON string lexicographically and sorts a zero to the end of the result, so a column this change has just declared numeric has to sort as a number. Formatting SHALL NOT change which rows a filter matches: the filter SHALL keep reading the column's numeric value, never its formatted text.

#### Scenario: A large integer column is compacted

- **WHEN** a run returns a column whose schema type is `Long` and a row whose value is 4897666958
- **THEN** the cell shows a unit-suffixed compact figure ("4.9 B") rather than every digit

#### Scenario: A sub-unit decimal survives instead of rounding to zero

- **WHEN** a run returns a column whose schema type is `Decimal` and a row whose value is 0.0004792
- **THEN** the cell shows it at two significant digits ("0.00048")
- **AND** it is not shown as "0" or as "0.00"

#### Scenario: A decimal of a few units keeps its leading digits

- **WHEN** a `Decimal` column returns 19.74
- **THEN** the cell shows "19.74" rather than "20"

#### Scenario: A fractional number with no value class reads at two decimals

- **WHEN** a SQL run the backend could not translate returns 33.9819063 as a JSON number
- **THEN** the cell shows "33.98" and its tooltip shows "33.9819063"
- **AND** an integer or a numeric string in the same run renders as returned

#### Scenario: The compact threshold is exact

- **WHEN** an `Integer` column returns 999 in one row and 1000 in another
- **THEN** the 999 cell shows "999" and the 1000 cell shows "1 K"

#### Scenario: A timestamp column shows a local date-time

- **WHEN** a row-mode run projects a column whose schema type is `Timestamp` and whose value is epoch millis
- **THEN** the cell shows the local date-time rendering rather than the raw number

#### Scenario: A temporal column is never inferred from its values

- **WHEN** an aggregate run returns a measure alias that names no schema field and whose every value is epoch millis
- **THEN** that column is not rendered as a date-time

#### Scenario: An aggregate alias over whole values is compacted

- **WHEN** an aggregate run sums a column under an alias and every returned value is whole
- **THEN** the alias column is compacted

#### Scenario: An aggregate alias over fractional values gets significant digits

- **WHEN** an aggregate run averages a column under an alias and at least one returned value is fractional
- **THEN** the alias column shows significant digits

#### Scenario: A row-mode alias with no schema field stays unformatted

- **WHEN** a row-mode run projects a scalar-function expression under an alias and every returned value is a whole number
- **THEN** that column renders as it does today

#### Scenario: A non-numeric schema column is untouched

- **WHEN** a run returns a `Uuid`, `Enum` or `Boolean` column
- **THEN** its cells render as they do today

#### Scenario: An untranslated SQL run stays unformatted

- **WHEN** the user runs SQL the backend cannot translate and the result carries an all-numeric id column
- **THEN** no result column is formatted

#### Scenario: A translated SQL run over another entity stays unformatted

- **WHEN** a translated SQL run's entity is not the entity selected in the builder
- **THEN** no result column is formatted, on the same terms its headers keep their returned names

#### Scenario: The exact value stays reachable on a compacted cell

- **WHEN** the user hovers a compacted integer cell
- **THEN** the tooltip shows the value in full, thousand-delimited
- **AND** it does not repeat the compacted text

#### Scenario: A fractional value's tooltip is unrounded

- **WHEN** the user hovers a significant-digit decimal cell
- **THEN** the tooltip shows every digit the run returned

#### Scenario: A formatted numeric column sorts numerically

- **WHEN** the user sorts a formatted numeric column whose values arrive as numeric strings
- **THEN** the rows order by numeric value, putting 9 before 10 ascending rather than after it

#### Scenario: A filter still matches on the numeric value

- **WHEN** a filter is applied to a formatted numeric column
- **THEN** it matches on the column's numeric value rather than on the formatted text

#### Scenario: An unreadable value in a numeric column is still shown

- **WHEN** a column resolved as numeric returns a value in one row that cannot be read as a number
- **THEN** that cell shows the value as it does today rather than an empty cell

#### Scenario: A duration column is recognised by its catalog tag

- **WHEN** a run returns a column whose declared type is numeric and which the catalog tags `performance`, and a row whose value is 698700
- **THEN** the cell shows the value as returned, unformatted ("698700")
- **AND** it is not shown as a unit-suffixed count of milliseconds ("698.7 K")
- **AND** it is not shown as a duration in another unit ("698.7s")
- **AND** the column's name plays no part in the recognition

#### Scenario: A duration column's cells stay in the unit its header declares

- **WHEN** a run returns a column the catalog tags `performance` whose display name states its unit, such as "Duration (ms)"
- **THEN** the grid heads the column by that display name, unchanged
- **AND** the cells under it are in the unit that header names, because no formatter converts them

#### Scenario: A zero duration is still a value

- **WHEN** a duration column returns 0
- **THEN** the cell shows "0" rather than an empty cell

#### Scenario: An untagged millisecond column keeps its compact rendering

- **WHEN** a run returns two numeric millisecond columns, one the catalog tags `performance` and one it leaves untagged
- **THEN** the untagged column is compacted ("698.7 K") while the tagged one is left raw
- **AND** the untagged one is not recovered as a duration from its name
- **AND** the two therefore read differently in the same result, which is the accepted inconsistency the requirement states

#### Scenario: The performance tag on a non-numeric column changes nothing

- **WHEN** a run returns a column the catalog tags `performance` whose declared type is not numeric
- **THEN** it renders as its declared type resolves, which for a string or an enum is no formatting at all

#### Scenario: A bucket ordinal and a status code are not mistaken for durations

- **WHEN** a run returns a `*_bucket` ordinal column and a response-status column, both declared numeric and neither tagged `performance`
- **THEN** neither is recognised as a time measurement
- **AND** both keep the compact rendering their declared type resolves

#### Scenario: The exact millisecond value stays reachable on a duration cell

- **WHEN** the user reads a duration cell
- **THEN** the millisecond count is shown in the cell in full, so no tooltip is needed to reach it
- **AND** the cell text is not a shortened rendering of the value

#### Scenario: A duration column keeps the grid's default sort and filter

- **WHEN** a duration column is sorted, or a filter is applied to it
- **THEN** it behaves exactly as an unclassified column does, because it adopts no numeric column configuration
- **AND** the change adds neither numeric sorting nor a numeric filter to it

#### Scenario: An aggregate over a duration field is not rendered as a duration

- **WHEN** an aggregate run returns an output-column alias over a millisecond field
- **THEN** that column keeps the class its returned values resolve — compact when they are all whole, significant-digit otherwise
- **AND** it is not recognised as a duration, so it is compacted where the underlying column would have been left raw

### Requirement: Export the shown result as CSV

When a result is shown, the results area SHALL offer an Export CSV action in its header row, in both the Table and the Chart view, including for a result with no rows (the file then holds only the header record). The action SHALL NOT be offered before the first successful run, and SHALL be disabled while a run or an export is in progress. While an export is in progress — from activation until the file starts downloading or the export fails — the action SHALL show a spinner in place of its icon and SHALL expose the busy state programmatically.

This requirement describes the export while the console's CSV streaming setting (`ANALYTICS_CSV_STREAMING_ENABLED`) is off, its default. While the setting is on, "Export every row when the service streams CSV" governs what the export asks for and how the file is delivered, and the ceiling tooltip and the possibly-partial notice below SHALL NOT be shown.

Before the user activates it, the action SHALL state the export's ceiling — that a file holds at most 1,000 rows — in a tooltip reachable by hover and by keyboard focus, and in the action's accessible description. For a result produced by SQL the tooltip SHALL add that a lower `LIMIT` in the statement exports fewer rows.

The export SHALL re-execute the request that produced the shown result — not the query as it currently stands in the editor or builder. A result produced from the Builder view SHALL be exported through the service's structured CSV endpoint (`POST /v1/queries/execute-csv`) with the run's query, its page replaced by the first page of 1000 rows — the service's per-request maximum — so the file starts at the first matching row whatever page the grid showed: an offset page keeps its type and `include_total` with offset 0 and limit 1000, a cursor page keeps its type with no cursor and limit 1000, and a query with no page gets an offset page of 1000 without a total. Everything else in the query (entity, mode, columns, filter, grouping, sort) SHALL be sent unchanged. A result produced by SQL — from the SQL view or from an AI-message run that ran SQL — SHALL be exported through the SQL CSV endpoint (`POST /v1/queries/execute-sql-csv`) with the statement unchanged, so its own limit (or the service default) applies; the statement text SHALL NOT be rewritten. A failed run, which leaves the previous result shown, SHALL leave the export bound to the request that produced that result. A relative time range is evaluated again when the export runs, so the file reflects the window at export time.

When the downloaded file may not hold every matching row, the export SHALL tell the user so through a notification shown with the download: when the service reported a total count larger than the number of records in the file, the notice SHALL name both numbers; otherwise, when the file holds 1000 records, the notice SHALL say the file reached the 1000-row maximum and more rows may match. A file under that maximum with no larger total SHALL download without a notice.

The export SHALL run with the signed-in user's own token, as Run does, and SHALL be cancelled when the user leaves the page. On success the browser SHALL download the file the service returned, under the file name the service sent, with its bytes unchanged. On failure the export SHALL surface the service's error message through the app's error notification, SHALL NOT download a file, and SHALL leave the shown result unchanged.

#### Scenario: Export is not offered before a run

- **WHEN** the query builder page is open and no query has been run yet
- **THEN** no Export CSV action is shown

#### Scenario: Export is offered for a shown result in both views

- **WHEN** a run has produced a result
- **THEN** an enabled Export CSV action is shown in the results header
- **AND** it is still shown after switching to the Chart view

#### Scenario: The 1000-row ceiling is stated before export

- **WHEN** the CSV streaming setting is off and the user hovers or focuses the Export CSV action
- **THEN** a tooltip says the file holds at most 1,000 rows

#### Scenario: Export is offered for an empty result

- **WHEN** a run returns no rows
- **THEN** the Export CSV action is shown and enabled

#### Scenario: Export sends the request that produced the result

- **WHEN** the user runs a query, then edits the query without running it again, and activates Export CSV
- **THEN** the export sends the request that produced the shown result, not the edited one

#### Scenario: A structured run exports through the structured CSV endpoint

- **WHEN** the CSV streaming setting is off, the shown result came from the Builder view and the user activates Export CSV
- **THEN** the service's structured CSV endpoint is called with the query the run sent, its page widened to the first 1000 rows

#### Scenario: A structured export asks for the first 1000 rows

- **WHEN** the CSV streaming setting is off, the shown result came from an offset-paged run with limit 25 and offset 50, and the user activates Export CSV
- **THEN** the structured CSV endpoint is called with offset 0 and limit 1000
- **AND** the rest of the query is the same as the run sent

#### Scenario: A cursor-paged export starts from the first page

- **WHEN** the CSV streaming setting is off and the shown result came from a cursor-paged run that had moved past its first page
- **THEN** the structured CSV endpoint is called with no cursor and limit 1000

#### Scenario: A file at the maximum is reported as possibly partial

- **WHEN** an export returns 1000 records and the service reported no total
- **THEN** the file is downloaded
- **AND** a notification says the file reached the 1000-row maximum and more rows may match

#### Scenario: A reported total larger than the file is named

- **WHEN** an export returns 1000 records and the service reported a total of 4200
- **THEN** a notification names 1000 of 4200 rows

#### Scenario: A complete file downloads without a notice

- **WHEN** an export returns fewer than 1000 records and no larger total
- **THEN** the file is downloaded and no notification is shown

#### Scenario: A SQL run exports through the SQL CSV endpoint

- **WHEN** the CSV streaming setting is off, the shown result came from the SQL view and the user activates Export CSV
- **THEN** the service's SQL CSV endpoint is called with the same statement the run sent

#### Scenario: Successful export downloads the service's file

- **WHEN** the export succeeds
- **THEN** the browser downloads the returned CSV under the file name the service sent

#### Scenario: Export shows progress while it runs

- **WHEN** an export is in progress
- **THEN** the Export CSV action shows a spinner instead of its icon, is marked busy, and is disabled until it settles

#### Scenario: Failed export surfaces the service error

- **WHEN** the service rejects the export (for example a limit above its maximum, or an exceeded query budget)
- **THEN** an error notification shows the service's message
- **AND** no file is downloaded
- **AND** the shown result is unchanged

#### Scenario: A failed run keeps the export bound to the shown result

- **WHEN** a run succeeds, a later run fails, and the user activates Export CSV
- **THEN** the export sends the request of the successful run whose result is still shown

### Requirement: Export every row when the service streams CSV

The console SHALL read a server-side setting, `ANALYTICS_CSV_STREAMING_ENABLED` (default `false`), that states the Analytics service runs its CSV endpoints with no row limit (`QUERY_CSV_STREAMING=true`). The service does not report its mode, so the console SHALL take the setting as given and SHALL NOT probe the service for it.

While the setting is on, activating Export CSV SHALL open an export dialog instead of starting the export. The dialog SHALL be the same for a result produced from the Builder view and one produced by SQL, and SHALL offer two choices:

- **Limit to a number of rows**, selected when the dialog opens, with a number field. When the dialog opens the field SHALL hold the run's row bound: for a Builder run, the limit of the run's page (the Builder's default page size when the run had no page); for a SQL run, the statement's effective limit as the service's SQL validation (`POST /v1/queries/validate-sql`) reports it — the statement's own `LIMIT`, or the service default when it has none. When that validation cannot be read, the field SHALL hold the number of rows the shown result holds. A plain Export therefore downloads the rows the user's own limit bounds;
- **All matching rows**, with the caption "Exports all rows of the query, ignoring its limit." for both kinds of run;

The number field SHALL accept only a whole number of at least 1, with no upper bound. While **Limit to a number of rows** is selected and the field is empty or holds anything else, the dialog SHALL show a validation error under the field and its Export action SHALL be disabled. **All matching rows** SHALL ignore the field. Cancel SHALL close the dialog without exporting.

The export SHALL re-execute the request that produced the shown result, as the capped export does, and SHALL send:

- for **All matching rows**: a Builder query with its page removed and everything else unchanged, through `POST /v1/queries/execute-csv`; a SQL statement with its top-level `LIMIT` and `OFFSET` removed, through `POST /v1/queries/execute-sql-csv`; a SQL statement that has no top-level `LIMIT` or `OFFSET` unchanged. The console SHALL add no limit;
- for **Limit to a number of rows** with N: a Builder query with an offset page of offset 0 and limit N and everything else unchanged; a SQL statement wrapped so that the service returns only the first N rows of the statement's result, in the statement's own row order, with the statement text otherwise unchanged. A statement with its own smaller `LIMIT` SHALL still return no more rows than that `LIMIT`.

The text of a SQL statement SHALL NOT change in the editor or in the result: the statement the user runs, and the grid it fills, are as written. The export request alone may differ from that text, in the two ways listed above. Only the top-level `LIMIT` and `OFFSET` are removed: the trailing clauses of the statement, outside parentheses, string literals, quoted identifiers and comments, after any trailing semicolons. A statement whose top level contains `UNION` or `WITH`, or whose top-level `LIMIT` or `OFFSET` is not among the trailing clauses or takes more than a plain number, offers no **All matching rows** choice. A statement with no top-level `LIMIT` and no top-level `OFFSET` at all offers it and is sent unchanged. When the dialog opens, the console SHALL check the statement without its top-level `LIMIT` through `POST /v1/queries/validate-sql`; a statement that does not validate offers no **All matching rows** choice either.

The file SHALL be delivered through the browser's own download, written as it arrives, so that its size is not bounded by the console's or the browser's memory; its progress and any interruption after it starts SHALL show in the browser's download list. The console SHALL pass the service's response on to the browser as it arrives, without holding the whole file, under the file name the service sent and with its bytes unchanged. When the service's transfer ends without completing, the console SHALL end its own response to the browser without completing it as well, so that the browser never takes a cut-off export for a complete file.

A failure before the file starts SHALL be surfaced through the app's error notification with the service's message, SHALL NOT download a file, and SHALL leave the page and the shown result unchanged. When the service answers `429` with `csv_stream_limit_reached`, the notification SHALL say that every export slot is in use and to try again shortly. The Export CSV action SHALL be busy, as in the capped export, from the dialog's Export until the file starts downloading or the export fails. Leaving the page before the file starts SHALL cancel the export.

The export SHALL run with the signed-in user's own token, as Run does. The console's download route SHALL refuse a request that does not come from the console's own origin.

#### Scenario: Setting off keeps the capped export

- **WHEN** the CSV streaming setting is off and the user activates Export CSV
- **THEN** no export dialog opens
- **AND** the export asks for the first 1000 rows, as before

#### Scenario: Setting on opens the export dialog

- **WHEN** the CSV streaming setting is on and the user activates Export CSV
- **THEN** an export dialog opens with Limit to a number of rows selected and an All matching rows choice
- **AND** no ceiling tooltip is shown on the Export CSV action

#### Scenario: A Builder run fills in its page size

- **WHEN** the shown result came from a Builder run whose page limit was 25, and the user opens the export dialog
- **THEN** the row-count field holds 25

#### Scenario: A SQL run fills in its LIMIT

- **WHEN** the shown result came from the statement `SELECT trace_id FROM dial_usage_log LIMIT 500`, and the user opens the export dialog
- **THEN** the row-count field holds 500

#### Scenario: A SQL run without a LIMIT fills in the service default

- **WHEN** the shown result came from a statement with no `LIMIT`, and the user opens the export dialog
- **THEN** the row-count field holds the service's default limit

#### Scenario: All matching rows says what happens to the run's limit

- **WHEN** the export dialog is open for a Builder run or for a SQL run
- **THEN** the All matching rows choice shows the caption "Exports all rows of the query, ignoring its limit."

#### Scenario: An invalid row count blocks the export

- **WHEN** Limit to a number of rows is selected and the field is empty, zero, negative or not a whole number
- **THEN** a validation error is shown under the field
- **AND** the dialog's Export action is disabled

#### Scenario: All matching rows of a Builder run sends no page

- **WHEN** the shown result came from an offset-paged Builder run with limit 25 and offset 50, and the user exports all matching rows
- **THEN** the structured CSV endpoint is called with the run's query and no page

#### Scenario: A row limit on a Builder run sends a first page of N

- **WHEN** the shown result came from a cursor-paged Builder run, and the user exports the first 20000 rows
- **THEN** the structured CSV endpoint is called with an offset page of offset 0 and limit 20000, and the rest of the query unchanged

#### Scenario: All matching rows of a SQL run sends the statement unchanged

- **WHEN** the shown result came from a SQL run whose statement has no top-level `LIMIT`, and the user exports all matching rows
- **THEN** the SQL CSV endpoint is called with the statement exactly as the run sent it

#### Scenario: All matching rows of a SQL run removes the statement's LIMIT

- **WHEN** the shown result came from the statement `SELECT trace_id FROM dial_usage_log LIMIT 500`, and the user exports all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log`
- **AND** the editor and the result still show the statement with `LIMIT 500`

#### Scenario: All matching rows of a SQL run removes the statement's OFFSET

- **WHEN** the statement `SELECT trace_id FROM dial_usage_log ORDER BY request_time LIMIT 500 OFFSET 100` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log ORDER BY request_time`

#### Scenario: All matching rows of a SQL run removes an OFFSET without a LIMIT

- **WHEN** the statement `SELECT trace_id FROM dial_usage_log ORDER BY request_time OFFSET 100` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with `SELECT trace_id FROM dial_usage_log ORDER BY request_time`

#### Scenario: A LIMIT inside a subquery is not removed

- **WHEN** the statement `SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t` is exported as all matching rows
- **THEN** the SQL CSV endpoint is called with the statement exactly as written, because it has no top-level `LIMIT`

#### Scenario: A statement with UNION offers no All matching rows choice

- **WHEN** the statement `SELECT trace_id FROM a UNION ALL SELECT trace_id FROM b LIMIT 5` is run and the user opens the export dialog
- **THEN** the dialog offers only **Limit to a number of rows**

#### Scenario: A statement that does not validate without its LIMIT offers no All matching rows choice

- **WHEN** removing the top-level `LIMIT` leaves a statement that `POST /v1/queries/validate-sql` rejects
- **THEN** the dialog offers only **Limit to a number of rows**

#### Scenario: A row limit on a SQL run keeps its order

- **WHEN** the shown result came from a statement ordered by a column, and the user exports the first 10000 rows
- **THEN** the SQL CSV endpoint is called with the statement wrapped to return its first 10000 rows
- **AND** the file's rows follow the statement's order

#### Scenario: The file downloads through the browser

- **WHEN** the user exports and the service starts sending the file
- **THEN** the browser downloads it under the file name the service sent, shown in the browser's download list

#### Scenario: A transfer cut off by the service is not completed

- **WHEN** the service's transfer ends without completing after the file has started
- **THEN** the console's response to the browser ends without completing as well

#### Scenario: Every export slot taken

- **WHEN** the user exports and the service answers `429` with `csv_stream_limit_reached`
- **THEN** an error notification says every export slot is in use and to try again shortly
- **AND** no file is downloaded and the page is unchanged

#### Scenario: A rejected export surfaces the service's message

- **WHEN** the user exports and the service rejects the request before the file starts (for example an exceeded query budget)
- **THEN** an error notification shows the service's message
- **AND** no file is downloaded and the shown result is unchanged

#### Scenario: The action is busy until the file starts

- **WHEN** the user confirms the export dialog and the service has not yet started sending the file
- **THEN** the Export CSV action shows a spinner, is marked busy, and is disabled

#### Scenario: A request from another origin is refused

- **WHEN** the download route receives a request whose origin is not the console's own
- **THEN** it answers `403` and does not call the service

### Requirement: An empty result over a row-restricted table says so

When a run returns no rows and the query's source is a table for which `GET /v1/tables/{name}` of the analytics-data-access-service reports `permissions.rows_restricted = true`, the result area's empty state SHALL show a hint that no rows match the user's access in place of the usual suggestion to adjust filters. The hint SHALL state only that access limits the rows; the limit itself SHALL NOT be shown or requested.

The hint SHALL NOT be shown when the source reports `rows_restricted` as false or omits it, when the source's permissions cannot be read — which SHALL produce no notification — or for a SQL-view run, whose source tables the viewer does not attribute. A result that has rows SHALL be unaffected.

#### Scenario: A confined caller's empty result carries the hint

- **GIVEN** a query whose source table reports `permissions.rows_restricted = true`
- **WHEN** the run returns no rows
- **THEN** the empty state shows the usual empty-result title and a hint that no rows match the user's access

#### Scenario: An unconfined caller's empty result is unchanged

- **GIVEN** a query whose source table reports `rows_restricted = false` or omits it
- **WHEN** the run returns no rows
- **THEN** only the usual empty-result text is shown

#### Scenario: Unreadable permissions leave the empty state unchanged

- **GIVEN** the source table's permissions cannot be read
- **WHEN** the run returns no rows
- **THEN** only the usual empty-result text is shown and no notification appears

#### Scenario: A SQL-view run carries no hint

- **WHEN** a SQL-view run returns no rows
- **THEN** only the usual empty-result text is shown

### Requirement: Result count

When a result is shown, the results header SHALL state the number of returned rows beside the Table and
Chart switch. When the response includes a total count, the header SHALL state the total as well; the
service computes a total only for a row query paged by offset that requested one, which the chips never
request, so a total appears only for a result produced another way. No count of result columns and no
timing SHALL be shown.

When the query has changed since the shown result was produced, the count SHALL be replaced by "Query
changed · Run to update results" until the query runs again; the result stays shown but dimmed, while the results header and its controls keep full strength. A change is judged
by the query itself: the SQL text when the SQL buffer was edited, otherwise the builder's query and its
period. Switching between the Builder and SQL views without editing, and the clock moving a relative
period forward, SHALL NOT count as a change.

The results header SHALL also carry, right-aligned, the Add to dashboard action — for a saved query
without unsaved changes, where custom dashboards are enabled — and the Export CSV action.

#### Scenario: The count reflects the result

- **WHEN** a run returns 12 rows
- **THEN** the results header states 12 results
- **AND** no column count is shown

#### Scenario: A reported total is stated

- **WHEN** a run's response includes a total count
- **THEN** the results header states the total beside the number of returned rows

#### Scenario: An edit since the run marks the result out of date

- **WHEN** a result is shown and the user then adds a filter
- **THEN** the results header reads "Query changed · Run to update results" instead of the count
- **AND** the shown result is dimmed
- **AND** after the next run it states the count again and the result is no longer dimmed

#### Scenario: Switching views alone is not a change

- **WHEN** a result is shown and the user switches from the Builder to the SQL view without editing
- **THEN** the results header still states the count

#### Scenario: No count before a run

- **WHEN** no result is shown
- **THEN** the results header states no count

#### Scenario: Add to dashboard sits in the results header

- **WHEN** a saved query without unsaved changes is open and custom dashboards are enabled
- **THEN** the results header offers Add to dashboard beside Export CSV

### Requirement: The chart view is configured in a formatting panel

The Chart view SHALL hold its configuration in a Chart formatting panel at the right edge of the chart
area, beside the chart. The panel SHALL carry a header naming it and a control that collapses it, then a
Data section — the chart-type control followed by the selected type's column selectors — and, for every
type except scorecard, a Legend section with an on/off switch and a Position control offering Above,
Right, Below and Left. No chart-type control or column selector SHALL be shown above the chart.

The chart-type control SHALL be a single-choice list whose options each show the type's icon and name,
and SHALL offer only the types the shown result can draw, plus the current type. Changing any setting in
the panel SHALL re-render the chart at once, with no Apply step.

Collapsed, the panel SHALL be a narrow vertical control carrying its name, exposing its collapsed state;
activating it SHALL open the panel, and the chart SHALL take the freed width. The open control SHALL expose
which region it controls and its expanded state. A collapsed panel SHALL remove its controls from the tab
order. Whether the panel is open SHALL be remembered in the browser across pages and reloads, applied after
mount so the server render and the first client render agree, and SHALL NOT be part of a saved query. The
panel SHALL start collapsed until the user opens it.

#### Scenario: The panel holds the chart configuration

- **WHEN** the user opens the Chart view of a chartable result
- **THEN** the Chart formatting panel shows the chart type, the type's column selectors and the legend settings
- **AND** no type switch or column selector appears above the chart

#### Scenario: Only drawable types are offered

- **WHEN** the shown result is grouped by one field and has only one numeric column
- **THEN** the chart-type list does not offer scatter

#### Scenario: Collapsing the panel widens the chart

- **WHEN** the user collapses the Chart formatting panel
- **THEN** the panel becomes a narrow vertical control and the chart takes the freed width
- **AND** the panel's selectors are no longer reachable with the keyboard

#### Scenario: The panel starts collapsed

- **WHEN** the user opens the chart view in a browser that has never opened the panel
- **THEN** the panel is collapsed to its rail and the chart takes the full width

#### Scenario: The panel state is remembered

- **WHEN** the user collapses the panel and reloads the page
- **THEN** the panel is collapsed again
- **AND** collapsing it does not mark a saved query as changed

### Requirement: A second dimension splits the chart into series

When the shown result came from an aggregate-mode run and has a dimension column besides the one on the X
axis, the bar, line and scatter
charts SHALL draw one series per distinct value of that column — the split column — each in its own colour
from the shared chart palette, against a single Y column. The split column SHALL be the first dimension
column other than the X column; no control SHALL choose it. While a split applies the Y selector SHALL take
exactly one column, and switching to a split from several Y picks SHALL keep the first.

A split chart SHALL show at most the 10 split values with the largest total of the Y column as series; the
remaining values SHALL be merged into a single "Other" series. An X value with no row for a series SHALL
leave a gap in that series rather than a zero. A blank split value, like a blank category on any chart, SHALL
be left unlabelled. The series SHALL be ordered by that total, largest first. The tooltip SHALL be an axis
tooltip whose header is the hovered X value and which lists every series' value at it.

For scatter, a split SHALL plot the X column as categories and one point per row, coloured by its series;
without a split, scatter keeps plotting two numeric columns against each other.

#### Scenario: A time bucket split by a category draws one line per category

- **WHEN** a result is grouped by a time bucket and by sentiment and the user draws a line chart with the time bucket on X
- **THEN** the chart draws one line per sentiment value over the time axis
- **AND** the tooltip at a time bucket lists each sentiment's count under that time

#### Scenario: Split bars stand side by side

- **WHEN** the same result is drawn as a bar chart
- **THEN** each X value shows one bar per sentiment value, side by side, not stacked

#### Scenario: A split chart takes one Y column

- **WHEN** a saved line chart stores two Y columns and the result it is opened on has a second dimension column
- **THEN** the Y selector holds only the first of the two columns and the series come from the second dimension

#### Scenario: A long tail of split values becomes Other

- **WHEN** the split column has more than 10 distinct values
- **THEN** the 10 values with the largest totals are drawn as series and the rest as one "Other" series

#### Scenario: A categorical scatter shows a split

- **WHEN** a result grouped by activity type and sentiment is drawn as a scatter with activity type on X
- **THEN** each activity type shows one point per sentiment value, coloured by sentiment

### Requirement: The chart legend follows the chart configuration

A chart with two or more series, and every pie, SHALL show a legend naming each series or slice with its
colour, unless the configuration turns the legend off. The legend SHALL be placed above, to the right of,
below or to the left of the chart as the configuration's position says. A chart with one series SHALL show
no legend whatever the configuration says, and a scorecard has no legend. The legend settings SHALL be part
of the chart configuration a saved query stores (see `analytics/saved-queries`); without a stored setting
the legend SHALL be on and below the chart. The settings SHALL survive later runs and chart-type changes.
Turning the legend off SHALL NOT hide a series.

A legend SHALL take the room its entries need and give the rest to the chart, up to two fifths of the
chart area: beside the chart it SHALL be as wide as its widest entry, one entry per line; above or below it
SHALL wrap its entries into as many rows as they need. Only a legend that would exceed that share SHALL
scroll. Left and right SHALL lay out alike, as SHALL above and below. A long entry SHALL be truncated on
screen, show its full value in a tooltip on hover, and keep the full value as its accessible name.

#### Scenario: The legend moves to the chosen side

- **WHEN** a split line chart is shown and the user sets the legend position to Right
- **THEN** the legend is drawn to the right of the chart

#### Scenario: A long legend stays compact

- **WHEN** a pie legend with eleven entries is placed below or beside the chart
- **THEN** every entry is shown without scrolling and the chart takes the remaining room

#### Scenario: The legend can be turned off

- **WHEN** the user turns the legend switch off on a pie
- **THEN** the pie is drawn without a legend and every slice is still drawn

#### Scenario: Legend settings last while the page is open

- **WHEN** the user sets the legend position to Left and runs the query again
- **THEN** the legend stays on the left

#### Scenario: A single series has no legend

- **WHEN** a bar chart has one Y column and no second dimension
- **THEN** no legend is shown even with the legend switch on

### Requirement: A scorecard shows a single value with its trend

The scorecard type SHALL be offered when the shown result has exactly one row and at least one aggregate
column whose value is a number. It SHALL show the value column's label, the value as a large number formatted as
the chart's other numbers are, and beneath it a trend line. Its Data section SHALL offer a Value selector
only when more than one such column could be shown; otherwise it shows only the chart type. A result of
one row with no dimension column SHALL be chartable as a scorecard only; a SQL run the service cannot
translate counts as such a result when every column it returns is numeric. When the chart type held by
the page is not offered for the shown result, the chart SHALL show the first type that is.

The trend line SHALL be drawn from a separate run of the same structured query over the same time range,
grouped by the time bucket the custom dashboards' single-value widget uses for that range, and SHALL show
the value column's value per bucket in time order. The trend SHALL be drawn only when the shown result came
from a structured run, the query's source has a timestamp field, and the query has no group-by; otherwise
the scorecard SHALL show the number alone. A trend run that fails SHALL leave the number alone and SHALL
raise no notification. The trend SHALL never hold up the number: the number SHALL show as soon as the
result does.

#### Scenario: A period total shows its trend

- **WHEN** an aggregate query with no group-by returns one row with the total cost over the last two days and the user selects the scorecard
- **THEN** the scorecard shows the cost column's label and the total as a large number
- **AND** beneath it a line shows the cost per time bucket over the same two days

#### Scenario: A SQL result shows the number alone

- **WHEN** a SQL run returns one row with one numeric column and the user selects the scorecard
- **THEN** the scorecard shows the number with no trend line

#### Scenario: A failed trend run leaves the number

- **WHEN** the trend run fails
- **THEN** the scorecard shows the number with no trend line and no notification appears

#### Scenario: A one-row SQL total opens as a scorecard

- **WHEN** a SQL run returns one row whose only column is a number and the user switches to the chart view
- **THEN** the chart shows a scorecard and the type control offers no other type

#### Scenario: Scorecard is offered only for a single row

- **WHEN** the shown result has more than one row
- **THEN** the chart-type list does not offer the scorecard

