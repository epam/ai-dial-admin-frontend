# Spec Delta

## MODIFIED Requirements

### Requirement: Help button
When a documentation link is configured and the current page has a documentation topic, the mobile global header SHALL show a help button below the `lg` breakpoint. At `lg` and wider, non-Analytics listing page headers and the System Properties page header SHALL show the button as their last item; other desktop pages remain without it. The button SHALL have a 24px help icon and the accessible name "Help", opening that page's documentation as today. While its menu is open the button SHALL keep its hover look (accent-alpha background, accent icon), report `aria-expanded="true"`, and the menu SHALL open below it, aligned to its right edge. Hovering or focusing it SHALL show a "Help" tooltip: below the button, aligned to its right edge, while the menu is closed, and to its left while the menu is open, so the tooltip never covers the menu. When the link or topic is unavailable, no Help button SHALL be shown.

#### Scenario: Help for the current page
- **WHEN** the user opens the help button on the Models page below `lg` with a documentation link configured
- **THEN** it offers the Models documentation link in a menu below the button, aligned to its right edge, and the button stays highlighted until the menu closes

#### Scenario: No documentation link
- **WHEN** no documentation link is configured
- **THEN** no global or page-header Help button is shown

#### Scenario: Desktop help temporarily absent
- **WHEN** a desktop page is neither a non-Analytics listing nor System Properties
- **THEN** no global Help button is shown

#### Scenario: Help returns on desktop listings
- **WHEN** a desktop listing has a documentation link and page topic
- **THEN** its page header shows Help after all other header actions and opens the current page's documentation

#### Scenario: Help in System Properties
- **WHEN** System Properties is shown on desktop with documentation available
- **THEN** its page header shows Help after the version information and any Save/Discard actions
