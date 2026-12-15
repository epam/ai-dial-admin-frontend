# Proposal

## Why

Start the larger UI refactoring by giving desktop navigation the full height of the application and bringing its controls together in the menu.

## What Changes

- Remove the desktop global header. Move its theme logo and sidebar toggle into a 64px navigation header, with the logo on the left and toggle on the right; when collapsed, show the themed admin favicon and reveal the toggle on hover or keyboard focus.
- Make the desktop navigation full-height without an outer border, while retaining its existing inner group separators.
- Give the navigation footer `shadow-xs`. In the expanded footer place the existing user avatar on the left and import, export, and system properties on the right; in the collapsed footer stack import, export, properties, and the avatar in that order.
- Preserve the account menu and its behavior, existing navigation behavior, and action visibility and permissions. Keep the account menu accessible within the viewport from its new location.
- **BREAKING**: Desktop breadcrumbs, contextual help, and the read-only indicator will temporarily be absent until a subsequent change relocates them. Keep their components available for that work.
- Leave the mobile header and navigation layout and behavior unchanged.

## Non-goals

- Decide or implement new desktop locations for breadcrumbs, help, or the read-only indicator.
- Redesign navigation entries, feature-flag gating, account actions, or the mobile experience.

## Capabilities

### New Capabilities

- `main-navigation`: Desktop navigation shell, header, footer, and expanded and collapsed layouts.

### Modified Capabilities

- `app-header`: Restrict the existing global header to mobile and account for the desktop relocation or temporary absence of its controls.
- `page-layout`: Update the desktop shell's relationship to the menu and removed header while retaining the mobile layout and content containment.
- `analytics/query-builder`: Limit the existing route-breadcrumb requirement to mobile while desktop breadcrumbs are absent.
- `projects`: Limit project route breadcrumbs to mobile while desktop breadcrumbs are absent.
- `skills`: Limit skill route breadcrumbs to mobile while preserving the file explorer's own breadcrumbs.

## Impact

- The application shell in `apps/ai-dial-admin/src/app/[lang]/layout.tsx`, `Header`, `Menu`, `MenuContent`, and the shared `SideBar` are affected. Changes to the shared sidebar must not unintentionally alter other sidebar uses.
- Reuse the existing `Logo`, sidebar state and toggle, `UserMenu`, and footer action components; preserve feature flags, permissions, theme support, and keyboard access.
- Review existing breadcrumb-specific specifications and page behavior for the agreed temporary desktop absence; mobile breadcrumbs remain unchanged.
- No backend API changes are expected.
