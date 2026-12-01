# run-value-popups Specification

## Purpose

The three popups a run's value cells open: the files popup for cells whose value is one or more file
references, the text popup for other plain values, and the score popup for metric values. Shared by the
single run's side panel and bottom panel and by the Compare panels, so every surface shows a value's
details the same way.

## Requirements

### Requirement: File cells open a files popup with a list and attachment preview

Opening a value that is a single file path or URL, or a JSON array of them — including DIAL core paths
with or without a `files/` prefix, Eval Framework short refs `@ef/datasets/{id}/{fileName}` and
`@ef/suites/{id}/{fileName}`,
optional `#page=N` fragments, and external `http`/`https` URLs — SHALL show a popup titled with the
field name. Duplicate paths SHALL collapse to one list entry that collects every unique `#page=N`
value in the order those pages first appeared. The popup SHALL show a scrollable file list on the left
and an attachment-canvas preview of the selected file on the right. The first file SHALL be selected
when the popup opens, and when that file has pages the canvas SHALL open at the first collected page.
Selecting a list row SHALL load that file in the canvas. A file with more than one collected page
SHALL show a nested list of those pages under its row; activating a page SHALL navigate the canvas to
that page without changing the file URL. Each list row SHALL show a file-type icon and the file name,
and SHALL reveal a download control on hover and keyboard focus that downloads the whole file. Core
paths SHALL preview and download through the authenticated `/api/files/preview` and
`/api/files/download` proxies; `@ef/datasets/…` and `@ef/suites/…` refs SHALL preview and download
through `/api/datasets/files/download` and `/api/test-suites/files/download` respectively; external
URLs SHALL preview and download through the same-origin `/api/files/external` proxy, because the
remote host usually sends no CORS headers. A core path SHALL carry a bucket and a name
(`<bucket>/<path>`); a bare file name with no location is not a file reference. A value that is not
entirely file references SHALL NOT open this popup. The popup SHALL close on its close control and on
Escape.

#### Scenario: Core path array opens the files popup
- **WHEN** a non-metric value cell whose value is a JSON array of `files/…/*.pdf#page=N` paths is opened
- **THEN** a popup opens with the field name as its title, a list of the unique files on the left, and
  the first file previewed in the attachment canvas on the right

#### Scenario: Bare path without files/ prefix
- **WHEN** a cell value is a single path like `public/…/deck.pptx`
- **THEN** the files popup opens and the preview and download use that path through the file proxies

#### Scenario: External URL
- **WHEN** a cell value is a JSON array of one `https://…/*.pdf` URL
- **THEN** the files popup opens and the canvas and download load that URL through the same-origin
  external-file proxy

#### Scenario: Eval Framework dataset short ref
- **WHEN** a cell value is `@ef/datasets/{datasetId}/Group1.pdf`
- **THEN** the files popup opens and the canvas and download load the file through
  `/api/datasets/files/download?id={datasetId}&fileName=Group1.pdf`

#### Scenario: Bare file names without a location
- **WHEN** a cell value is a JSON array of bare names such as `["a.docx", "b.pdf"]`
- **THEN** the text popup opens instead of the files popup, because the names carry no path or URL

#### Scenario: Selecting another file updates the canvas
- **WHEN** the user activates a different row in the file list
- **THEN** that file is marked selected and its content replaces the canvas preview

#### Scenario: Multi-page file shows a page list
- **WHEN** a cell value is a JSON array of the same PDF path with several distinct `#page=N` fragments
- **THEN** the files popup opens with one file row and a nested list of those unique pages in appearance order
- **AND** the canvas opens at the first collected page

#### Scenario: Selecting a page navigates the canvas
- **WHEN** the user activates a different page in the nested page list
- **THEN** that page is marked selected and the canvas navigates to it without changing the file URL

#### Scenario: Download on hover
- **WHEN** the pointer is over a file list row
- **THEN** a download control is shown for that file
- **AND** activating it downloads the whole file without closing the popup

