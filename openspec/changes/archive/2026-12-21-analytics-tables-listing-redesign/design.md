## Context

`TablesView` already renders the listing through `ListView/List` (`isListingPage`, `isGridUnchanged`) and builds
its own column definitions; `CreateTablePopup` is opened per type from a `ButtonDropdown`. See proposal.md for
what changes and why. Constraints that shape the approach:

- The grid has `floatingFilter: false` by default and a shared `FloatingFilter` (a search box) plus
  `EmptyFloatingFilter` (the filter button alone, "for columns whose values a free-text query cannot
  express"). Runs and Test Suites already declare filters per column. The Tables rows are all held on the
  client, so filtering stays in AG Grid's community filters; no server round trip is involved.
- `IdentityTag` already takes a `colorClassName`; the neutral default is what other Analytics screens use.
- `Label` in the kit takes a `caption`, shown through an info button next to the label, and the 2.0 form
  controls take `labelProps`. That is the information control the write-mode label needs.
- `EditTableMetadataPopup` has exactly one caller, the catalog row's edit entry.

## Goals / Non-Goals

**Goals:**

- The listing and the Create popup match the approved design with kit components and theme tokens only.
- No behavior change other than the ones in the spec delta: same permissions, same payloads, same status
  values.

**Non-Goals:**

- A new home for description and tag-order editing (proposal Non-goals).
- Reworking `ListView/List`, `IdentityTag`, `StatusPill` or the floating filters for other pages.

## Decisions

**Filters: declare them per column, reuse the shared floating filters.** Name, description, type and source
use the text filter with the shared search box, as Runs does. Column count, status and system use the
filter button alone (`EmptyFloatingFilter`): a count is compared, not typed, and status and system are
fixed vocabularies. Status and system filter on the label the user reads ("Published"), not the stored
value, so a user who sees "Published" can filter by it. Alternative considered: one global quick-filter box
above the grid. Rejected: the design puts a filter under every header, and a header search cannot express
"status is Draft".

**Type tag colour is chosen at the call site.** The Type cell passes `colorClassName` to `IdentityTag`, from
a type-to-token map next to `TABLE_TYPE_LABEL`. Tokens come from the theme (`text-warning`-style palette
tokens already used by status pills), never a literal colour. Alternative considered: a new `TypeTag`
variant inside `IdentityTag`. Rejected: `IdentityTag` is shared, and a variant for one screen is the
shared-component growth this repo avoids; the existing prop already carries the need.

**Row menu is built from existing operation factories.** `getOpenInNewTabOperation` (already used by
the entity grids in `grid-columns.tsx`) replaces `getEditOperation`; `getDeleteOperation` stays with its
current hidden rule. The new-tab target is the existing `tableDetailHref`. Open in new tab is not gated by
role: reading is already open to every user who can see the catalog.

**One popup, type as form state.** `CreateTablePopup` loses its `tableType` prop and gains the type as a
field of the form object, seeded to Source. `TablesView` keeps one `isCreateOpen` flag instead of
`createType`. The submit builds the source or enrichment payload from the chosen type, exactly as today, so
`CreateTableDto` and the server action do not change. Changing the type keeps name and description and
shows the matching extra field; the stale value of the hidden field (write discipline or source table) is
kept in the form but never sent.

**No preselected source table.** `createTableForm` stops seeding `sourceTable` with the first source. A
preselected table made a Create click reachable with a table the user never looked at; the design shows the
select empty with a prompt, and required-ness already disables submit.

**Write-mode explanation moves into the label.** The caption under the group becomes `labelProps.caption`
(the info button). The per-option consequence captions stay under each radio as they are. Description
becomes the kit `Textarea`.

**Status label is a presentation change.** Only `StatusActive`'s English text becomes "Published", in
`locales/en.ts`; the key, the enum member and the colour mapping stay. The key name keeps saying
"Active" because it names the status value, not the label. Alternative considered: rename the key too.
Rejected: it churns every consumer for no behavior.

**Grid metrics are set on the Tables grid alone.** The page passes a scoped class (`analytics-tables-grid`) and a row height to the shared list, so the gutter, the 12px padding and the fixed widths do not touch any other grid. The Columns column uses the shared right-aligned numeric column config (header and values), the app-wide rule for numbers.

**Delete is red through one opt-in field.** The row menu draws every entry's label as primary text, so an entry could not be coloured from its declaration. `ActionMenuOperationDeclaration` gains an optional `isDanger`, which `Common/ActionsDropdown` turns into the kit's `danger` item flag and the theme's error colour for icon and label. Only the Tables Delete entry sets it, so no other grid changes. Alternative considered: colour every Delete entry in the console. Rejected: a console-wide change in how destructive actions look is its own decision.

**The edit popup is deleted, not hidden.** With its only entry point gone it is unreachable code, and a
parked component with its own spec keeps being maintained. The tag-order helpers and the `EditTableTitle`,
`TagOrder` and `TagOrderEmpty` i18n keys go with it, each verified unused by a usage search before removal.
If a user later needs the editor back, it comes back through git history with a new entry point.

## Risks / Trade-offs

- [An active table's description and tag order cannot be changed from the console] → Accepted with the
  design; recorded in the proposal and the spec so it is a known gap and not a regression found later. A
  follow-up can add an entry on the detail page.
- [The "Published" label diverges from the stored status `ACTIVE`, which the API, JSON documents and other
  tooling still show] → Label only, one place; the detail header shows the same word, so the console is
  consistent with itself.
- [A removed requirement and its replacement carry the same behavior for the unchanged parts] → Needed
  because a modified requirement cannot drop a scenario; the archive keeps the history in proposal.md.
- [Filter menus on status and system depend on what the shared filter supports without an enterprise set
  filter] → Use the text/number filter options the community grid has; if a menu shape needs a shared
  change, stop and raise it rather than editing the shared floating filter.
