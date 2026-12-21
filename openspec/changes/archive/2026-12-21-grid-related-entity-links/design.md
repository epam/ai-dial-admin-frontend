## Context

The archived `grid-entity-name-links` change added `EntityLinkCell`, `LinkCellRenderer` and `withNameLink`,
which turn a grid's name column into a link built by a per-grid href getter. This change reuses them for other
columns. The code was written alongside that change, removed from its PR before merge, and is re-applied here
on the current code base without the parts that touch admin-backend entities.

## Goals / Non-Goals

**Goals:**
- One helper for "this column links to that entity", so each grid only supplies a getter.
- No address built by hand: every getter goes through `getUrnForEntity`, `tableDetailHref` or
  `getAuditResourceHref`.

**Non-Goals:**
- Any link to, or on the pages of, an admin-backend entity (see proposal Non-goals).

## Decisions

### D1. `withColumnLink` mirrors `withNameLink`

`withColumnLink(columns, field, getHref, linkParams)` links the one column whose `colId ?? field` matches: an
existing linkable renderer (`DisplayNameCellRenderer`, `TitleSubtitleCellRenderer`) receives `getHref`, a column
with no renderer gets `LinkCellRenderer`, and a column with any other renderer is left alone. A getter returns
`undefined` when the row has no resolvable target, and the cell then renders plain text.

*Alternative:* add a link flag to each column definition in `grid-columns.tsx` — rejected: the same column
definition is shared by grids with different targets and tab rules, so the decision belongs to the grid.

### D2. A cell with several entities gets its own renderer

The Pipelines Inputs cell lists several tables. `MultiLinkCellRenderer` takes a `getLinks` getter and lays out
one `EntityLinkCell` per value, comma-separated; an empty list renders the formatted value as text, so the
unavailable marker stays as it was.

*Alternative:* link the whole cell to the first table — rejected: it hides the other inputs.

### D3. Admin-backend entities get no link

The admin backend is being phased out, and without it their routes redirect home. The Activity Audit resource
getter links only analytics resources (`isAnalyticsResource`) and deployment-manager resources
(`isDeploymentManagerResource`); every other resource type renders as text. Grids on admin-backend pages are not
touched.

*Alternative:* link every resource type through `getAuditResourceHref` — rejected: it adds new entry points into
the surfaces being retired.

### D4. Links on an entity's tab and in Activity Audit open a new tab

An image's Containers tab and Activity Audit pass `isNewTab`, as the Activity ID link already does, so the page
being viewed — and on an entity page, any unsaved edits — stays open.

## Risks / Trade-offs

- [A getter resolves an address the target page cannot read] → getters only use identifiers the matching "Open
  in new tab" action or detail header already uses, and return `undefined` for every shape they do not recognise.
- [The same resource column links on some rows and not others] → the rule is by resource type and stays
  stable for a row; text rows are the retiring admin-backend entities.
