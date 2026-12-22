## Context

Deployment audit reuses the shared audit components, but its data comes from the deployment manager
alone. `getDeploymentsViewTabs` gated the tab on `adminApiEnabled` as part of a rule applied to every
entity. The audit list and detail screens already use the current design, so no visual work is needed.

## Decisions

### D1: The tab follows the backend that serves it

`getDeploymentsViewTabs` reads `deploymentsEnabled`. Every other tab builder keeps its own gate.

### D2: Entity tabs only, no menu item and no shared list

**Alternative considered:** keep the Audit menu group with only its Activity item, and open the shared
list on its Deployments view. Rejected by product decision: deployment audit is shown inside the
entity. The menu, the list page, the list's view options and the breadcrumb keep their behavior.

### D3: The detail route opens for deployments

Rows of the tab can open at `/activity-audit/[id]` in a new browser tab, so that route renders when
deployments or analytics are enabled. System rollback acts on the admin backend and stays unavailable.

### D4: Hide the Global Firewall link rather than leave it dead

Without the admin API the link would open a page that redirects home. It is omitted, and the popup's
buttons stay on the right.

### D5: One reading of `DEPLOYMENTS_ENABLED`

`getIsDeploymentsEnabled` serves the layout and the detail page, following `getIsAnalyticsEnabled`.

## Risks / Trade-offs

- Global Firewall changes have no history view without the admin API: the firewall is not an entity and
  has no Audit tab.
- After a rollback from the standalone detail page, the user may be sent to the shared list, which
  redirects home without the admin API. A rollback from the entity's own tab is not affected.
