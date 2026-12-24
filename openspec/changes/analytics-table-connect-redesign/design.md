## Context

See proposal.md for the motivation. `ConnectPanel` is a hand-made `aside` with its own backdrop, focus hook
(`use-modal-focus.ts`) and `Escape` listener. The examples come from the pure builders in `connect-snippets.ts`, which
stay. The row insert was removed in `2026-12-23-analytics-live-table-columns-redesign` together with its server action
and helpers; the API client's `addRows` was kept.

## Goals / Non-Goals

**Goals:** the designed layout from kit parts; one description of the sections that drives both the list and the text.

**Non-Goals:** a shared table-of-contents component. There is one user; extract it when a second appears.

## Decisions

**The kit `Popup` replaces the hand-made panel.** It brings the scrim, focus handling, `Escape`, outside click and the
named dialog, so `use-modal-focus.ts` and the listeners are deleted. The design's dialog is 1000px wide, which may exceed
`PopupSize.Lg`; the width is then set through `className`. The popup's own body must not scroll: only the content column
does, so the list and the title stay in place.

**The navigation is a list of buttons in a `nav`, not the kit's vertical `Tabs`.** `Tabs` follows the ARIA tabs pattern:
it switches panels, has no nesting, and activates on arrow keys. Here every section is on screen at once and the entry
only moves the view. The current entry carries `aria-current="true"`. Links with `#hash` were rejected because they
would change the page address.

**Sections are data.** A function returns the visible groups with their subsections from two facts: whether
the table is read-only and whether the viewer can write. The list maps over it and the content registers a heading ref
per id, so an entry without a section cannot appear.

**The current entry is computed from scroll position, not `IntersectionObserver`.** The rules are "last heading at or
above the top" and "last entry at the bottom", both a comparison of offsets. An observer reports visibility, and with
sections both taller and shorter than the view it needs the same comparison anyway. The comparison is a pure function in
`utils.ts`, tested without a DOM; the hook `use-section-navigation.ts` owns the refs and listeners.

**A chosen entry stays current until the user scrolls.** The design note says that at the bottom the last entry is
current. Applied to a click, a short section near the end would highlight a different entry than the one chosen. The hook
therefore holds the chosen id and releases it on `wheel`, `touchmove`, a scrolling key or a pointer press on the scroll
area, not on `scroll` events, which the smooth scroll itself fires.

**Focus moves to the heading.** Headings take `tabIndex={-1}` and are focused with `preventScroll`, so a keyboard user
continues from the section and the smooth scroll is not interrupted. `prefers-reduced-motion` selects the instant scroll.

**Manual insert uses the kit `Textarea`, not the Monaco editor.** The design shows a plain bordered field. Monaco would
trap the wheel inside a scrolling dialog and mark an array as wrong, since the shared JSON editor expects an object at
the top level. The cost is no syntax highlighting. The field is monospaced and shows its error through the kit's
error state.

**The generated row holds empty values, not the sample values of the examples.** A sample row would let one click put
invented data into a live table. Empty values are what the design shows, and a table with a timestamp or an enum refuses
them until they are filled in.

**The dialog stays open after an insert.** The old popup closed. Here the field is one section of a text the reader is
using, and a check often takes several attempts.

**Gate by `canWrite`** from `use-analytics-table-permissions.ts`, passed in by `TableDetailView`. It describes the console
session, which is what the insert runs under; the examples run under the reader's key and stay visible without it.

**Code blocks keep horizontal scrolling.** The design draws long lines wrapped. A wrapped line in Python or shell reads
as two statements, which is why `CodeSnippet` scrolls today; the new look is applied around that. The copy control
becomes a text button **Copy** whose accessible name adds the section and the block's language, because "Copy Shell"
repeats several times in one dialog.

**An enrichment lists the read roles of its source table.** The service decides who reads an enrichment by the source
table's access, so the enrichment's own entries would name the wrong roles.

## Risks / Trade-offs

- [One click writes real rows] → The section says what it is for, needs the write permission, and starts from an empty
  row. A table of only strings and numbers still accepts that row; a confirmation was left out as the design has none.
- [Closing the dialog drops typed JSON] → Stated in the spec; the text is a hand check, not authored content.
- [A key with analytics-wide read access reads the table without a listed role] → The console cannot read that mapping, so
  the list cannot name it; only the empty case mentions it.
- [The parallel access change touches the same files] → No shared requirement; the second to merge rebases.

## Migration Plan

A UI-only change with no data or configuration steps. Rollback is a revert.
