# Proposal

## Why

Detail pages need a consistent shell that continues the navigation and listing-page redesign while retaining their existing editing and navigation behavior.

## What Changes

- Give non-Analytics detail pages a 64px header with route breadcrumbs, a copy control, status badges and desktop actions, followed immediately by tabs and a raised detail surface.
- Place read-only metadata and subsequent content in separately padded sections with a 2px quaternary divider where metadata exists.
- Preserve mobile bottom actions and global Help/read-only indicators, JSON-mode behavior, contextual actions, status and navigation semantics.

## Capabilities

### New Capabilities

- `detail-page-layout`: Shared detail-page header, breadcrumb, surface and content layout.

### Modified Capabilities

- `page-layout`: Integrate the raised detail surface with the existing application shell.
- `app-header`: Place desktop detail Help and read-only indicator in the page header while preserving mobile behavior.
- `status-badge`: Move detail status badges after the breadcrumb copy control.
- `entity-overall-status-badge`: Update validity-badge placement.
- `entity-sync-status-badge`: Update synchronization-badge placement.
- `run-status-display`: Update run detail status placement.
- `projects`: Show project detail breadcrumbs in the page header at all sizes.
- `skills`: Show skill detail breadcrumbs in the page header at all sizes.

## Impact

Shared breadcrumbs, entity header variants, tabs, metadata sections and individual detail views, including Audit and deployments, are affected. Changes to shared components must not alter Analytics or embedded contexts inadvertently. No backend API changes are intended.

The pending `full-height-desktop-navigation` and `redesign-listing-page-shell` changes overlap these contracts. Archive them in that order before this change, so this change's deltas apply last.

## Non-goals

- Redesign Analytics pages or change backend contracts, editing rules, permissions, status logic or existing actions.
- Redesign JSON mode or move mobile actions out of their existing bottom bar.
