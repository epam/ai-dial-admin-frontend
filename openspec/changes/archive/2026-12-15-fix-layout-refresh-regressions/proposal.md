# Proposal

## Why

The navigation and page-layout refresh in PR #5856 left publication properties misaligned and listing filter popups transparent. Run Comparison and System Health also need the shared page layout.

## What Changes

- Align publication metadata headers and property fields in regular and complex-resource approval views, without duplicate section padding (#5863).
- Give listing-grid filter popups an opaque theme-aware background without restoring the listing grid frame (#5860).
- Apply the shared page-header and raised-surface layout to Run Comparison and System Health.
- Preserve existing publication and grid-filtering behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `detail-page-layout`: publication section alignment.
- `listing-page-layout`: opaque listing filter popups and Evaluation page surfaces.

## Impact

Grid styling affects listing pages in both themes; embedded and Analytics grids must retain their existing appearance. Publication views, Run Comparison, System Health, and their tests are affected. No backend API, data model, or dependency changes are intended.

## Non-goals

- Redesigning metadata headers across non-publication detail pages.
- Changing shared or Run Comparison tab behavior, or filtering semantics.
- Adding a browser-verification task; the user declined it.
