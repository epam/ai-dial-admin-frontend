# Design

## Context

See the proposal for motivation. Shared entity headers currently use `HeaderIdBlock` and `ReadonlyId`, while `Breadcrumbs` derives routes and folder navigation separately. Several deployment and Audit views have specialized headers. The mobile shell renders a separate breadcrumb trail; Help already supports contextual page-header placement from the listing change. Metadata headers and the shared scroll class also appear in contexts outside detail pages.

## Goals / Non-Goals

**Goals:** Reuse existing route, action and status behavior across the non-Analytics detail variants, including specialized views, without duplicating controls or padding.

**Non-Goals:** Change data fetching, APIs, form validation, notifications, permissions, Analytics layout or JSON-mode behavior.

## Decisions

### Compose the header around existing breadcrumbs

Adapt `Breadcrumbs/Breadcrumbs.tsx` and its route utilities for the detail header, preserving segment decoding, links, folder callbacks and the collapsed-middle ellipsis. Derive Copy from the exact final displayed label rather than the separate entity ID used by `ReadonlyId`; this prevents a mismatch for encoded or folder routes. Reuse `Common/CopyButton` and its accessible feedback. Scope removal of the old mobile trail to detail routes only, leaving non-detail and Analytics trails intact. A separately reconstructed breadcrumb was rejected because it could diverge in navigation and label handling.

### Keep actions and status behavior owned by their existing views

Compose the common header treatment into `SimpleHeader`, `AssetHeader`, `ContainersHeader`, `ImagesHeader`, `SkillHeader`, `ConversationHeader`, `PublicationsHeader` and bespoke Audit/deployment views as applicable. Move existing status elements after Copy, keeping validity before sync, sync loading reservation, badges' own hints and controls, and the read-only indicator last on desktop. Reuse `useIsReadOnlyAdmin` and `ReadOnlyBadge`; mobile retains only the global badge. Reuse `HelpButton` and `HelpTopicContext`, with Help last on desktop and in the mobile global header. Preserve each wrapper's adaptive actions and fixed mobile bottom bar. JSON mode continues to hide the same actions and tabs as now; the breadcrumb and badge area stays visible. Centralizing action state or introducing a new JSON mode would risk changing existing behavior.

### Scope surface and spacing to detail contexts

Place the surface directly after `HeaderTabs` (or the header if tabs are hidden), with the requested theme background, shadow and radius. Apply the metadata divider and `p-6` to `InfoHeader` and `ResourceInfoHeader` in detail contexts, and `p-6` to the subsequent content once, removing old `pb-8`, `mt-8` and `pt-8` spacing where applicable. Preserve status banners in their current Properties-tab position before metadata. Avoid globally restyling `ENTITY_VIEW_SCROLL_CLASS_NAME` or shared metadata in embedded, publication, System Properties or Analytics contexts: use scoped composition or an explicit detail context instead. Confirm the quaternary border token is mapped by the current theme before using it; retain theme-driven colors.

### Accessibility and responsive behavior

Retain keyboard-accessible breadcrumb links, ellipsis and actions, meaningful accessible labels, focus-visible treatment and copy feedback. Keep content clear of the fixed mobile action bar and avoid introducing horizontal page scrolling. Use existing kit typography, controls and theme tokens, and preserve contextual Help's accessibility and tooltip behavior.

## Risks / Trade-offs

- Shared components also serve excluded or embedded views → scope the new styling and test representative unaffected consumers.
- Long breadcrumb IDs, badges and actions compete for header width → retain truncation and collapsed navigation with accessible full values; preserve responsive action handling.
- Status banners and sync reservation have behavior beyond layout → retain their ownership and test their ordering and visibility.
- The pending navigation and listing specs overlap this change → archive `full-height-desktop-navigation`, then `redesign-listing-page-shell`, then this change so newer deltas apply last.

## Migration Plan

Ship as a frontend-only change without data migration or new backend contracts. Roll back the frontend change if necessary; preserve the independently deployed navigation and listing changes.
