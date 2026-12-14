# Design

## Context

See the proposal for motivation and scope. `[lang]/layout.tsx` currently renders `Header` above a row containing `Menu` and `Content`. `MenuContent` owns the scrollable groups and footer actions; `SideBar` supplies its resizable and collapsed shell. `Content` renders separate mobile breadcrumbs and clips its own overflow. `AppContext` owns the persisted open state, and `UserMenu` owns the account dropdown, settings, and logout flows.

## Goals / Non-Goals

**Goals:** Keep one source of sidebar state and existing account and authorization behavior while changing desktop composition. Preserve mobile behavior and content-shell scroll containment.

**Non-Goals:** Reimplement account, navigation, help, or breadcrumb logic; change access enforcement; introduce a new state store; or redesign the separate content side panels.

## Decisions

### Responsive shell composition

At `lg` and wider, compose the menu and content as the full-height shell and suppress the global header; below `lg`, retain the existing stacked mobile header and menu. Keep the existing mobile `Breadcrumbs` in `Content`. Use the established responsive breakpoint and ensure hidden desktop/mobile alternatives are not reachable by keyboard or assistive technology. Do not rely on a client-only viewport check that produces a different initial server render.

An independent desktop shell would duplicate feature-flag, menu, and account wiring. Responsive composition around the existing shell keeps those contracts shared.

### Reuse the current sidebar and controls

Add desktop-only header and footer presentation to `MenuContent`, passing the theme-logo app name and auth configuration from the shell as needed. Reuse `Logo`, the current toggle and `AppContext` state, `UserMenu`, and the existing `MenuAction` links. Extract the toggle into a shared component if needed so accessible naming, `aria-expanded`, and `aria-controls` are consistent on both viewports. Preserve persisted width/open state, group rendering, and the independently scrolling navigation list.

In the collapsed desktop header, show the theme's `admin-favicon`, falling back to its regular favicon and then the application favicon as the document does. Render it inside the existing accessible toggle button, replacing it with the toggle icon on hover or keyboard focus; the decorative image must not add a second accessible name.

Limit border and divider changes to the desktop main-navigation shell; do not accidentally remove collapsed group separators or alter the mobile menu. Use the existing theme `shadow-xs` token for the footer. Keep the footer and 64px header outside the navigation list's scroll region. Preserve feature-flag and access checks before composing actions.

### Position the account popover for its new anchor

Allow `UserMenu` to use a viewport-safe placement for the desktop footer anchor while retaining its existing mobile placement, labels, focus behavior, settings and logout flows. Reuse the existing dropdown rather than building a second account menu. Responsive alternatives must not expose duplicate interactive controls or duplicate IDs, and an open menu must remain operable when the viewport changes.

### Defer other desktop header controls

Do not mount desktop breadcrumbs, help, or read-only status in a replacement location in this change. Keep their implementations and mobile behavior for the following change. The absence of the read-only badge does not alter access checks, read-only editing guards, or permissions, including config-file read-only views.

## Risks / Trade-offs

- [Breadcrumbs, help, and read-only status disappear on desktop] → Record this intentional temporary regression and reconcile feature-specific breadcrumb contracts; preserve mobile access and existing permission enforcement.
- [A footer-anchored dropdown or tooltip can clip at a viewport edge] → Use supported dropdown placement and viewport collision handling; cover both menu widths, keyboard access, and mobile regressions.
- [Responsive layout can hide the only toggle or duplicate controls] → Keep the current mobile header and desktop collapsed toggle available in their respective breakpoints; test breakpoint transitions and restored sidebar state.
- [A shared sidebar styling change affects mobile or other panels] → Scope styling to the main menu and desktop, and cover mobile layout and content panel regressions.
- [Long logos or narrow resized menus can collide with the toggle and footer] → Retain proportional logo sizing and shrinkable layout; exercise the existing minimum and maximum sidebar widths.

## Migration Plan

Ship the shell and menu changes together; there is no data or API migration. Roll back the UI change to restore the desktop header if needed. A later change will decide the desktop destinations for the deferred controls.
