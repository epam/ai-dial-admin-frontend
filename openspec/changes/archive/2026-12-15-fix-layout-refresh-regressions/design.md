# Design

## Context

The shared detail surface applies section spacing through `.detail-metadata` and `.detail-body`. Publication metadata lacks the metadata marker, while `BaseProperties` is outside the reused application's padded body. The listing grid overrides `--ag-background-color` to transparent. Run Comparison and System Health need to use the shared page-header and raised-surface layout.

## Goals / Non-Goals

**Goals:** Reuse existing section and page-surface patterns while preserving filter and page behavior.

**Non-Goals:** Redesign non-publication metadata, replace AG Grid, introduce a new UI library, or change backend contracts.

## Decisions

### Align publication sections at their owning boundary

Apply the shared metadata/body section treatment to both publication tab-content paths, and ensure each field is inside exactly one padded body. Reused asset properties already include a body: adjust their publication composition rather than nesting another padded body. Preserve the shared control-width convention, including the folder selector and button. Inspect all publication types, not only applications. Changing individual input margins was rejected because it would leave metadata dividers and other resource types inconsistent.

### Restore popup opacity without changing grid surfaces

Identify AG Grid's actual popup parent and theme inheritance for listing filters; assign the popup an opaque existing theme surface in light and dark themes without setting the grid background opaque or changing embedded and Analytics grids. Preserve popup focus, layering, and filter behavior. Avoid hard-coded colors and broad global popup rules because they can alter other popups and themes.

### Apply shared Evaluation page surfaces

Use the existing page header and raised listing surface for Run Comparison and System Health, keeping their content and scrolling inside the surface.

## Risks / Trade-offs

- [Popup placement may escape the grid's CSS scope] → Inspect the real popup parent and scope the theme override appropriately; preserve overlay positioning and z-order.
- [Layout is not measured by jsdom] → Assert the shared page-surface markup in component tests; the user declined an additional browser-verification task.

## Migration Plan

Frontend-only change; deploy normally and roll back the release if needed. No migration or configuration change is required.
