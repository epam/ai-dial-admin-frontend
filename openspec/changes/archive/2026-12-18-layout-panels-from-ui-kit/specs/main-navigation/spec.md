## MODIFIED Requirements

### Requirement: Full-height desktop navigation
At the `lg` breakpoint and wider, the main navigation SHALL span the viewport height without an outer border. Existing separators between navigation groups SHALL remain. Navigation entries, their visibility, active state, scrolling, resizing, and expansion behavior SHALL be preserved. While expanded, the navigation SHALL be resizable through a separator named "Resize navigation" that responds to dragging and to the arrow keys, within the same bounds as before, and the chosen width SHALL be restored on the next visit. While collapsed it SHALL offer no resize separator.

#### Scenario: Full-height shell
- **WHEN** a desktop Admin page is displayed
- **THEN** the main navigation spans the viewport height without an outer border and retains the existing group separators

#### Scenario: Navigation groups and entries
- **WHEN** the user expands or collapses the desktop navigation
- **THEN** the same permitted menu entries, active states, group separators, and badge behavior remain available as before

#### Scenario: Resize with the keyboard
- **WHEN** a keyboard user focuses the "Resize navigation" separator of the expanded navigation and presses the right arrow
- **THEN** the navigation widens, and the new width is restored after a reload

#### Scenario: No resizing while collapsed
- **WHEN** the desktop navigation is collapsed
- **THEN** no resize separator is offered
