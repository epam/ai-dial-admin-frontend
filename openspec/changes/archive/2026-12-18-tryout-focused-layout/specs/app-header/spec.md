## MODIFIED Requirements

### Requirement: Sidebar toggle
The mobile header SHALL show the kit ghost icon button shared with help as a sidebar toggle, with a 24px layout-sidebar icon and accessible name "Toggle sidebar". It SHALL expose state through `aria-expanded`, point `aria-controls` at the main menu, and toggle the sidebar except while Try Out prevents expansion. Its hover background SHALL also apply on keyboard focus. The desktop toggle SHALL be in the main navigation header.

#### Scenario: Toggle the sidebar
- **WHEN** the user activates the sidebar toggle while the sidebar is open
- **THEN** the sidebar closes and the toggle reports `aria-expanded="false"`

#### Scenario: Keyboard focus feedback
- **WHEN** the toggle receives keyboard focus
- **THEN** it shows the same background change as on hover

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

## ADDED Requirements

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