#### Scenario: Missing Core file shows an unavailable message
- **WHEN** the selected Core file is missing (`GET /api/files/stat` returns 404)
- **THEN** the attachment canvas shows that the file is no longer available
- **AND** the files popup stays open with the file list
- **AND** the host checks existence via Core metadata only and does not stream the file body for that check

#### Scenario: Non-file values stay on the text popup
- **WHEN** a non-metric value is ordinary text or a JSON array that is not only file paths
- **THEN** the text popup opens instead of the files popup

### Requirement: Text popup shows the full value

Opening a non-metric value that is not a file-reference cell SHALL show a popup titled with the field
name, with a close control, and the complete value in a monospace font that scrolls when it does not
fit. A value that is JSON SHALL be shown pretty-printed; any other value SHALL be shown as is. The
popup SHALL close on its close control and on Escape.

#### Scenario: Plain text value
- **WHEN** a non-metric value cell is opened
- **THEN** a popup opens with the field name as its title and the complete text in monospace

#### Scenario: Long value scrolls
- **WHEN** the value is taller than the popup
- **THEN** the popup body scrolls and the title stays visible

#### Scenario: JSON value is pretty-printed
- **WHEN** the value is a JSON object or array
- **THEN** it is shown indented over several lines

#### Scenario: Popup closes
- **WHEN** the user activates the close control or presses Escape
- **THEN** the popup closes and focus returns to the cell that opened it

### Requirement: Metric values open a score popup

Opening a metric value SHALL show a popup titled with the metric name. It SHALL contain one column per
displayed run, in the displayed run order; a single run's popup has one column and no run header, a
comparison's popup has a run tag and name above each column. Each column SHALL start with a Score card
holding the label `Score` and the score as a chip. The chip SHALL be coloured by the same absolute score
bucket as the value's cell, SHALL read `Error` when the metric failed, and SHALL read `—` when the run has
no value. A run without a match in a comparison SHALL show the no-match text instead of the cards.

#### Scenario: Score chip follows the score bucket
- **WHEN** a metric value cell with a numeric score is opened
- **THEN** the popup shows the Score card with the score as a chip in that score's bucket colour

#### Scenario: Failed metric shows the error chip
- **WHEN** a failed metric value cell is opened
- **THEN** the Score card shows an `Error` chip in the neutral colour

#### Scenario: Single run has one column
- **WHEN** a metric cell of a single run is opened
- **THEN** the popup shows one column with no run tag

#### Scenario: Comparison has one column per run
- **WHEN** a metric cell of a comparison is opened
- **THEN** the popup shows a column for each run in the displayed order, each headed by its run tag and name

#### Scenario: Run without a match
- **WHEN** the compared run has no counterpart row
- **THEN** its column shows the no-match text and no Score, reason or logs cards

### Requirement: Score popup shows reason and logs

Below the Score card each column SHALL show a `reason` card, one card per details field and a `logs` card, in
that order. `reason` is the metric leaf's `reason` from the run's metric info and `logs` is its `verbose_logs`.
The details fields are every other key of that leaf's metric info entry: each key SHALL get a card of its own,
titled with the key and in the order of the entry, whose body is the key's value. A string value SHALL be shown
as plain text and any other value as indented JSON. A leaf entry that is not an object of keys (a plain string,
a list) has no fields and SHALL be shown as is in a single `details` card. A key whose value is `0`, `false`,
an empty string or an empty list SHALL still be shown. Each card SHALL be collapsible, SHALL show a size label
and a Copy button, and its body SHALL show the text with line numbers and syntax highlighting for its language.
No card SHALL have a fullscreen button. The `reason` card SHALL be open when the popup opens and the others
closed, except that when no column has a `reason` the first card any column has SHALL be open instead. Only one
card SHALL be open at a time: opening one closes the others, in every column; a field card is matched across
columns by its key. A run with nothing under a card SHALL get no such card. For a failed metric that has no
reason of its own, the first card SHALL be titled `Error` and SHALL show the metric's error message: the one on
the metric's own info entry, or, when it has none, the one on its metric group. The message SHALL NOT also
appear among the details fields.

