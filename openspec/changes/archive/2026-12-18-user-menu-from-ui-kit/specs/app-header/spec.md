## MODIFIED Requirements

### Requirement: Sidebar toggle
The mobile header SHALL show a sidebar toggle button with a 24px layout-sidebar icon, as the kit's ghost icon button shared with help, and the accessible name "Toggle sidebar". The button SHALL expose the sidebar state through `aria-expanded`, point `aria-controls` at the main menu, and SHALL toggle the sidebar on activation. Its hover background SHALL also apply on keyboard focus. The desktop toggle SHALL be in the main navigation header.

#### Scenario: Toggle the sidebar
- **WHEN** the user activates the sidebar toggle while the sidebar is open
- **THEN** the sidebar closes and the toggle reports `aria-expanded="false"`

#### Scenario: Keyboard focus feedback
- **WHEN** the toggle receives keyboard focus
- **THEN** it shows the same background change as on hover

### Requirement: User avatar
The mobile header and the desktop navigation footer SHALL show the account menu of the UI kit shared with DIAL Chat (`UserMenu`). Its trigger SHALL have the accessible name "Account settings" and show the user's avatar: the user's image when available, otherwise their initials on a colour picked from the user's name, so the same user always gets the same colour. The trigger SHALL show the avatar alone in the mobile header and in collapsed navigation, and the avatar followed by the user's name in expanded navigation. When the session has no name, "Account settings" SHALL stand in for it. The menu SHALL be named by the user's name and email and SHALL list, in order, an Appearance row and Log out. The Appearance submenu SHALL offer the themes served by the themes service with the current one checked; choosing one SHALL apply it at once and close the menu; with fewer than two themes the row SHALL be hidden. Log out SHALL be shown only when authentication is enabled and the user has a session, and SHALL ask for confirmation before signing out. On mobile the menu SHALL open below the trigger, aligned to its right edge; on desktop it SHALL open above the footer trigger; in both it SHALL remain within the viewport and be operable with the arrow keys and Escape.

#### Scenario: Initials fallback
- **WHEN** the signed-in user has no image and is named "Dana Kim"
- **THEN** the avatar shows "DK" on a colour that stays the same across reloads

#### Scenario: Menu named by name and email
- **WHEN** the user opens the account menu and their session has a name and an email
- **THEN** the menu is named by the name and the email and its header shows the avatar, the name, and the email below the name

#### Scenario: Switch the theme
- **WHEN** the user opens Appearance in the account menu and chooses another theme
- **THEN** the theme applies at once without a dialog and the menu closes

#### Scenario: Confirm logout
- **WHEN** the user chooses Log out in the account menu
- **THEN** a confirmation opens, and the user is signed out only after confirming it

#### Scenario: No Log out without authentication
- **WHEN** authentication is disabled, or the session has not loaded yet
- **THEN** the account menu offers no Log out row

#### Scenario: Same account menu on mobile
- **WHEN** the user activates the avatar below the `lg` breakpoint
- **THEN** the same account menu as on desktop opens below the avatar, aligned to its right edge and inside the viewport at 360px
