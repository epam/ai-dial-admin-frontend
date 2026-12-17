# Dataset Test Suites

## MODIFIED Requirements

### Requirement: Test Suites tab lists the test suites bound to the dataset
The tab SHALL list all and only suites bound to this dataset. It SHALL show Display Name, Description, ID, Suite Type, Application, Creation Time, Updated Time and Created By, sorted by Creation Time descending. Sorting and filtering SHALL use the backend. Filterable non-date columns SHALL use text inputs; date columns SHALL use calendar menus. A line above the grid SHALL state these suites use the dataset. Application SHALL show the deployment name, falling back to the MCP deployment name.

#### Scenario: Dataset used by several suites
- **WHEN** the user opens the Test Suites tab of a dataset bound to three test suites
- **THEN** exactly those three suites are listed, newest first

#### Scenario: Suite bound to another dataset
- **WHEN** a test suite exists that is bound to a different dataset or to none
- **THEN** it is not listed

#### Scenario: Dataset with no bound suites
- **WHEN** the user opens the Test Suites tab of a dataset no suite uses
- **THEN** an empty-state message is shown instead of rows

#### Scenario: Filtering a column
- **WHEN** the user applies a column filter
- **THEN** the grid reloads with the filter applied on top of the dataset scope, and suites of other datasets still never appear

#### Scenario: Columns and defaults
- **WHEN** the tab is open
- **THEN** the eight columns above are visible, with text inputs for filterable non-date columns and calendar filter menus for the date columns
- **AND** the Creation Time header shows a descending sort indicator