#### Scenario: Reason is open by default
- **WHEN** the score popup opens for a metric that has a reason, details fields and logs
- **THEN** the `reason` card is expanded and the field cards and the `logs` card are collapsed

#### Scenario: Opening a card closes the other
- **WHEN** the `reason` card is open and the user opens the `logs` card
- **THEN** the `reason` card closes and the `logs` card opens

#### Scenario: Card is shown only when there is content
- **WHEN** a run has no `verbose_logs`
- **THEN** its column shows no `logs` card

#### Scenario: Metric-specific keys each get a card
- **WHEN** a metric's info entry holds `tp`, `fp`, `fn`, `true_positives`, `false_positives` and
  `false_negatives` and no `reason`
- **THEN** the popup shows six cards titled with those keys, in that order, with `0` counts and empty lists
  included

#### Scenario: Field value is shown by its type
- **WHEN** a metric's info entry holds `verdict: "correct"` and `missing: ["rust"]`
- **THEN** the `verdict` card shows `correct` as plain text and the `missing` card shows the list as indented
  JSON

#### Scenario: First field is open when there is no reason
- **WHEN** the score popup opens for a metric that has details fields and no reason in any column
- **THEN** the first field card is expanded and the other field cards are collapsed

#### Scenario: Fields are shown in every surface
- **WHEN** a metric cell with extra info keys is opened from the side panel, the bottom drawer, or a comparison
- **THEN** the score popup shows a card for each of those keys

#### Scenario: Reserved keys are not repeated among the fields
- **WHEN** a metric's info entry holds `reason`, `verbose_logs` and `tp`
- **THEN** the popup shows a `reason` card, a `logs` card and a `tp` card, and no field card titled `reason` or
  `verbose_logs`

#### Scenario: Non-object entry is shown as is
- **WHEN** a metric's info entry is a plain string or a list
- **THEN** a single `details` card shows that entry

#### Scenario: Field present in one run only
- **WHEN** a comparison's first run has the keys `tp` and `fp` and its second run only `tp`
- **THEN** the second run's column shows a `tp` card and no `fp` card

#### Scenario: Failed metric shows the metric's own error
- **WHEN** a metric failed and its own info entry holds an error message and no reason
- **THEN** the Score card shows `Error` and an `Error` card shows that message, and no field card repeats it

#### Scenario: Failed metric shows the group error
- **WHEN** a metric failed and its metric group holds an error message and no reason of its own
- **THEN** the Score card shows `Error` and an `Error` card shows the message

#### Scenario: Copy a card's text
- **WHEN** the user activates a card's Copy button
- **THEN** the card's text is copied and the copy is announced

#### Scenario: Expanding in a comparison expands every column
- **WHEN** the user expands the `logs` card, or a field card, in one column of a comparison
- **THEN** that card is expanded in the other columns that have it too

### Requirement: Comparison score popup highlights differing reasons

In a comparison's score popup, when both runs have a reason and the `reason` cards are open, the words that
differ SHALL be highlighted in each run's text with the diff colours of the Execution Results grid: a word
changed between the runs carries the change highlight on both sides, a word only the first run has carries
the removal highlight, and a word only the other run has carries the addition highlight.

#### Scenario: Differing words are highlighted
- **WHEN** both runs have a reason and the `reason` cards are open
- **THEN** the differing words are highlighted in each run's text

#### Scenario: A word changed between the runs is highlighted on both sides
- **WHEN** the same word position holds a different word in each run
- **THEN** both words carry the change highlight

#### Scenario: A single run has no diff
- **WHEN** a single run's score popup is open
- **THEN** no text is highlighted
