## MODIFIED Requirements

### Requirement: Session detail header names the session and states its turn count

The session's content SHALL lead with the session's **title** as the view's heading, followed by a meta row
stating its project, turn count, activity span and time since last activity. A heading names the thing on the
page; the id addresses it. Leading with the id made every session's heading a hash, and the reader who needs
the id needs to copy it rather than read it.

The session **id** SHALL be stated by the page's detail breadcrumb, which ends in the id and offers copying
it, and SHALL NOT be repeated in the meta row: one value stated twice gives the reader no way to tell which is
authoritative. The breadcrumb keeps the full id reachable when it is too long to display.

The title SHALL be read from the session-insight enrichment. Where the enrichment carries no row for the
session, or its title is blank, the heading SHALL render the unavailable marker and MUST NOT render the
id in its place — the id is already stated in the breadcrumb, and repeating it as the name states one value
twice. The marker MUST NOT stand as the heading's only content for assistive technology: a heading whose text
is a dash names nothing, so it SHALL carry an accessible name stating that the session is untitled. The
title MUST NOT be fabricated from other values. Where the sessions source binds no title at all, the heading
SHALL be omitted and the meta row SHALL lead the content.

A title computed from a `truncated` input SHALL be stated exactly as any other title is, and the header MUST
NOT qualify it with a truncation caveat. The flag holds for most titled sessions, so a caveat rendered on
nearly every one of them, and what it reported was a property of the evaluator's input budget rather than
anything about the session the reader is looking at.

The header MUST NOT state the session's deployments. The metadata panel states them, and one fact
presented in two places gives the reader no way to tell which is authoritative — the same reason the turn
count is stated once and the rating counts are left to the panel that lists them.

The header MUST NOT state a **model** field. The rollup carries no session-level model column;
`deployments` names every deployment that handled any hop — routers, applications, MCP toolsets and embedding
deployments alongside the models — and which of them is a model is not derivable from the array. The view MUST
NOT synthesize the set either: the turn rollup's `models` column is the authoritative billed set but is **per
turn**, no server-side union over it is expressible, and a union taken over the view's bounded turn list would
understate a session longer than that bound, the same error the turn-count rule already forbids.
Presenting a real model set requires a session-level field the rollup does not yet carry.

The header MUST NOT carry rating counts or a back control. Ratings belong with the panel that lists them, so
the same figures are not stated twice in different places, and returning to the log is the breadcrumb's job
rather than a control this view owns.

The turn count SHALL be read from the rollup's `turn_count` and labelled **turns**. It SHALL be stated
**once**: the header MUST NOT carry a second count of the same quantity under a different label.
`turn_count` counts distinct traces, so turn, request and trace name one quantity — a header stating both a
turns figure and a requests figure presents one fact as two, and gives the reader no way to tell which is
authoritative.

The header's turn count MUST NOT be derived from the loaded turn list. That list is bounded, so on a
session longer than the bound the derived figure is the bound itself, stated as though it were the
session's length.

Numeric, currency and time values in the header SHALL carry the same formatting those value types carry in
the sessions log, so the same session reads identically in both places.

#### Scenario: The heading is the session's title

- **WHEN** a session's insight row carries a title
- **THEN** that title is the view's heading
- **AND** the session id is stated by the breadcrumb and not in the meta row

#### Scenario: An untitled session still has a named heading

- **WHEN** a session has no insight row, or its title is blank
- **THEN** the heading renders the unavailable marker
- **AND** the heading carries an accessible name stating the session is untitled
- **AND** the session id is not rendered as the heading

#### Scenario: A truncated title says so

- **WHEN** a session's insight row is flagged `truncated`
- **THEN** the title itself is stated as the heading, exactly as an untruncated title is
- **AND** the view states nothing about the title having been computed from part of the session

#### Scenario: The header states no deployments and no model

- **WHEN** a session's rollup records deployments including a router, an application and a model
- **THEN** the header states none of them
- **AND** it presents no model field
- **AND** the metadata panel remains where those deployments are stated

#### Scenario: A long session id stays reachable and copyable

- **WHEN** the session id is too long to fit the breadcrumb
- **THEN** it is truncated, its full value remains reachable, and it can be copied

#### Scenario: The header carries no ratings and no back control

- **WHEN** the detail view renders
- **THEN** the header shows no rating counts and no control for returning to the log

#### Scenario: The header states the session's facts

- **WHEN** the detail view renders
- **THEN** the breadcrumb states the id, the content states the title as its heading, and the meta row states
  the project, the turn count, the activity span and the time since last activity

#### Scenario: The turn count is stated once, from the rollup

- **WHEN** the detail view renders a session whose `turn_count` is 911
- **THEN** the header states 911 under a turns label
- **AND** it states no second count of turns, requests or traces under any other label

#### Scenario: The header count is unaffected by how many turns loaded

- **WHEN** a session's `turn_count` is 911 and the view loads only the first 200 turns
- **THEN** the header states 911
- **AND** it does not state 200

#### Scenario: Header values match the log

- **WHEN** the same session is read in the log and in the detail view
- **THEN** its token, cost and activity values are formatted identically in both
