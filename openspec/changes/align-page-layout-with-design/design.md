## Context

Listings and detail pages already share their header, surface and grid components, so most rules are fixed in one
place. Header buttons are the exception: they came both from the shared wrappers and, as arbitrary children, from
individual pages and feature components that own popups and sign-in effects.

## Goals / Non-Goals

**Goals:** one implementation per rule; a page gets the rules by using the shared components.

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

## Risks / Trade-offs

- A raw button added to a header later will not collapse → the path-scoped rule tells authors to declare actions.
- Declared actions are absent from the server-rendered HTML → they register before the first client paint.
