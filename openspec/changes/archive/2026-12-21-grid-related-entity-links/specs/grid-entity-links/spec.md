## ADDED Requirements

### Requirement: A column naming another entity links to that entity
When a grid column shows another entity that has its own details page and the row carries that entity's
identifier — a run's test suite, an enrichment's source table, a pipeline's target and input tables, an
audited analytics or deployment resource and a parent activity, a container's internal image, an image's
containers — the value SHALL render as a link to that entity's details page. A value with no resolvable
details page (an external image reference, a missing id) and any entity served by the admin backend SHALL
stay plain text. A cell listing several entities SHALL render each as its own link. Links in Activity
Audit and on an image's Containers tab SHALL open in a new browser tab.

#### Scenario: A run's test suite opens from the runs list
- **WHEN** the user clicks the test suite id in a row of the runs list
- **THEN** that test suite's details page opens

#### Scenario: Each input table of a pipeline is its own link
- **WHEN** a pipeline reads two input tables
- **THEN** its Inputs cell shows two links, one to each table's details page

#### Scenario: A value with no details page stays text
- **WHEN** a container's source is an external image reference
- **THEN** its source cell shows the reference as plain text and no link

#### Scenario: An admin-backend entity stays text
- **WHEN** an activity in Activity Audit names a model
- **THEN** its resource identifier shows as plain text and no link

#### Scenario: An audited resource opens in a new tab
- **WHEN** the user clicks the resource identifier of a pipeline's activity in Activity Audit
- **THEN** that resource's details page opens in a new browser tab and the audit list stays as it is

## MODIFIED Requirements

### Requirement: The name link behaves as a browser link
The name link SHALL be a real link to the details address, so the browser's own link behaviors apply:
Cmd/Ctrl-click and middle-click SHALL open the details page in a new tab and leave the list as it is,
and the browser's link context menu SHALL offer opening and copying the address. A plain click SHALL
navigate in the same tab on every entity table, including a dataset's Test Suites tab, except a test
suite's Runs tab and an image's Containers tab, where the link SHALL open a new browser tab so the entity
being viewed stays open.

#### Scenario: A modified click opens a new tab
- **WHEN** the user Cmd/Ctrl-clicks or middle-clicks an entity's name
- **THEN** the details page opens in a new tab and the list keeps its scroll, filters and selection

#### Scenario: A nested tab follows the same rule
- **WHEN** the user clicks a test suite's name in a dataset's Test Suites tab
- **THEN** the details page opens in the same tab, as on a top-level list

#### Scenario: A test suite's run opens in a new tab
- **WHEN** the user clicks a run's name in a test suite's Runs tab
- **THEN** the run's details page opens in a new browser tab and the test suite page stays open

#### Scenario: A grid on an entity's tab opens a new tab
- **WHEN** the user clicks a container's name on an image's Containers tab
- **THEN** the container's details page opens in a new browser tab and the image page stays open
