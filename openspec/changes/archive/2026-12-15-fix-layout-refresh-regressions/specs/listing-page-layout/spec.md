## ADDED Requirements

### Requirement: Evaluation page surfaces
Run Comparison and System Health SHALL use the shared page header and raised content surface, with their existing content inside the surface.

#### Scenario: Evaluation page layout
- **WHEN** an administrator opens Run Comparison or System Health
- **THEN** the page title appears in the shared header and the page content appears on the raised surface

### Requirement: Listing filter popups have opaque backgrounds
Column filter popups on listing grids SHALL use an opaque surface appropriate to the active theme so underlying grid content cannot show through. Listing grids SHALL retain their transparent, frameless surface and existing filtering behavior; embedded and Analytics grid styling SHALL remain unchanged.

#### Scenario: Filter popup in either theme
- **WHEN** an administrator opens a column filter in Runs or Models in light or dark theme
- **THEN** the popup has an opaque themed background and its controls are readable without row content showing through

#### Scenario: Listing grid surface remains frameless
- **WHEN** a listing filter is closed
- **THEN** the listing grid retains its transparent background and has no separate frame
