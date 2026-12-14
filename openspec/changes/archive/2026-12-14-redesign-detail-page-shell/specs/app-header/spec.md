# Spec Delta

## MODIFIED Requirements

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
