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
The mobile header SHALL show a sidebar toggle button with a 24px layout-sidebar icon, as the kit's ghost icon button shared with help and the avatar, and the accessible name "Toggle sidebar". The button SHALL expose the sidebar state through `aria-expanded`, point `aria-controls` at the main menu, and SHALL toggle the sidebar on activation. Its hover background SHALL also apply on keyboard focus. The desktop toggle SHALL be in the main navigation header.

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
When a documentation link is configured and the current page has a documentation topic, the mobile global header SHALL show a help button below the `lg` breakpoint. At `lg` and wider, non-Analytics listing and detail page headers and the System Properties page header SHALL show the button as their last item; other desktop pages remain without it. The button SHALL have a 24px help icon and the accessible name "Help", opening that page's documentation as today. While its menu is open the button SHALL keep its hover look (accent-alpha background, accent icon), report `aria-expanded="true"`, and the menu SHALL open below it, aligned to its right edge. Hovering or focusing it SHALL show a "Help" tooltip: below the button, aligned to its right edge, while the menu is closed, and to its left while the menu is open, so the tooltip never covers the menu. When the link or topic is unavailable, no Help button SHALL be shown.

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
- **WHEN** a non-Analytics detail page is shown on desktop with documentation available
- **THEN** its page header shows Help after all other header actions

### Requirement: User avatar
The mobile header and desktop navigation footer SHALL show the user avatar as a 24px avatar inside the kit's ghost icon button (40px hit area), with the accessible name "Account settings" (and "Close" while its menu is open), so it shares the help button's hover, pressed and focus states. It SHALL show the user's image when available, otherwise their initials on a colour picked from the user's name out of the theme's palette, so the same user always gets the same colour and the colour follows the theme. The avatar SHALL have four visual states: Default (avatar only); Hover (a 40px accent-alpha circle behind the avatar); Focus (a focus-stroke ring, shown on keyboard focus only); Open (while its menu is open, the avatar is replaced by a close icon in the kit's Neutral Outlined icon button; activating it closes the menu). Activating the avatar SHALL open one user menu, not a separate mobile panel. On mobile it SHALL open below the avatar, aligned to its right edge; on desktop it SHALL remain within the viewport. "Log out" SHALL be styled as the danger action.

#### Scenario: Initials fallback
- **WHEN** the signed-in user has no image and is named "Dana Kim"
- **THEN** the avatar shows "DK" on a theme palette colour that stays the same across reloads

#### Scenario: Hover and focus states
- **WHEN** the user hovers the avatar, and separately when the avatar receives keyboard focus
- **THEN** hover shows the accent-alpha circle behind it, and keyboard focus shows the focus ring

#### Scenario: Menu header shows name and email
- **WHEN** the user opens the user menu and their session has a name and an email
- **THEN** the menu header shows the avatar, the name, and the email below the name; a long name or email truncates with the full value in a tooltip

#### Scenario: Open the user menu on desktop
- **WHEN** the user activates the avatar on desktop
- **THEN** the user menu opens within the viewport and the avatar turns into a Neutral Outlined close button until the menu closes; activating it closes the menu

#### Scenario: Same user menu on mobile
- **WHEN** the user activates the avatar below the `lg` breakpoint
- **THEN** the same user menu as on desktop opens below the avatar, aligned to its right edge and inside the viewport at 360px, with Settings and Log out as menu items reachable with the arrow keys

#### Scenario: Avatar tooltip follows the menu
- **WHEN** the user hovers or focuses the avatar button
- **THEN** a tooltip shows the user's name (or "Account settings" when there is none) while the menu is closed and "Close" while the menu is open; the tooltip stays within the viewport, the button's accessible name follows what it shows — "Account settings" while closed, "Close" while open, with `aria-expanded` — and the avatar in the menu header has no tooltip; on mobile the tooltip aligns to the button's right edge below it when closed and appears to its left when open

