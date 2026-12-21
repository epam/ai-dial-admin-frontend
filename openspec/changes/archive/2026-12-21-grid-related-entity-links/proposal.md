## Why

The archived `grid-entity-name-links` change made each entity table open its row's entity through a name
link, but the other columns that name an entity — a run's test suite, a table's source, an audited resource,
a container's image — are still plain text. To reach that entity the user copies the value, opens another list
and searches for it. That change listed these columns as the next step; this change delivers them.

## What Changes

- A column that names another entity with its own details page renders that entity as a link: the runs list's
  Test Suite ID, the Analytics Tables source table, the Pipelines target and input tables (each input its own
  link), the Activity Audit resource identifier (analytics and deployment resources) and parent activity, a
  container's internal source image, and the containers on an image's Containers tab.
- Links in Activity Audit and on an image's Containers tab open in a new browser tab, as the Activity ID link
  already does, so the page being viewed stays open.
- A value with no resolvable details page (an external image reference, an empty id, an entity served by the
  admin backend) stays plain text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `grid-entity-links`: adds the related-entity link requirement and names the entity tabs that open their
  links in a new tab (a test suite's Runs, already shipped, and an image's Containers).

## Non-goals

- Entities served by the admin backend (`/models`, `/applications`, `/interceptors`, `/roles`, `/adapters`,
  `/keys`, `/routes`, `/toolsets`, `/application-runners`, `/interceptor-templates`), which is being phased out
  (`admin-api-availability`): no link points to them, and no grid on their pages gains one — neither their
  tab grids (roles, interceptors, dependencies, models) nor the source column of their lists.
- Related columns whose target kind is unknown or ambiguous: a run's target, a test suite's application, query
  sources, usage-log and session deployments. They stay text until their route can be resolved.
- The nested Evaluation lists keep their current tab rule: a dataset's Test Suites tab opens in the same tab,
  a test suite's Runs tab in a new one.

## Impact

- Grid helpers: `Grid/columns/name-link-column.ts` (new `withColumnLink`) and a new `MultiLinkCellRenderer`.
- Grids: `ListView/Evaluation/List.tsx`, `Analytics/Tables/TablesView.tsx`, `Analytics/Pipelines/PipelinesView.tsx`,
  `ActivityAudit/List/List.tsx`, `Containers/List/ContainersList.tsx`, `Images/View/Containers/Containers.tsx`.
- No backend or API change: every address comes from the route helpers the app already has.
