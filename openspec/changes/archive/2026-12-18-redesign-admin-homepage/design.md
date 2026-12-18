# Design

## Context

`WelcomeView` builds its site map from `MENU_CONFIGURATION` and `getActualMenuItems`. The application already owns the surrounding shell, theme, and optional link configuration. `MenuContent` additionally applies `filterMenuForUnitMode` and hides administrator actions in unit mode; the original homepage does not. The standalone mockup illustrates a visual direction, not a source of live destinations or the application shell.

## Goals / Non-Goals

**Goals:**
- Translate the mockup's hierarchy into the existing React application without introducing a second shell.
- Make all homepage navigation reflect the same configured and permitted menu as the sidebar.
- Retain the complete discoverable destination set, rather than the mockup's illustrative subset.
- Keep search, shortcuts, and tools usable with the keyboard and current theme.

**Non-Goals:**
- Change the global header, navigation, theme provider, or destination authorization.
- Add backend data, telemetry, persistence, personalized shortcuts, or new dependencies.

## Decisions

### Use existing navigation as the source of truth

Build the homepage's available groups with `MENU_CONFIGURATION`, `getActualMenuItems`, and the existing `filterMenuForUnitMode` when applicable. Use the resulting items for both workspace cards and shortcuts; never construct a link to a disabled or inaccessible destination. Render each available group and all its available links, even where the mockup combines groups or shows only examples. Reuse actual route values and labels rather than hard-coded display names or route guesses. This avoids maintaining a parallel site map.

### Keep shortcuts deterministic and permission-aware

Select a small ordered set of common destinations from the filtered groups, preferring the model, application, access-management, and analytics destinations illustrated by the mockup. Represent a shortcut only when a concrete permitted destination exists; omit it otherwise. Match by group and route rather than display text so duplicate labels and legacy/platform alternatives do not produce a link to a different destination. Keep shortcuts independent of workspace search.

### Put search on the client and keep the result model simple

Filter groups locally against translated group names, descriptions, and item labels, using trimmed case-insensitive text. Retain all links within a matching group, render a localized empty state for no matches, and restore the full list on clearing the field. A labeled search input and semantic lists and links keep discovery keyboard-accessible. Search does not perform API requests or filter unavailable items back into view.

### Adapt the mockup to the existing design system

Use the existing theme tokens, DIAL UI components where appropriate, Tabler icons, i18n conventions, and responsive utilities. Compose `WelcomeView` from a welcome header, shortcuts, searchable workspace sections, and separate Admin tools. Restore the original welcome copy and documentation button; place the configured Chat link beside documentation even when administrator actions are unavailable. Give every workspace group a purpose-oriented localized description, including Deployments and Analytics. Replace fixed-height internal card scrolling with a responsive grid. Keep the read-only banner, custom Chat label, and full-admin/config-transfer checks; match sidebar unit-mode restrictions for admin actions. Do not reproduce the mockup's placeholder account, shell, or separate theme toggle.

Distinguish the welcome, shortcut, workspace, and Admin tools surfaces with the existing shadow utility instead of borders. Keep borders on individual controls where needed for their affordance.

Use the same theme accent color for workspace, shortcut, and Admin tools icons rather than assigning colors by workspace group.

### Navigate workspace links in one row

Keep every available link in a single horizontal row. A dedicated carousel groups compact link chips into pages according to their measured widths, so resting pages show whole labels without unused equal-width slots; wrap a label that is wider than the row. Snap the row to page boundaries and use smooth scrolling only when reduced motion is not requested. When it overflows, place localized previous and next controls beside the links, associate them with the card, disable them at the row's edges, and retain native touch and keyboard access. Searching for a destination scrolls the first matching link into its row's viewport without scrolling the page. Use the same icon, label, description, and arrow card treatment as common-destination shortcuts for Admin tools, preserving their existing access checks and navigation.

## Risks / Trade-offs

- **Filtered shortcuts may leave gaps**: Omit unavailable entries rather than promoting a hidden or unrelated route; workspace groups remain available for discovery.
- **Unit mode changes current homepage visibility**: Reusing the sidebar's tested filter makes the home page consistent with access-limited navigation; cover access combinations in component tests.
- **Theme differences from the standalone mockup**: Theme tokens and the existing shell take precedence over the mockup's fixed colors and placeholder chrome.
- **Horizontal overflow can conceal links**: Visible navigation controls, native focus scrolling, and search-driven positioning keep destinations discoverable.
