# app-header Specification

## Purpose
Defines the mobile global header and its controls, and where their desktop counterparts appear in the
navigation and page headers, including their interactive and accessible states.
## Requirements
### Requirement: Header bar
Below the `lg` breakpoint, the header SHALL be a full-width bar 48px high on the base layer background with a tertiary-stroke bottom border, from the application's 360px minimum width upward. At `lg` and wider, the global header SHALL NOT render. All header colours SHALL come from theme tokens; no hex value SHALL be hard-coded, so a theme served by the themes service restyles the header, light and dark alike.

#### Scenario: Header height and surface
- **WHEN** an Admin page renders below the `lg` breakpoint
- **THEN** the header is 48px high, uses the base layer background and has a tertiary-stroke bottom border

#### Scenario: Dark theme
- **WHEN** the user switches to a dark theme below the `lg` breakpoint
- **THEN** the header background, border, icons and text change with the theme tokens and no element keeps a light-theme colour

#### Scenario: No desktop global header
- **WHEN** an Admin page renders at `lg` or wider
- **THEN** the global header is absent

### Requirement: Mobile layout
Below the `lg` breakpoint the header SHALL show, left to right: the sidebar toggle's 24px icon 16px from the left edge,
the theme logo 16px after it, and a right-aligned row — read-only indicator (when applicable), help button,
user avatar — 20px apart, with the avatar 16px from the right edge. The logo SHALL sit
left-aligned next to the toggle, not centred. The header SHALL NOT render breadcrumbs on mobile. No divider
SHALL separate the avatar from the rest of the header. The layout SHALL fit 360px width without horizontal
scrolling.

#### Scenario: Mobile order at minimum width
- **WHEN** the header renders at 360px width for a read-only admin with a documentation link configured
- **THEN** it shows the toggle, the logo, the compact read-only indicator, the help button and the avatar
  on one row with no horizontal scroll and no divider before the avatar

#### Scenario: No breadcrumbs in the mobile header
- **WHEN** the header renders below the `lg` breakpoint
- **THEN** the header contains no breadcrumbs

### Requirement: Sidebar toggle
The mobile header SHALL show the kit ghost icon button shared with help as a sidebar toggle, with a 24px layout-sidebar icon and accessible name "Toggle sidebar". It SHALL expose state through `aria-expanded`, point `aria-controls` at the main menu, and toggle the sidebar except while Try Out prevents expansion. Its hover background SHALL also apply on keyboard focus. The desktop toggle SHALL be in the main navigation header.

#### Scenario: Toggle the sidebar
- **WHEN** the user activates the sidebar toggle while the sidebar is open
- **THEN** the sidebar closes and the toggle reports `aria-expanded="false"`

#### Scenario: Keyboard focus feedback
- **WHEN** the toggle receives keyboard focus
- **THEN** it shows the same background change as on hover

