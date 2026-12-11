# Spec Delta

## MODIFIED Requirements

### Requirement: Trace link for a single Try out request
After a Try out request, when Core returned a valid `traceparent` for it, the Try out panel SHALL show that request's trace id with a control to copy it. When Grafana is also configured, the panel SHALL offer an "Open trace" link to that one trace in Grafana Explore on the configured Tempo datasource and organization, opening in a new tab without giving the opened page access to the admin console tab, and the trace id SHALL follow the link. The link and the id SHALL be offered as soon as Core's response headers arrive, including for a stream still in progress.

#### Scenario: Link shown
- **WHEN** Grafana is configured and Core's response carries a valid `traceparent`
- **THEN** the panel shows an "Open trace" link that opens that trace in a new tab, followed by the trace id and a copy control

#### Scenario: Link during a stream
- **WHEN** a streamed reply is still arriving
- **THEN** the link and the trace id are already shown

#### Scenario: Copy the id
- **WHEN** the user activates the copy control next to the trace id
- **THEN** the 32-character trace id is placed on the clipboard and the copy is confirmed

#### Scenario: A new request replaces the id
- **WHEN** a second request is sent and its response carries a different `traceparent`
- **THEN** the panel shows the new trace id, not the previous one

### Requirement: No trace link without Grafana or a trace id
The Try out panel SHALL NOT show the trace link when `GRAFANA_TRACES_URL` is unset, empty or whitespace-only, or when Core's response has no valid `traceparent` (for example, Core runs with no tracing SDK). No Grafana URL SHALL be built in either case. When Core's response has a valid `traceparent` but Grafana is not configured, the panel SHALL still show the trace id with its copy control. When there is no valid `traceparent`, neither the link nor the id SHALL be shown. The rest of the panel SHALL behave as it does with a link.

#### Scenario: Grafana not configured
- **WHEN** Grafana is not configured and Core's response carries a valid `traceparent`
- **THEN** no trace link is shown, and the trace id with its copy control is shown

#### Scenario: No traceparent
- **WHEN** Core's response has no `traceparent`, or one that is malformed
- **THEN** neither the trace link nor a trace id is shown

#### Scenario: All-zero trace id
- **WHEN** Core's `traceparent` carries the all-zero trace id
- **THEN** neither the trace link nor a trace id is shown
