# main-navigation Specification

## Purpose

Defines the desktop main navigation shell and its controls in expanded and collapsed states.
## Requirements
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

### Requirement: Desktop navigation header
The desktop navigation SHALL have a 64px header with the theme logo on the left and sidebar toggle on the right when expanded. Collapsed, the toggle SHALL show the admin favicon, falling back to the theme favicon and then application favicon, and reveal its icon on hover or keyboard focus. The logo SHALL retain its home link and text alternative; the toggle SHALL retain its accessible name, state, and keyboard behavior except when Try Out prevents expansion.

#### Scenario: Expanded navigation header
- **WHEN** desktop navigation is expanded
- **THEN** its 64px header shows the theme logo on the left when available and the sidebar toggle on the right

#### Scenario: Collapsed navigation header
- **WHEN** desktop navigation is collapsed
- **THEN** its 64px header shows the admin favicon and no expanded logo

#### Scenario: Reveal the toggle
- **WHEN** the user hovers or keyboard-focuses the collapsed header's favicon
- **THEN** the sidebar toggle icon replaces the favicon and remains accessible by keyboard

#### Scenario: Theme favicon fallback
- **WHEN** the theme has no admin favicon
- **THEN** the collapsed toggle uses the theme's regular favicon, or the application favicon if none is configured

#### Scenario: Toggle navigation with the keyboard
- **WHEN** a keyboard user activates the sidebar toggle outside a Try Out session
- **THEN** navigation changes between expanded and collapsed and the toggle exposes the current state and controls the main navigation

### Requirement: Desktop navigation footer
The desktop navigation footer SHALL use the theme's `shadow-xs` shadow. When expanded it SHALL place the user avatar on the left and the available import, export, and system properties actions on the right. When collapsed it SHALL stack the available actions in that order followed by the avatar.

#### Scenario: Expanded footer
- **WHEN** desktop navigation is expanded and all footer actions are available
- **THEN** the footer shows the avatar on the left and import, export, and properties on the right, with the `shadow-xs` shadow

#### Scenario: Collapsed footer
- **WHEN** desktop navigation is collapsed and all footer actions are available
- **THEN** the footer shows import, export, properties, and the avatar vertically in that order, with the `shadow-xs` shadow

#### Scenario: Restricted footer actions
- **WHEN** permissions or feature flags make a footer action unavailable
- **THEN** the action remains absent and the remaining controls keep their relative order

### Requirement: Desktop account menu
The desktop footer SHALL show the account menu described by the `app-header` "User avatar" requirement: the kit `UserMenu`, with the avatar and the user's name while navigation is expanded and the avatar alone while it is collapsed. Its popover SHALL open above the trigger, remain inside the viewport and be operable by keyboard in both navigation states.

#### Scenario: Open the account menu from the footer
- **WHEN** the user activates the desktop footer avatar
- **THEN** the account menu opens within the viewport with Appearance and, for a signed-in user, Log out, and can be operated by keyboard

#### Scenario: Collapsed navigation
- **WHEN** desktop navigation is collapsed
- **THEN** the footer trigger shows the avatar without the user's name

### Requirement: Mobile navigation remains unchanged
Below the `lg` breakpoint, the existing header and navigation layout and interactions SHALL remain unchanged except for the temporary navigation restriction during Try Out.

#### Scenario: Mobile header and menu
- **WHEN** an Admin page is displayed below the `lg` breakpoint outside a Try Out session
- **THEN** the existing mobile header and menu behave and appear as before, without desktop navigation header or footer changes

### Requirement: Navigation during Try Out
While a deployment, toolset, or evaluation Try Out is open, main navigation SHALL be collapsed and expansion SHALL be unavailable, with an accessible explanation. The collapsed navigation entries SHALL remain usable where the collapsed rail is shown. Other sidebar panels and bottom drawers SHALL NOT trigger this behavior.

#### Scenario: Open with expanded navigation
- **WHEN** a user opens a Try Out while navigation is expanded
- **THEN** navigation collapses, its expansion control is unavailable and explains why, and the saved preference remains expanded

#### Scenario: Unrelated panels
- **WHEN** a user opens a non-Try-Out sidebar or bottom drawer
- **THEN** navigation does not collapse or become locked because of this requirement

### Requirement: Restore navigation after Try Out
Try Out SHALL NOT change the saved navigation preference. Ending the session, including closing it, navigating away, or replacing it with another panel, SHALL restore the prior navigation state and re-enable the toggle. Opening another Try Out during the session SHALL NOT overwrite the prior state.

#### Scenario: Open with collapsed navigation
- **WHEN** a user opens and then closes a Try Out while navigation was already collapsed
- **THEN** navigation remains collapsed and its expansion control becomes available again

#### Scenario: Restore after leaving Try Out
- **WHEN** an expanded navigation is temporarily collapsed for Try Out and the user closes the panel, navigates away, or replaces it with a non-Try-Out panel
- **THEN** navigation returns to expanded and the saved preference is unchanged

#### Scenario: Switch between Try Outs
- **WHEN** a user opens another Try Out before closing the current one
- **THEN** navigation remains collapsed until the Try Out session ends and returns to its original state afterwards

