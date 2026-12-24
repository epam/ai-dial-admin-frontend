## MODIFIED Requirements

### Requirement: Analytics export preview

Pressing Export in the Analytics scope SHALL open the export preview modal, which SHALL request
`POST {DIAL_ANALYTICS_API_URL}/v1/catalog/export/preview` with the body
`{ "components": [{ "type": "table" | "pipeline", "name": <name> }] }` built from the selection, and SHALL show
what the bundle will hold:

- **Objects** — every table and pipeline the bundle will carry, in the order the service returns them, with
  type, name, description, and the service's `reason` for including it (`selected`, or the dependency that
  pulled it in). The service adds every object the selection depends on and every pipeline that targets a
  selected table, so this list can be longer than the selection, and it SHALL be shown in full.
- **Required system tables** — the system tables the target environment must already have, with name and the
  service's `reason`, shown as returned (with access included it may read `access` or `column policy of <table>`).
- **Skipped** — objects the service left out, with their type, name and `reason`. The service fills it only for
  a Full config export; for a Custom one it refuses an unexportable selection instead (below), so the tab is
  empty there.

A section the service returns empty SHALL show the grid's empty state rather than being hidden. The modal SHALL
NOT show the "Include Secrets" or "Include Global Firewall" checkboxes, because an Analytics bundle carries
neither.

A failed preview — including the service refusing the selection (for example `422 catalog_export_invalid` when
the selection reaches an OTLP landing table, or `403 column_not_entitled`) — SHALL be reported by an
error notification titled with this app's own string and carrying the service's message and request id, and the modal's submit button SHALL
be disabled, so a selection the service refuses cannot be exported.

#### Scenario: Preview lists objects pulled in by dependency

- **WHEN** the user selected one enrichment table whose source table is another user table, and opens the preview
- **THEN** the Objects list contains both tables
- **AND** the source table's reason names the selected table it was pulled in by

#### Scenario: Required system tables shown

- **WHEN** the selected pipeline reads a system table
- **THEN** the Required system tables list shows that table's name and the service's reason

#### Scenario: No secrets checkboxes

- **WHEN** the Analytics export preview is open
- **THEN** no "Include Secrets" and no "Include Global Firewall" checkbox is shown

#### Scenario: Refused selection

- **WHEN** the preview request returns 422
- **THEN** an error notification shows the service's message
- **AND** the modal's submit button is disabled
