# Proposal

## Why

The home page presents a large promotional banner and a dense, internally scrolling site map instead of helping administrators reach their tasks. The approved visual direction in `mockups/homepage-redesign.html` provides a calmer, task-oriented launchpad that can use the existing DIAL shell and theme.

## What Changes

- Redesign `WelcomeView` as a responsive welcome area, frequently used destinations, searchable workspace cards, and a separate Admin tools section, using smaller focused components.
- Retain the original welcome copy and documentation button, place the Chat link beside documentation, and rewrite workspace-group descriptions to explain their purpose.
- Keep workspace links in a smoothly animated single-row carousel with whole labels and reveal matching destinations when searching; style Admin tools like the common-destination shortcuts.
- Derive all destination links from the existing feature-filtered menu configuration and apply the sidebar's unit-mode access filter to the homepage.
- Preserve optional documentation and DIAL Chat links, read-only messaging, and existing administrator and configuration-transfer access gates.
- Update the configuration-transfer requirement to reflect its new home-page placement and the existing unit-mode restrictions.

## Capabilities

### New Capabilities

- `admin-homepage`: Home-page layout, destination discovery, search, access-aware navigation, and secondary links.

### Modified Capabilities

- `admin-api-availability`: Home-page import and export actions appear in Admin tools and respect unit mode.

## Non-goals

- Redesigning the application shell, global navigation, theme selector, or other pages.
- Adding analytics data, personalized recommendations, backend APIs, or saved user preferences.
- Connecting the standalone HTML mockup to the application or changing authorization on destination pages.

## Impact

- `apps/ai-dial-admin/src/components/WelcomeView/`, existing menu configuration and unit-mode filtering, localization, and component tests.
- Home-page configuration-transfer and read-only behavior remain coordinated with the existing context and feature flags. No new dependencies or backend changes are expected.
