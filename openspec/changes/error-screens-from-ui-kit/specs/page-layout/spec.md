## MODIFIED Requirements

### Requirement: Pages have no page-level card

A page rendered inside the shell SHALL NOT add a card around the whole page. Entity details, Import Config, Export Config, Folders Storage, activity audit and system rollback pages, System Properties, Usage Log, Analytics pages, Telemetry dashboard, Run Compare retain their own internal surfaces. Error, 403, 404 and maintenance pages SHALL render the UI kit full-page state (`StateScreen`): an icon badge, a level-one heading naming the state, a description and, on the 404 page, the "Home Page" and "Go Back" actions, inside a landmark named by that heading, with no card of their own. Listing bodies SHALL use the raised surface specified by `listing-page-layout` without wrapping the page header in a card. Non-Analytics detail bodies SHALL use the surface specified by `detail-page-layout` without wrapping the header and tabs in a card.

#### Scenario: Entity list without a card
- **WHEN** an entity list such as Containers is shown
- **THEN** its header is outside the raised listing body and no card wraps the whole page

#### Scenario: Entity detail view without a card
- **WHEN** an entity detail view such as a container is shown
- **THEN** its header and tabs are outside the raised detail surface and no card wraps the entire page

#### Scenario: Error page without a card
- **WHEN** the 404 page is shown inside the shell
- **THEN** no card wraps the entire page

#### Scenario: Forbidden page is a named full-page state
- **WHEN** a caller without access opens an Admin page that resolves to the 403 page
- **THEN** a landmark named "Access Forbidden" shows that level-one heading, the reason and the advice to contact the administrator, with no card around it
