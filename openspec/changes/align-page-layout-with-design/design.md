## Context

Listings and detail pages already share their header, surface and grid components, so most rules are fixed in one
place. Header buttons are the exception: they came both from the shared wrappers and, as arbitrary children, from
individual pages and feature components that own popups and sign-in effects.

## Goals / Non-Goals

**Goals:** one implementation per rule; a page gets the rules from its template, and cannot skip them unnoticed.

**Non-Goals:** restyling Analytics grids, grids inside detail views and dialogs, or changing which actions exist.

## Decisions

**D1. Actions are declared, not rendered.** A child cannot be moved into a menu, so pages declare actions through
`HeaderActions`, which registers them with the surrounding `AdaptiveHeaderActions`. The component stays mounted when
the row collapses, so its popups and effects survive. Outside an adaptive row it renders plain buttons. Alternative:
lifting every action into a prop of the entity header; rejected, because sign-in and Try out own state that would have
to move into each page.

**D2. The collapse decision compares a constant sum.** Available width is the action row plus the spare width of the
title block (its width minus badges and a 240px minimum for breadcrumbs). When buttons collapse, the title gains what
the row loses, so the sum does not change and the header cannot flicker between the two states. Below `lg` the
actions sit in the fixed bottom bar and only that bar's width counts.

**D3. Below `lg` buttons keep their natural width.** They used to take half of the bar each, which overflows with
three or more actions.

**D4. The inset is one CSS rule** on the listing grid class, excluding utility columns by id. A per-column class would
break when the user reorders columns. Fixed-width first columns are widened to hold it.

**D5. Row icons of the file manager are sized by CSS,** because the library draws them at 20px and has no option.

**D6. An entity's own picture wins over initials,** as it already does for models.

**D7. The `public` crumb is skipped only as the first path segment,** so a nested folder of that name is still shown.

**D8. One frame, two thin templates.** `PageLayout` renders the header, tabs, surface, side panel and modals that it is
given. `ListPage` supplies a title header, `DetailPage` takes an entity header and a scrolling body. The frame has no
"list" or "detail" mode: a page passes a part or leaves it out. Alternative: one component with a mode flag; rejected,
because the two headers behave differently on narrow screens and every exception would become another flag.

**D9. Rules live in code, not in a guideline page.** Sizes are in the components, behaviour in these specs, and what a
component cannot decide is in the doc comments of the templates. Alternatives: a guideline document, or an agent rule
matched by path; rejected, because both must be read to work and matched hundreds of unrelated files.

**D10. Lint guards the templates.** Importing the header or surface parts outside the templates is an error, and so is
a plain button directly inside an entity header. So is a surface
styled by hand. The lint configuration lists the exempt files: System Properties, the audit activity and system
rollback pages, and the column panel beside a table.

## Risks / Trade-offs

- A raw button added to a header later will not collapse → lint rejects it in the page. A button inside a separate
  component rendered in the header is not detected.
- Declared actions are absent from the server-rendered HTML → they register before the first client paint.