### Requirement: Theme logo
The mobile header SHALL show the logo provided by the current theme as an image linking to the home page, with the product name (`APP_NAME`, defaulting to the app's built-in name) as its text alternative. The image SHALL be 24px high at its own width, capped at 200px and shrinking on narrow viewports, scaled without distortion. When the theme provides no logo, the header SHALL render no logo and keep the remaining layout in place. The desktop logo SHALL be in the expanded main navigation header.

#### Scenario: Logo links home
- **WHEN** the user activates the logo
- **THEN** the application navigates to the home page, and a screen reader announces the link by the product name

#### Scenario: Wide theme logo
- **WHEN** the theme's logo is wider than 200px at 24px height
- **THEN** it renders at most 200px wide, scaled down proportionally and left-aligned

#### Scenario: Theme without a logo
- **WHEN** the current theme provides no logo
- **THEN** no logo renders and the remaining controls retain their layout

### Requirement: Read-only indicator
Below the `lg` breakpoint, a read-only administrator SHALL see a compact read-only indicator; any other administrator SHALL see none. The indicator is a status, not a control: it SHALL NOT be focusable or exposed as a button. It SHALL be a compact pill with an eye icon and no visible label, still read as "Read only". Screen readers SHALL read the explanation "No changes can be made. Access is managed by administrator." together with the label. Hovering the indicator SHALL show the same explanation in a tooltip below it, aligned to its right edge so it extends to the left. At `lg` and wider, non-Analytics detail headers SHALL show the indicator after Copy and any status badges when the view is read-only, including config-file entity read-only state. Other desktop pages remain unchanged.

#### Scenario: Desktop badge for a read-only admin
- **WHEN** a read-only admin views a non-Analytics detail page at `lg` or wider
- **THEN** the detail header shows the read-only indicator after Copy and any status badges

#### Scenario: Tooltip explains the restriction
- **WHEN** the user hovers the mobile read-only indicator
- **THEN** a tooltip opens 14px below it, extending to the left and staying inside the viewport at 360px, and reads "No changes can be made. Access is managed by administrator."

#### Scenario: Compact indicator on mobile
- **WHEN** a read-only admin views any page below the `lg` breakpoint
- **THEN** an eye-icon pill shows in the right-aligned row before the help button, and a screen reader announces it as "Read only"

#### Scenario: Explanation without the tooltip
- **WHEN** a screen reader reads the mobile header for a read-only admin
- **THEN** it reads "Read only" followed by the explanation, and the indicator is not announced as a button

#### Scenario: No indicator for a read-write admin
- **WHEN** an admin with write access views a writable page
- **THEN** the header shows no read-only indicator

#### Scenario: Read-only detail on mobile
- **WHEN** a read-only admin views a non-Analytics detail page below `lg`
- **THEN** the read-only indicator appears only in the global header, not again in the detail header

### Requirement: Help button
When a documentation link and page topic are configured, the mobile global header SHALL show Help below `lg`. At `lg` and wider, non-Analytics listing and detail page headers and the System Properties page header SHALL show Help last, except while Try Out hides detail-page actions; other desktop pages SHALL NOT show it. Help SHALL open the current page's documentation. Without a link or topic, no Help button SHALL be shown.

#### Scenario: Help for the current page
- **WHEN** the user opens the help button on the Models page below `lg` with a documentation link configured
- **THEN** it offers the Models documentation link in a menu below the button, aligned to its right edge, and the button stays highlighted until the menu closes

#### Scenario: No documentation link
- **WHEN** no documentation link is configured
- **THEN** no global or page-header Help button is shown

#### Scenario: Desktop help temporarily absent
- **WHEN** a desktop page is neither a non-Analytics listing or detail page nor System Properties
- **THEN** no global Help button is shown

#### Scenario: Help returns on desktop listings
- **WHEN** a desktop listing has a documentation link and page topic
- **THEN** its page header shows Help after all other header actions and opens the current page's documentation

#### Scenario: Help in System Properties
- **WHEN** System Properties is shown on desktop with documentation available
- **THEN** its page header shows Help after the version information and any Save/Discard actions

#### Scenario: Help in desktop detail headers
- **WHEN** a non-Analytics detail page is shown on desktop with documentation available and no Try Out is open
- **THEN** its page header shows Help after all other header actions

### Requirement: Page-header actions during Try Out
While any deployment, toolset, or evaluation Try Out is open, the page SHALL hide page-header controls from Delete through Help, including the Try Out trigger and overflow control. Save and Discard SHALL remain available when normally shown. Hidden controls SHALL NOT be keyboard reachable or exposed as available to assistive technology. Applicable actions SHALL return when Try Out ends. Mobile global-header Help and actions for other panels SHALL remain unchanged.

#### Scenario: Open Try Out on a detail page
- **WHEN** a user opens Try Out on a detail page with Delete and Help actions
- **THEN** Delete, the intervening page-header actions, and page-header Help are hidden while the Try Out panel remains open

#### Scenario: Edit while Try Out is open
- **WHEN** the page has unsaved edits while Try Out is open
- **THEN** Save and Discard remain available according to the page's existing permissions and validation

#### Scenario: Close Try Out
- **WHEN** the user closes Try Out
- **THEN** the page-header actions applicable to the current entity and edit state return

#### Scenario: Keyboard focus after opening
- **WHEN** the user opens Try Out with the keyboard and its trigger becomes hidden
- **THEN** focus moves to an operable control in the Try Out panel and hidden page-header actions are not focusable

#### Scenario: Other panels
- **WHEN** the user opens a non-Try-Out sidebar or bottom drawer
- **THEN** the page-header actions remain governed by their existing rules

### Requirement: Help button presentation and interaction
Help SHALL have a 24px icon and accessible name "Help". Its open state SHALL retain the hover look (accent-alpha background and accent icon), report `aria-expanded="true"`, and open its menu below, right-aligned. Hover or focus SHALL show a "Help" tooltip below and right-aligned while closed, or to the left while open, without covering the menu.

#### Scenario: Help tooltip avoids the open menu
- **WHEN** the Help menu is open and the user hovers or focuses the button
- **THEN** the button retains its hover look and the tooltip appears to the left without covering the menu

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

