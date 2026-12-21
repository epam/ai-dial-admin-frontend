## MODIFIED Requirements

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

### Requirement: Mobile navigation remains unchanged
Below the `lg` breakpoint, the existing header and navigation layout and interactions SHALL remain unchanged except for the temporary navigation restriction during Try Out.

#### Scenario: Mobile header and menu
- **WHEN** an Admin page is displayed below the `lg` breakpoint outside a Try Out session
- **THEN** the existing mobile header and menu behave and appear as before, without desktop navigation header or footer changes

## ADDED Requirements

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
